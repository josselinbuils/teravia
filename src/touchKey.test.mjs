import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TouchKey } from './touchKey.ts';

describe('TouchKey', () => {
    const CODE = 38;

    /** A keyboard, and what the game reads at each step while a finger does something. */
    function setup() {
        const down = new Set();
        const key = new TouchKey({
            isDown: (code) => down.has(code),
            processKeyDown: ({ keyCode }) => down.add(keyCode),
            processKeyUp: ({ keyCode }) => down.delete(keyCode)
        }, CODE);
        const step = () => {
            key.update();
            return down.has(CODE);
        };

        return { down, key, step };
    }

    it('changes at once, like a key', () => {
        const { down, key, step } = setup();
        key.hold(true);
        assert.equal(down.has(CODE), true);
        assert.deepEqual([step(), step()], [true, true]);
        key.hold(false);
        assert.equal(down.has(CODE), false);
        assert.deepEqual([step(), step()], [false, false]);
    });

    it('keeps the taps shorter than a step', () => {
        const { key, step } = setup();
        [true, false].forEach((isHeld) => key.hold(isHeld));
        assert.deepEqual([step(), step(), step()], [true, false, false]);
        [true, false, true, false].forEach((isHeld) => key.hold(isHeld));
        assert.deepEqual([step(), step(), step(), step(), step()], [true, false, true, false, false]);
    });

    it('stays held when the game releases all its keys', () => {
        const { down, key, step } = setup();
        key.hold(true);
        step();
        down.clear();
        assert.equal(step(), true);
        key.hold(false);
        assert.equal(step(), false);
    });

    it('lets go at once of what it holds, and only of that', () => {
        const { down, key, step } = setup();
        [true, false, true].forEach((isHeld) => key.hold(isHeld));
        key.release();
        assert.equal(down.has(CODE), false);
        assert.equal(step(), false);
        down.add(CODE);
        assert.equal(step(), true);
    });
});
