import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getSetting } from './settings.ts';

describe('getSetting', () => {
    const LEVELS = Array.from({ length: 12 }, (_, i) => i + 1);

    it('changes every three levels, after the first one', () => {
        const names = LEVELS.map((level) => getSetting(level).folder.split('/')[2] ?? 'graveyard');

        assert.deepEqual(names, [
            'graveyard',
            'desert', 'desert', 'desert',
            'winter', 'winter', 'winter',
            'graveyard', 'graveyard', 'graveyard',
            'desert', 'desert'
        ]);
    });

    it('gives the size of the pictures, with the sign and the crate where the levels expect them', () => {
        LEVELS.forEach((level) => {
            const { folder, objects } = getSetting(level);

            objects.forEach(([name, width, height]) => {
                const picture = readFileSync(`${import.meta.dirname}/${folder.replace('assets', 'assets/game')}/objects/${name}.png`);
                assert.deepEqual([picture.readUInt32BE(16), picture.readUInt32BE(20)], [width, height], name);
            });
            assert.equal(objects[2][0], 'ArrowSign');
            assert.equal(objects[7][0], 'Crate');
        });
    });
});
