import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';

import { NETWORKS } from './lib.ts';





export type Result = ReturnType<typeof parse>;

export function parse (args: Iterable<string>) {

    const { values, positionals } = parseArgs({
        args: Array.from(args),
        allowPositionals: true,
        options,
    });

    const {

        network: network_name,

        format, account, internal, num,

        'export-xprv': export_xprv,
        'import-xprv': import_xprv,

        'export-xpub': export_xpub,
        'import-xpub': import_xpub,

        ...rest

    } = values;

    const network = make_dict_key(
        network_name.replace(/^testnet[34]$/, 'testnet'),
        NETWORKS,
    );

    if ([   export_xprv === true, import_xprv != null,
            export_xpub === true, import_xpub != null,

    ].filter(Boolean).length > 1) {
        throw new Error('conflicting key options');
    }

    if (import_xprv === '' || import_xpub === '') {
        throw new Error('imported key must not be empty');
    }

    assert_purpose(format);

    const purpose = kinds[format];

    const MAX_HARDENED_INDEX = 0x80000000;

    const n = make_integer(num, {
        min: 1,
        max: MAX_HARDENED_INDEX,
        msg: 'invalid num',
    });

    make_integer(account, {
        min: 0,
        max: MAX_HARDENED_INDEX - 1,
        msg: 'invalid account index',
    });

    const change = internal ? 1 : 0;

    const sentence = positionals.length > 0
        ? positionals.join(' ')
        : positionals.at(0)
    ;

    return {

        network, format, purpose, account, change, n, sentence,

        export_xprv, import_xprv,
        export_xpub, import_xpub,

        ...rest

    };

}





const options = {

    num: {
        short: 'n',
        type: 'string',
        default: '1',
    },

    format: {
        short: 'f',
        type: 'string',
        default: 'wpkh',
    },

    network: {
        type: 'string',
        default: 'mainnet',
    },

    account: {
        short: 'a',
        type: 'string',
        default: '0',
    },

    internal: {
        short: 'i',
        type: 'boolean',
    },

    passphrase: {
        short: 'p',
        type: 'string',
    },

    'export-xprv': {
        type: 'boolean',
    },

    'export-xpub': {
        type: 'boolean',
    },

    'import-xprv': {
        type: 'string',
    },

    'import-xpub': {
        type: 'string',
    },

    xfp: {
        short: 'x',
        type: 'boolean',
    },

    verbose: {
        short: 'v',
        type: 'boolean',
    },

    help: {
        short: 'h',
        type: 'boolean',
    },

} satisfies ParseArgsOptionsConfig;





const kinds = { pkh: '44', wpkh: '84', tr: '86' } as const;

export type Purpose = keyof typeof kinds;





function make_integer (value: string, {

        min = 0,
        max = Number.MAX_SAFE_INTEGER,
        msg = 'invalid integer',

} = {}): number {

    const count = Number(value);

    if (   /^\d+$/.test(value)
        && Number.isFinite(count)
        && Number.isSafeInteger(count)
        && count >= min
        && count <= max
    ) {
        return count;
    }

    throw new Error(msg, { cause: value });

}





function assert_purpose (type: string): asserts type is Purpose {

    if (type in kinds) {
        return;
    }

    throw new Error('invalid Purpose', { cause: type });

}





function make_dict_key <T extends Record<string, unknown>> (

        key: string,
        dict: T,

): keyof T {

    if (Object.hasOwn(dict, key)) {
        return key;
    }

    throw new Error('invalid key', { cause: key });

}

