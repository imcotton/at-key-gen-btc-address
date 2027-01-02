import { describe, it, mock } from 'node:test';
import assert_strict from 'node:assert/strict';

import { HDKey } from '@scure/bip32';
import { mnemonicToSeedWebcrypto } from '@scure/bip39';

import { main } from '../src/main.ts';
import { parse } from '../src/parse.ts';
import { USAGE } from '../src/help.ts';





describe('main', function () {

    const mnemonic = `

        denial magic satoshi blast forest mixed coffee
        genuine donkey moon sail cave eyebrow burst load

    `.trim().split(/\s+/);

    it('rejects BIP39 mnemonics with invalid checksums', async function () {

        await assert_strict.rejects(
            () => main(parse([
                'denial', 'magic', 'satoshi', 'blast', 'forest', 'mixed',
                'coffee', 'genuine', 'donkey', 'moon', 'sail', 'cave',
            ])),
            /invalid BIP39 mnemonic/,
        );

    });

    it('rejects --import-xprv at coin depth', async function () {

        const key = await mnemonicToSeedWebcrypto(mnemonic.join(' '))
            .then(HDKey.fromMasterSeed)
            .then(root => root.derive(`m/84'/0'`))
        ;

        await assert_strict.rejects(() => main(parse([

            '--import-xprv', key.privateExtendedKey,

        ])), /invalid imported key depth/);

    });

    it('rejects --import-xpub at change depth', async function () {

        const key = await mnemonicToSeedWebcrypto(mnemonic.join(' '))
            .then(HDKey.fromMasterSeed)
            .then(root => root.derive(`m/84'/0'/0'/0`))
        ;

        await assert_strict.rejects(() => main(parse([

            '--import-xpub', key.publicExtendedKey,

        ])), /invalid imported key depth/);

    });

    it('supports --export-xprv --format wpkh', async function () {

        const res = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--export-xprv', '--format=wpkh',
                ...mnemonic,
            ]), resolve);

        });

        assert_strict.equal(res, `

            xprv9s21ZrQH143K32FdKprpNdL2SiDEnnd7qaZUWj4rchuFCRgkK4J
            ZfJYxgn64Yq89TYGXBmhc9Xf6ihrkfYrgNipAfGxr7bpMjyWZ6tKFZEn

        `.replace(/\W+/g, ''));

    });

    it('uses test-network extended-key versions for import and export', async function () {

        const xprv = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--network', 'testnet',
                '--export-xprv',
                ...mnemonic,
            ]), resolve);

        });

        assert_strict.ok(xprv.startsWith('tprv'));

        const xpub = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--network', 'signet',
                '--export-xpub',
                ...mnemonic,
            ]), resolve);

        });

        assert_strict.ok(xpub.startsWith('tpub'));

        const importedXpub = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--network', 'testnet',
                '--import-xpub', xpub,
            ]), resolve);

        });

        assert_strict.ok(importedXpub.startsWith('tb1'));

        const imported = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--network', 'testnet',
                '--import-xprv', xprv,
            ]), resolve);

        });

        assert_strict.ok(imported.startsWith('tb1'));

    });

    it('supports --export-xpub --format pkh', async function () {

        const res = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--export-xpub', '--format=pkh',
                ...mnemonic,
            ]), resolve);

        });

        assert_strict.equal(res, `

            xpub6D8mSepz3yq3Pwfrqy1wppYcXPXgLWZAG7dXss4AgpuzgpC1TB2
            c1G8m7ZNFhM5nTDfgcaHPSzgQwTQHzFJDDR7VqEsBjREeyfkfFLna2Tz

        `.replace(/\W+/g, ''));

    });

    it('supports --export-xpub --format tr', async function () {

        const res = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--export-xpub', '--format=tr',
                ...mnemonic,
            ]), resolve);

        });

        assert_strict.equal(res, `

            xpub6DMhkbAoDSmHLg79EB62G3hevgNgA6mdJDzRrhpZjALkbZygPW9
            PycSLpYMxQfsoRqYL817pfVUF5rmP1CjhvVW1gT28FcG4LfNXcDHfjqS

        `.replace(/\W+/g, ''));

    });

    it('wipes both keys on --export-xpub print failure', async function () {

        const original = HDKey.prototype.wipePrivateData;

        const sink = Array.of<HDKey>();

        const wipe = mock.method(
            HDKey.prototype,
            'wipePrivateData',
            function (this: HDKey) {
                sink.push(this);
                original.call(this);
            },
        );

        try {

            const print = function () {
                throw new Error('print failed');
            };

            await assert_strict.rejects(
                () => main(parse([ '--export-xpub', ...mnemonic ]), print),
                /print failed/,
            );

            assert_strict.ok(sink.every(key => key.privateKey === null));

            assert_strict.equal(wipe.mock.callCount(), 2);

            assert_strict.deepEqual(
                sink.map(key => key.depth).toSorted(),
                [ 0, 3 ],
            );

        } finally {

            wipe.mock.restore();

        }

    });

    it('supports set --internal flag', async function () {

        const res = mock.fn();

        await main(parse([ '-v', '--internal', ...mnemonic ]), res);

        assert_strict.deepEqual(res.mock.calls.at(0)?.arguments, [
            `m/84'/0'/0'/1/0`,
            'bc1q6lrmdkjjzh83qhfm4jknadsey8nep8nukauhc8',
        ]);

    });

    it('emits derive path in verbose mode', async function () {

        const res = mock.fn();

        await main(parse([
            '--verbose',
            '--account', '9',
            '--format', 'pkh',
            ...mnemonic,
        ]), res);

        assert_strict.deepEqual(res.mock.calls.at(0)?.arguments, [
            `m/44'/0'/9'/0/0`,
            '16ikowat1deoZjwNnpDvLrPTvJiu3As4xB',
        ]);

    });

    it('uses the test network path and address encoding', async function () {

        const networks = [
            [ 'testnet', 'tb1' ],
            [ 'signet', 'tb1' ],
            [ 'regtest', 'bcrt1' ],
        ] as const;

        for (const [ network, prefix ] of networks) {

            const res = mock.fn();

            await main(parse([
                '--network', network,
                '--verbose',
                ...mnemonic,
            ]), res);

            const [ path, address ] = res.mock.calls.at(0)?.arguments ?? [];

            assert_strict.equal(path, `m/84'/1'/0'/0/0`);

            assert_strict.ok(typeof address === 'string');
            assert_strict.ok(address.startsWith(prefix));

        }

    });

    it('supports --passphrase', async function () {

        const res = await new Promise<string>(async function (resolve) {

            await main(parse([
                '--passphrase', '01189998819991197253',
                '--format', 'wpkh',
                ...mnemonic,
            ]), resolve);

        });

        assert_strict.equal(res, 'bc1qf7vr7lxxeh40sknwx4a5wdm8cmgl03j5r7dfq8');

    });

    it('supports -n3 emit', async function () {

        const res = mock.fn();

        await main(parse([ '-n3', '-f', 'tr', ...mnemonic ]), res);

        assert_strict.deepEqual(res.mock.calls.flatMap(c => c.arguments), [
            'bc1pnc0pk9daxk9a7h5kqfuj24zrxu9ujm9gjwes7mqghvzj26jt9wnqeggy7g',
            'bc1pyf2c9jt7ek0tlaa6js8v43cm9vu540lrpzfk7ynflhcdajgcf3mqk6sgqy',
            'bc1pklla86akkfspsfr5exn3lu29s3ypfatlx33uavx0kal6tueh26jq7tld2a',
        ]);

        assert_strict.equal(res.mock.callCount(), 3);

    });

    it('support reading from both args and stdin', async function () {

        const [ args, stdin ] = await Promise.all([

            new Promise<string>(async function (resolve) {
                await main(parse(mnemonic), resolve);
            }),

            new Promise<string>(async function (resolve) {
                await main(parse([]), resolve, () => mnemonic.join(' '));
            }),

        ]);

        const address = 'bc1qetljrh848kv8vyqwsvrptju4ghdxn6w367amma';

        assert_strict.equal(args, address);
        assert_strict.equal(stdin, address);

    });

    it('throws when no args nor stdin', async function () {

        await assert_strict.rejects(() => main(parse([])));

    });

    {

        const args = [
            [  '-h'    ],
            [ '--help' ],
        ];

        for (const x of args) {

            it(`print help summary for ${ x }`, async function () {

                const res = await new Promise<string>(async resolve => {
                    await main(parse(x), resolve);
                });

                assert_strict.equal(res, USAGE);

            });

        }

    }

});





