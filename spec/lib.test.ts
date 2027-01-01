import { describe, it } from 'node:test';
import assert_strict from 'node:assert/strict';

import { HDKey } from '@scure/bip32';
import { mnemonicToSeedSync } from '@scure/bip39';

import { get_address_by, NETWORKS } from '../src/lib.ts';





describe('get_address_by', function () {

    const buf = mnemonicToSeedSync(`

        denial magic satoshi blast forest mixed coffee
        genuine donkey moon sail cave eyebrow burst load

    `.trim().replaceAll(/\W+/g, ' '));

    const key = HDKey.fromMasterSeed(buf);
    const piv = HDKey.fromExtendedKey(key.privateExtendedKey);
    const ext = HDKey.fromExtendedKey(key.publicExtendedKey);
    const pub = new HDKey({ publicKey: key.publicKey! });

    for (const [ type, addr ] of [

        [ 'pkh', '167rxpGrrVbePwUo6KfPo3rY3xUWdBWeBu' ],
        [ 'wpkh', 'bc1q8qjdf3dtmzr4gd8zgyhm3dgfuayu7xak4mu8dg' ],
        [ 'tr', 'bc1plsv2cux8mr26a5tgyx673nuvnqlum5zzt69vw8942h3r2ma6fqfqy5dmux' ],

    ] as const) {

        it(`for type: ${ type }`, function () {

            const f = get_address_by(type);

            for (const x of [ key, piv, ext, pub ]) {

                assert_strict.equal(f(x), addr, type);

            }

        });

    }

    it('uses exact addresses for test networks and formats', function () {

        for (const [ network, type, addr ] of [

            [ 'testnet',  'pkh', 'mkdpFsMqfX2uB3xQotdmcy4rux5DaWHpGd' ],
            [ 'testnet', 'wpkh', 'tb1q8qjdf3dtmzr4gd8zgyhm3dgfuayu7xakla85km' ],
            [ 'testnet',   'tr', 'tb1plsv2cux8mr26a5tgyx673nuvnqlum5zzt69vw8942h3r2ma6fqfqnum5xf' ],

            [ 'signet',  'pkh', 'mkdpFsMqfX2uB3xQotdmcy4rux5DaWHpGd' ],
            [ 'signet', 'wpkh', 'tb1q8qjdf3dtmzr4gd8zgyhm3dgfuayu7xakla85km' ],
            [ 'signet',   'tr', 'tb1plsv2cux8mr26a5tgyx673nuvnqlum5zzt69vw8942h3r2ma6fqfqnum5xf' ],

            [ 'regtest',  'pkh', 'mkdpFsMqfX2uB3xQotdmcy4rux5DaWHpGd' ],
            [ 'regtest', 'wpkh', 'bcrt1q8qjdf3dtmzr4gd8zgyhm3dgfuayu7xaka57epj' ],
            [ 'regtest',   'tr', 'bcrt1plsv2cux8mr26a5tgyx673nuvnqlum5zzt69vw8942h3r2ma6fqfq793jnn' ],

        ] as const) {

            const f = get_address_by(type, NETWORKS[network]);

            assert_strict.equal(f(key), addr, `${ network }/${ type }`);

        }

    });

    it('throws on invalid HDKey', function () {

        const f = get_address_by('tr');

        assert_strict.throws(function () {

            f({});

        }, /invalid HDKey/);

    });

    it('throws on unknown type', function () {

        // @ts-expect-error assert throws
        const f = get_address_by('wat');

        assert_strict.throws(function () {

            f(key);

        }, /getAddress: unknown type=wat/);

    });

});

