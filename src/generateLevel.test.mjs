import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { generateLevel as generate } from './generateLevel.ts';
import { getSetting } from './settings.ts';

describe('generateLevel', () => {
    const TILE_SIZE = 128;
    const LEVELS = Array.from({ length: 100 }, (_, i) => i + 2);
    // Distance between two places of the knight
    const STEP = 32;
    // Of the body of the knight, see knight.ts, then its moves for 1/60 s, see player.ts
    const HALF_WIDTH = 36.5;
    const HEIGHT = 91;
    const ACCELERATION = 10000 / 3600;
    const GRAVITY = 3000 / 3600;
    const JUMP = 800 / 60;
    const SECOND_JUMP = 1200 / 60;
    const SPEED = 700 / 60;

    const generateLevel = (level) => generate(level, getSetting(level).objects);

    const getGrid = ({ map: { height, layers, width } }) => ({
        height,
        isSolid: (column, row) =>
            column < 0 || column >= width || row >= height || (row >= 0 && layers[0].data[row * width + column] > 0),
        width
    });

    /** Everywhere the knight can go from each place where it can stand. */
    const explore = ({ height, isSolid, width }) => {
        const isFree = (x, feet) => {
            for (let row = Math.floor((feet - HEIGHT) / TILE_SIZE); row * TILE_SIZE < feet; row++) {
                for (let column = Math.floor((x - HALF_WIDTH) / TILE_SIZE); column * TILE_SIZE < x + HALF_WIDTH; column++) {
                    if (isSolid(column, row)) {
                        return false;
                    }
                }
            }
            return feet >= HEIGHT;
        };
        const isStanding = (x, feet) => feet % TILE_SIZE === 0 && isFree(x, feet) && !isFree(x, feet + 1);
        const getPlace = (x, feet) => `${Math.round(x / STEP) * STEP},${feet}`;

        /** Holds a direction after a delay, and jumps a second time or not. Returns where the knight lands. */
        const jump = (x, feet, direction, delay, secondJump) => {
            let speedX = 0;
            let speedY = delay < 0 ? 0 : -JUMP;

            for (let tick = 0; tick < 600; tick++) {
                if (tick === secondJump) {
                    speedY = -SECOND_JUMP;
                }
                if (tick >= delay) {
                    speedX = direction * Math.min(SPEED, Math.abs(speedX) + ACCELERATION);
                }
                if (isFree(x + speedX, feet)) {
                    x += speedX;
                } else {
                    speedX = 0;
                }

                speedY += GRAVITY;

                if (isFree(x, feet + speedY)) {
                    feet += speedY;
                } else if (speedY > 0) {
                    return [x, Math.ceil(feet / TILE_SIZE) * TILE_SIZE];
                } else {
                    speedY = 0;
                }
            }
            assert.fail('the knight never lands');
        };

        const ways = new Map();

        for (let feet = TILE_SIZE; feet < height * TILE_SIZE; feet += TILE_SIZE) {
            for (let x = STEP * 2; x < width * TILE_SIZE - STEP; x += STEP) {
                if (!isStanding(x, feet)) {
                    continue;
                }

                const next = new Set();

                for (const direction of [-1, 1]) {
                    if (isStanding(x + direction * STEP, feet)) {
                        next.add(getPlace(x + direction * STEP, feet));
                    }
                    next.add(getPlace(...jump(x, feet, direction, -1)));

                    for (const delay of [0, 6, 12, 18, 24, 30]) {
                        for (const secondJump of [undefined, 12, 16, 24]) {
                            next.add(getPlace(...jump(x, feet, direction, delay, secondJump)));
                        }
                    }
                }
                ways.set(getPlace(x, feet), next);
            }
        }

        return { getPlace, ways };
    };

    const follow = (start, ways) => {
        const seen = new Set([start]);

        for (const place of seen) {
            ways.get(place)?.forEach((next) => seen.add(next));
        }
        return seen;
    };

    it('makes levels that can all be finished, wherever the knight and the cats fall', () => {
        LEVELS.forEach((number) => {
            const level = generateLevel(number);
            const grid = getGrid(level);
            const { getPlace, ways } = explore(grid);
            const backWays = new Map();

            ways.forEach((nexts, place) => nexts.forEach((next) => {
                backWays.set(next, (backWays.get(next) ?? new Set()).add(place));
            }));

            const start = getPlace(64, level.start + 98);
            const exit = [...ways.keys()].findLast((place) => place.startsWith(`${grid.width * TILE_SIZE - 64},`));
            const reached = follow(start, ways);
            const leading = follow(exit, backWays);

            assert.ok(ways.has(start), `start of level ${number}`);
            ways.forEach((_, place) => {
                assert.ok(reached.has(place), `level ${number}: no way to ${place}`);
                assert.ok(leading.has(place), `level ${number}: no way out of ${place}`);
            });
        });
    });

    it('leaves room for the knight and a cat between a wall and a slab', () => {
        LEVELS.forEach((number) => {
            const { height, isSolid, width } = getGrid(generateLevel(number));

            for (let row = 2; row < height; row++) {
                for (let column = 1; column < width - 1; column++) {
                    const isFloor = isSolid(column, row) && !isSolid(column, row - 1);
                    const isHole = !isSolid(column, row - 2) && isSolid(column - 1, row - 2) && isSolid(column + 1, row - 2);
                    const isCorner = isSolid(column - 1, row - 1) || isSolid(column + 1, row - 1);

                    assert.ok(!isFloor || !isHole || !isCorner, `level ${number}: column ${column}, row ${row}`);
                }
            }
        });
    });

    it('gives each enemy flat ground to walk on, away from the knight and the crates', () => {
        LEVELS.forEach((number) => {
            const level = generateLevel(number);
            const { isSolid } = getGrid(level);
            const crates = level.map.layers[1].objects.filter(({ gid }) => gid === 28);

            const enemies = [
                ...level.cats.map(([left, top]) => [left, top + 92]),
                ...level.bigCats.map(([left, top]) => [left, top + 121])
            ];

            assert.ok(enemies.length >= 8, `${enemies.length} enemies in level ${number}`);
            enemies.forEach(([left, bottom]) => {
                const row = bottom / TILE_SIZE;

                assert.ok(left >= 600);
                // From where the body starts to where it turns around, see enemy.ts
                for (const x of [left - 31, left + 128, left + 256, left + 459]) {
                    assert.ok(isSolid(Math.floor(x / TILE_SIZE), row), `ground of level ${number}`);
                    assert.ok(!isSolid(Math.floor(x / TILE_SIZE), row - 1), `wall of level ${number}`);
                }
                assert.ok(!crates.some(({ x, y }) => y === row * TILE_SIZE && x > left - 137 && x < left + 459));
            });
        });
    });

    it('mixes big cats with the other ones from level 3 on, more and more until level 10', () => {
        const counts = LEVELS.map((number) => generateLevel(number).bigCats.length);

        assert.deepEqual(counts.slice(0, 9), [0, 1, 2, 2, 3, 3, 3, 4, 4]);
        assert.ok(counts.slice(9).every((count) => count === 4));
    });

    it('always makes the same level for a number', () => {
        assert.deepEqual(generateLevel(12), generateLevel(12));
        assert.notDeepEqual(generateLevel(12).map, generateLevel(18).map);
    });
});