describe('xfp', function () {

    it('supports -x', async function () {

        const mnemonic = `

            abandon abandon abandon abandon abandon abandon
            abandon abandon abandon abandon abandon about

        `.trim().split(/\s+/);

        await new Promise<string>(async function (resolve) {

            await main(parse([
                '-x',
                ...mnemonic,
            ]), resolve);

        }).then(res => assert_strict.equal(res, '73c5da0a'));

    });

    it('supports --xfp with --passphrase', async function () {

        const mnemonic = `

            abandon abandon abandon abandon abandon abandon
            abandon abandon abandon abandon abandon about

        `.trim().split(/\s+/);

        await new Promise<string>(async function (resolve) {

            await main(parse([
                '--xfp',
                '--passphrase', '7355608',
                ...mnemonic,
            ]), resolve);

        }).then(res => assert_strict.equal(res, 'a58f3f9e'));

    });

    it('supports --xfp from --import-xprv', async function () {

        const mnemonic = `

            denial magic satoshi blast forest mixed coffee
            genuine donkey moon sail cave eyebrow burst load

        `.trim().split(/\s+/);

        const [ xprv, xpub ] = await Promise.all([

            new Promise<string>(async function (res) {

                await main(parse([
                    '--export-xprv',
                    ...mnemonic,
                ]), res);

            }),

            new Promise<string>(async function (res) {

                await main(parse([
                    '--export-xpub',
                    ...mnemonic,
                ]), res);

            }),

        ]);

        await Promise.all([

            new Promise<string>(async function (resolve) {

                await main(parse([
                    '--xfp',
                    '--import-xprv', xprv,
                ]), resolve);

            }).then(res => assert_strict.equal(res, '3824d4c5')),

            new Promise<string>(async function (resolve) {

                await main(parse([
                    '--xfp',
                    '--import-xpub', xpub,
                ]), resolve);

            }).then(res => assert_strict.equal(res, '00000000')),

        ]);

    });

});





