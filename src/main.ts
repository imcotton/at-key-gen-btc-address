import { HDKey } from '@scure/bip32';
import { mnemonicToSeedWebcrypto, validateMnemonic } from '@scure/bip39';

import type { Result } from './parse.ts';
import { get_address_by } from './lib.ts';
import { USAGE } from './help.ts';





export async function main (

        {

            format, purpose, account, change,
            sentence, passphrase,
            export_xprv, import_xprv,
            export_xpub, import_xpub,
            xfp,
            n, verbose, help,

        }: Result,

        print = console.log,

        text_stdin?: IO_or_Task<string>,

) {

    if (help) {
        return print(USAGE);
    }

    const coin = '0';

    const xprv_OR_xpub = import_xprv || import_xpub;

    const root = await (xprv_OR_xpub

        ? Promise.resolve(xprv_OR_xpub)
            .then(HDKey.fromExtendedKey)

        : Promise.resolve(sentence)
            .then(otherwise(text_stdin))
            .then(seed_with(passphrase))
            .then(HDKey.fromMasterSeed)

    );

    const off = final(() => root.wipePrivateData());

    if ((root.depth !== 0) && (root.depth !== 3)) {
        return off(function () {

            throw new Error('invalid imported key depth');

        });
    }

    if (xfp) {
        return off(function () {

            const fp = (root.depth === 0) ? root.fingerprint : 0;
            print(fp.toString(16).padStart(8, '0'));

        });
    }

    if (export_xprv) {
        return off(() => print(root.privateExtendedKey));
    }

    const { extend, derive } = make({
        root,
        purpose, coin, account,
    });

    if (export_xpub) {
        return off(function () {

            const out = final(() => extend.wipePrivateData());

            out(() => print(extend.publicExtendedKey));

        });
    }

    const convert = get_address_by(format);

    for (let index = 0; index < n; index += 1) {

        const { key, path } = derive(change, index);

        const address = convert(key);

        key.wipePrivateData();

        if (verbose) {

            print(path, address);

        } else {

            print(address);

        }

    }

}





function make ({ root, purpose, coin, account }: {

        root: HDKey,
        purpose: string,
        coin: string,
        account: string,

}) {

    const harden = root.depth !== 0;

    const prefix = harden
        ? `m/-/-/-`
        : `m/${ purpose }'/${ coin }'/${ account }'`
    ;

    const extend = harden ? root : root.derive(prefix);

    function derive (change: number, index: number) {

        try {

            const path = [ prefix, change, index ].join('/');

            const key = extend.deriveChild(change).deriveChild(index);

            return { key, path };

        } finally {

            root.wipePrivateData();

        }

    }

    return { extend, derive };

}





function seed_with (passphrase?: string) {

    return async function (mnemonic: string) {

        const { wordlist } = await import('@scure/bip39/wordlists/english.js');

        const normalized = mnemonic.trim().toLowerCase().replaceAll(/\s+/g, ' ');

        if (validateMnemonic(normalized, wordlist)) {
            return mnemonicToSeedWebcrypto(normalized, passphrase);
        }

        throw new Error('invalid BIP39 mnemonic (English wordlist only)');

    };

}





function otherwise <T> (f?: IO_or_Task<T>) {

    return function (x?: T) {

        const res = x ?? f?.();

        if (res == null) {
            throw new Error('no result');
        }

        return res;

    };

}





function final (dispose: () => unknown) {

    return function (run: () => unknown) {

        try {
            run();
        } finally {
            dispose();
        }

    };

}





type         IO <T> = () => T;
type       Task <T> = () => Promise<T>;
type IO_or_Task <T> = IO<T> | Task<T>;

