export interface Setting {
    /** Of its pictures. */
    folder: string;
    /** Its sky is too light for light texts. */
    isDay: boolean;
    /** Name, width and height of the picture of each object, from the tile FIRST_OBJECT on. */
    objects: [string, number, number][];
    /** Of the texts at the top of the screen, in pixels, for a ground that has their color at places. */
    outline: number;
    /** The background continues the top of the sky. */
    windowColors: { background: string, title: string };
}

const LEVELS_PER_SETTING = 3;

/** In turn. */
const SETTINGS: Setting[] = [
    {
        folder: 'assets/images',
        isDay: false,
        // In the order of the first level
        objects: [
            ['Tree', 286, 239],
            ['Skeleton', 102, 50],
            ['ArrowSign', 86, 87],
            ['Bush (1)', 182, 90],
            ['Bush (2)', 100, 64],
            ['TombStone (1)', 54, 55],
            ['TombStone (2)', 53, 76],
            ['Crate', 106, 106],
            ['DeadBush', 132, 74]
        ],
        outline: 0,
        windowColors: { background: '#1a1d1e', title: '#508a94' }
    },
    {
        folder: 'assets/images/desert',
        isDay: true,
        objects: [
            ['Tree', 313, 260],
            ['Skeleton', 150, 51],
            ['ArrowSign', 84, 87],
            ['Bush', 145, 88],
            ['Cactus (1)', 108, 111],
            ['Cactus (2)', 86, 96],
            ['Stone', 124, 73],
            ['Crate', 106, 106],
            ['DeadBush', 131, 74]
        ],
        outline: 5,
        windowColors: { background: '#c5e2fe', title: '#33618c' }
    },
    {
        folder: 'assets/images/winter',
        isDay: false,
        objects: [
            ['Tree', 228, 280],
            ['Stone', 124, 78],
            ['ArrowSign', 87, 93],
            ['Trees', 364, 280],
            ['Crystal', 97, 78],
            ['SnowMan', 120, 130],
            ['Igloo', 368, 145],
            ['Crate', 106, 106]
        ],
        outline: 5,
        windowColors: { background: '#1e3970', title: '#9db9ee' }
    }
];

function getSetting(level: number): Setting {
    return SETTINGS[Math.floor((level - 1) / LEVELS_PER_SETTING) % SETTINGS.length];
}

export { getSetting };
