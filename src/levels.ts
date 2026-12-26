import { generateLevel, LevelOptions } from './generateLevel';

const FIRST_LEVEL: LevelOptions = {
    cats: [
        [400, 548, 1],
        [1150, 548, -1],
        [1900, 548, 1],
        [2650, 548, -1],
        [415, 288, 1],
        [1540, 33, -1],
        [4680, 548, 1]
    ],
    catVelocity: 100,
    start: 542
};

function getLevel(level: number): LevelOptions {
    return level === 1 ? FIRST_LEVEL : generateLevel(level);
}

export { getLevel };
