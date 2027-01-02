import { describe, it } from 'node:test';
import assert_strict from 'node:assert/strict';

import { parse } from '../src/parse.ts';





describe('parse', function () {

    it('throws on invalid format', function () {

        assert_strict.throws(() => parse([       '-f', 'wat' ]));
        assert_strict.throws(() => parse([ '--format', 'wat' ]));

    });

    it('defaults to mainnet and accepts the supported networks', function () {

        assert_strict.equal(parse([]).network, 'mainnet');

        for (const network of [
            'testnet',
            'signet',
            'regtest',
        ]) {

            assert_strict.equal(
                parse([ '--network', network ]).network,
                network,
            );

        }

        for (const network of [ 'testnet3', 'testnet4' ]) {

            assert_strict.equal(
                parse([ '--network', network ]).network,
                'testnet',
            );

        }

    });

    it('throws on an unsupported network', function () {

        for (const network of [ 'tegtest', 'testnet5' ]) {

            assert_strict.throws(
                () => parse([ '--network', network ]),
                /invalid key/,
            );

        }

    });

    it('throws on invalid account', function () {

        assert_strict.throws(() => parse([        '-a', 'wat' ]));
        assert_strict.throws(() => parse([ '--account', '4.2' ]));
        assert_strict.throws(() => parse([ '--account', '-1' ]));
        assert_strict.throws(() => parse([ '--account', '2147483648' ]));
        assert_strict.throws(() => parse([ '--account', 'Infinity' ]));
        assert_strict.throws(() => parse([ '--account', '9007199254740992' ]));

    });

    it('accepts account indexes from zero through the unhardened limit', function () {

        assert_strict.equal(parse([]).account, '0');
        assert_strict.equal(parse([ '--account', '0' ]).account, '0');
        assert_strict.equal(
            parse([ '--account', '2147483647' ]).account,
            '2147483647',
        );

    });

    it('throws on invalid num', function () {

        for (const num of [
            '0',
            '-1',
            '4.2',
            'Infinity',
            'NaN',
            '9007199254740992',
            '2147483649',
            'wat',
            '1e3',
            '0x10',
            '',
        ]) {

            assert_strict.throws(
                () => parse([ '--num', num ]),
                `expected --num ${ JSON.stringify(num) } to be rejected`,
            );

        }

    });

    it('accepts positive num values within the HD address-index limit', function () {

        assert_strict.equal(parse([]).n, 1);
        assert_strict.equal(parse([ '--num', '1' ]).n, 1);
        assert_strict.equal(parse([ '-n', '2147483648' ]).n, 2147483648);

    });

    it('throws on unknown options', function () {

        assert_strict.throws(() => parse([ '--wat' ]));

    });

    it('throws on conflicting key options', function () {

        const combinations = [
            [ '--export-xprv', '--export-xpub' ],
            [ '--import-xprv', 'xprv', '--import-xpub', 'xpub' ],
            [ '--import-xprv=', '--export-xprv' ],
            [ '--export-xprv', '--import-xprv', 'xprv' ],
            [ '--export-xpub', '--import-xpub', 'xpub' ],
            [ '--export-xprv', '--import-xpub', 'xpub' ],
            [ '--export-xpub', '--import-xprv', 'xprv' ],
        ];

        for (const options of combinations) {

            assert_strict.throws(
                () => parse(options),
                `expected ${ options.join(' ') } to be rejected`,
            );

        }

    });

    it('throws on empty imported keys', function () {

        assert_strict.throws(() => parse([

            '--import-xprv=',

        ]), /imported key must not be empty/);

        assert_strict.throws(() => parse([

            '--import-xpub=',

        ]), /imported key must not be empty/);

    });

});

