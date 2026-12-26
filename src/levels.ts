interface LevelOptions {
    /** Left end of the walk, top and first direction of each cat. */
    cats: [number, number, 1 | -1][];
    /** Name of the tilemap. */
    map: string;
    /** Top of the knight, at the left end of the level. */
    start: number;
}

const LEVELS: LevelOptions[] = [
    {
        cats: [
            [400, 548, 1],
            [1150, 548, -1],
            [1900, 548, 1],
            [2650, 548, -1],
            [415, 288, 1],
            [1540, 33, -1],
            [4680, 548, 1]
        ],
        map: 'tilemap',
        start: 542
    },
    {
        cats: [
            [560, 1188, 1],
            // Under the hill
            [1450, 1188, -1],
            [1650, 1188, 1],
            // On the hill
            [1650, 420, -1],
            // At the bottom of the gaps
            [3250, 1188, 1],
            [4830, 1188, -1],
            // Above the gaps
            [3804, 420, 1],
            [6080, 164, -1]
        ],
        map: 'tilemap2',
        start: 926
    }
];

export { LEVELS };
