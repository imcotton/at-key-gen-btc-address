import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';





export type Result = ReturnType<typeof parse>;

export function parse (args: Iterable<string>) {

    const { values, positionals } = parseArgs({
        args: Array.from(args),
        allowPositionals: true,
        options,
    });

    const {

        format, account, internal, num,

        'export-xprv': export_xprv,
        'import-xprv': import_xprv,

        'export-xpub': export_xpub,
        'import-xpub': import_xpub,

        ...rest

    } = values;

    assert_purpose(format);

    const purpose = kinds[format];

    const MAX_HARDENED_INDEX = 0x80000000;

    const n = make_integer(num, {
        min: 1,
        max: MAX_HARDENED_INDEX,
        msg: 'invalid num',
    });

    if (Number.isSafeInteger(Number(account)) === false) {
        throw new Error('invalid account index', { cause: account });
    }

    const change = internal ? 1 : 0;

    const sentence = positionals.length > 0
        ? positionals.join(' ')
        : positionals.at(0)
    ;

    return {

        format, purpose, account, change, n, sentence,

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