describe('xprv or xpub', function () {

    const mnemonic = `

        denial magic satoshi blast forest mixed coffee
        genuine donkey moon sail cave eyebrow burst load

    `.trim().split(/\s+/);

    for (const [ type, account ] of [

        [ 'wpkh', 0 ],
        [  'pkh', 5 ],
        [   'tr', 9 ],

    ] as const) {

        it(`same on   -f ${ type }   -a ${ account }`, async function () {

            const init = [
                '--format', type,
                '--account', account.toString(),
            ];

            const address = await new Promise<string>(async function (res) {

                await main(parse(init.concat([
                    ...mnemonic,
                ])), res);

            });

            const [ xprv, xpub ] = await Promise.all([

                new Promise<string>(async function (res) {

                    await main(parse(init.concat([
                        '--export-xprv',
                        ...mnemonic,
                    ])), res);

                }),

                new Promise<string>(async function (res) {

                    await main(parse(init.concat([
                        '--export-xpub',
                        ...mnemonic,
                    ])), res);

                }),

            ]);

            const arr = await Promise.all([

                new Promise<string>(async function (res, rej) {

                    await main(parse(init.concat([
                        '--import-xprv', xprv,
                    ])), res).catch(rej);

                }),

                new Promise<string>(async function (res, rej) {

                    await main(parse(init.concat([
                        '--import-xpub', xpub,
                    ])), res).catch(rej);

                }),

            ]);

            assert_strict(arr.every(res => res === address));

        });

    }

});

