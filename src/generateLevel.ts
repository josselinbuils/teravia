export interface LevelOptions {
    /** Like the cats. */
    bigCats: [number, number, 1 | -1][];
    /** Left end of the walk, top and first direction of each cat. */
    cats: [number, number, 1 | -1][];
    catVelocity: number;
    /** In the format of Tiled without the tilesets, or nothing for the level that has its own file. */
    map?: { height: number, layers: any[], width: number };
    /** Top of the knight, at the left end of the level. */
    start: number;
}

/** Integer between two others, both included. */
type Random = (min: number, max: number) => number;

/** Adds columns to a terrain, which end at the altitude where they start. */
type Section = (terrain: Terrain, random: Random, difficulty: number) => void;

const TILE_SIZE = 128;
// Of the bodies, from the top of the sprite to the ground
const CAT_HEIGHT = 92;
const BIG_CAT_HEIGHT = 121;
const KNIGHT_HEIGHT = 98;
const CAT_WALK = 4;
// At both ends of the level, in tiles
const MARGIN = 6;
const MIN_HEIGHT = 6;
/** The knight reaches 2.7 tiles with a double jump. */
const MAX_CLIMB = 2;
/** Between a wall and a slab, room for the knight and a cat in tiles. */
const GAP = 2;
/** Number of levels between the easiest one and the hardest ones. */
const LEARNING = 8;

/** Tiles of the objects, whatever the setting. */
const FIRST_OBJECT = 21;
const SIGN = 23;
const CRATE = 28;
const BONES = [17, 20];

/** Altitudes are in tiles, the ground starts at 0 and may go under it. */
class Terrain {
    /** Altitude of each column. */
    ground: number[] = [];
    slabs: { left: number, thickness: number, top: number, width: number }[] = [];

    get altitude(): number {
        return this.ground[this.ground.length - 1];
    }

    /** Returns its left end. */
    addGround(width: number, altitude: number): number {
        const left = this.ground.length;

        for (let i = 0; i < width; i++) {
            this.ground.push(altitude);
        }

        return left;
    }

    addSlab(left: number, width: number, top: number, thickness = 1): void {
        this.slabs.push({ left, thickness, top, width });
    }

    /** Whether there is some earth between an altitude and the one below. */
    isSolid(column: number, altitude: number): boolean {
        return altitude <= this.ground[column] || this.slabs.some(({ left, thickness, top, width }) =>
            column >= left && column < left + width && altitude <= top && altitude > top - thickness);
    }
}

/** Wall at the right of its foot, or at the left when it goes down, with the slabs that help to climb it. */
function addWall(terrain: Terrain, height: number, down = false): void {
    const { altitude } = terrain;
    const bottom = down ? altitude - height : altitude;
    // First column and width of each slab, from the lowest one
    const slabs = height > 2 * MAX_CLIMB ? [[GAP, 3], [6, 2]] : [[GAP, 3]];
    const width = height > 2 * MAX_CLIMB ? 9 : 2 * GAP + 3;
    const left = terrain.addGround(width, bottom);

    slabs.forEach(([column, slabWidth], i) => terrain.addSlab(
        left + (down ? width - column - slabWidth : column),
        slabWidth,
        bottom + (i + 1) * MAX_CLIMB
    ));
}

const addFlat: Section = (terrain, random) => {
    const { altitude } = terrain;
    const width = random(7, 10);
    const slabWidth = random(3, width - 2 * GAP);
    terrain.addSlab(terrain.ground.length + random(GAP, width - GAP - slabWidth), slabWidth, altitude + MAX_CLIMB);
    terrain.addGround(width, altitude);
};

const addDitch: Section = (terrain, random) => {
    const { altitude } = terrain;
    terrain.addGround(3, altitude);
    terrain.addGround(random(3, 5), altitude - random(1, MAX_CLIMB));
    terrain.addGround(3, altitude);
};

const addHill: Section = (terrain, random, difficulty) => {
    const { altitude } = terrain;
    terrain.addGround(2, altitude);

    for (let i = random(1, 2 + difficulty); i > 0; i--) {
        terrain.addGround(random(3, 6), terrain.altitude + random(1, MAX_CLIMB));
    }
    while (terrain.altitude > altitude) {
        terrain.addGround(random(3, 6), Math.max(altitude, terrain.altitude - random(1, MAX_CLIMB)));
    }
};

const addTower: Section = (terrain, random, difficulty) => {
    const height = random(3, 4 + 2 * difficulty);
    addWall(terrain, height);
    terrain.addGround(random(5, 8), terrain.altitude + height);
    addWall(terrain, height, true);
};

const addPit: Section = (terrain, random, difficulty) => {
    const { altitude } = terrain;
    const depth = random(3, 4 + 2 * difficulty);
    terrain.addGround(3, altitude);
    addWall(terrain, depth, true);
    addWall(terrain, depth);
    terrain.addGround(3, altitude);
};

/** Roof to run on or under. */
const addTunnel: Section = (terrain, random) => {
    const { altitude } = terrain;
    const width = random(7, 11);
    // As wide on both sides, for a step on one of them
    const side = GAP + 3;
    const left = terrain.addGround(width + 2 * side, altitude);
    terrain.addSlab(left + side, width, altitude + 2 * MAX_CLIMB, 2);
    terrain.addSlab(left + (random(0, 1) ? GAP : side + width + 1), 2, altitude + MAX_CLIMB);
};

const addIslands: Section = (terrain, random, difficulty) => {
    const { altitude } = terrain;
    let top = altitude + MAX_CLIMB;

    terrain.addGround(GAP, altitude);

    for (let i = random(3, 4 + difficulty); i > 0; i--) {
        const width = random(3, 6);
        terrain.addSlab(terrain.addGround(width, altitude), width, top, top - altitude > 3 ? 2 : 1);
        terrain.addGround(random(1, 2 + difficulty), altitude);
        top = clamp(top + random(-MAX_CLIMB, MAX_CLIMB), altitude + MAX_CLIMB, altitude + 5);
    }

    terrain.addGround(GAP - 1, altitude);
};

/** One per level, in turn. */
const THEMES: Section[][] = [
    [addHill, addHill, addFlat],
    [addTunnel, addHill, addDitch],
    [addPit, addDitch, addFlat],
    [addIslands, addIslands, addFlat],
    [addTower, addTower, addFlat],
    [addHill, addTunnel, addPit, addIslands, addTower, addDitch]
];

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

/** The same numbers for the same seed, so that a level never changes. */
function createRandom(seed: number): Random {
    let state = seed * 7919;

    return (min, max) => {
        state = state * 48271 % 2147483647;
        return min + state % (Math.floor(max) - min + 1);
    };
}

function createTerrain(level: number, random: Random, difficulty: number): Terrain {
    const terrain = new Terrain();
    const sections = THEMES[level % THEMES.length];
    const width = 40 + 40 * difficulty;

    terrain.addGround(MARGIN, 0);

    while (terrain.ground.length < width) {
        terrain.addGround(2, clamp(terrain.altitude + random(-MAX_CLIMB, MAX_CLIMB), 0, 3));
        sections[random(0, sections.length - 1)](terrain, random, difficulty);
    }

    terrain.addGround(MARGIN, terrain.altitude);
    return terrain;
}

/** In the tileset, from what surrounds a tile. */
function getGroundTile(isSolid: (column: number, row: number) => boolean, column: number, row: number): number {
    if (!isSolid(column, row)) {
        return 0;
    }

    const left = isSolid(column - 1, row);
    const right = isSolid(column + 1, row);

    if (!isSolid(column, row - 1)) {
        if (!isSolid(column, row + 1)) {
            return !left ? 14 : right ? 15 : 16;
        }
        if (!left || !right) {
            return left ? 3 : 1;
        }
        // At the foot of a wall, or not
        return isSolid(column + 1, row - 1) ? 7 : isSolid(column - 1, row - 1) ? 11 : 2;
    }
    if (!isSolid(column, row + 1)) {
        return !left ? 12 : right ? 9 : 13;
    }
    if (!left || !right) {
        return left ? 6 : 4;
    }
    return !isSolid(column - 1, row - 1) ? 8 : isSolid(column + 1, row - 1) ? 5 : 10;
}

/**
 * Endless and always the same for a number, harder and harder until it settles. Starts at 2.
 * Takes the objects of the setting.
 */
function generateLevel(level: number, objectSizes: [string, number, number][]): LevelOptions {
    const random = createRandom(level);
    const difficulty = Math.min(1, (level - 2) / LEARNING);
    const terrain = createTerrain(level, random, difficulty);
    const width = terrain.ground.length;

    // One tile under the lowest ground, and room to jump above the highest one
    const bottom = Math.min(...terrain.ground) - 1;
    const top = Math.max(...terrain.ground, ...terrain.slabs.map(slab => slab.top));
    const height = Math.max(MIN_HEIGHT, top - bottom + 3);
    const isSolid = (column: number, row: number) =>
        terrain.isSolid(clamp(column, 0, width - 1), bottom + height - row);

    const ground: number[] = [];
    const bones: number[] = [];
    /** Flat pieces of ground, all the way to the next wall or hole. */
    const floors: { left: number, row: number, width: number }[] = [];

    for (let row = 0; row < height; row++) {
        for (let column = 0; column < width; column++) {
            const tile = getGroundTile(isSolid, column, row);
            ground.push(tile);
            bones.push([2, 5].indexOf(tile) > -1 && random(1, 9) === 1 ? random(BONES[0], BONES[1]) : 0);

            if (tile > 0 && !isSolid(column, row - 1)) {
                const floor = floors[floors.length - 1];

                if (floor && floor.row === row && floor.left + floor.width === column) {
                    floor.width++;
                } else {
                    floors.push({ left: column, row, width: 1 });
                }
            }
        }
    }

    // Far enough from the knight
    const walks: { left: number, row: number }[] = [];
    floors.forEach(({ left, row, width: floorWidth }) => {
        const start = Math.max(left, MARGIN - 1);
        const count = Math.floor((left + floorWidth - start) / CAT_WALK);
        const shift = random(0, Math.max(0, left + floorWidth - start - count * CAT_WALK));

        for (let i = 0; i < count; i++) {
            walks.push({ left: start + shift + i * CAT_WALK, row });
        }
    });
    walks.sort((a, b) => a.left - b.left || a.row - b.row);

    const enemyCount = Math.min(walks.length, Math.round(8 + 4 * difficulty));
    const enemyWalks = [];

    // One in each part of the level
    for (let i = 0; i < enemyCount; i++) {
        const first = Math.floor(i * walks.length / enemyCount);
        const last = Math.floor((i + 1) * walks.length / enemyCount) - 1;
        enemyWalks.push(walks[random(first, last)]);
    }

    const scenery = objectSizes
        .map(([, objectWidth, objectHeight], i) => [FIRST_OBJECT + i, objectWidth, objectHeight])
        .filter(([gid]) => gid !== SIGN && gid !== CRATE);
    const objects = [];
    const addObject = (gid: number, x: number, row: number) =>
        objects.push({ gid, visible: true, x, y: row * TILE_SIZE });

    floors.forEach(({ left, row, width: floorWidth }) => {
        const isStart = left === 0;
        const isEnd = left + floorWidth === width;
        const right = (left + floorWidth - (isEnd ? MARGIN - 2 : 0)) * TILE_SIZE;
        let x = left * TILE_SIZE + (isStart ? 300 : random(10, 250));

        if (isStart) {
            addObject(SIGN, TILE_SIZE, row);
        }

        while (x < right) {
            const [gid, objectWidth, objectHeight] = scenery[random(0, scenery.length - 1)];
            const lastColumn = Math.floor((x + objectWidth) / TILE_SIZE);
            let isFree = x + objectWidth < right;

            for (let column = Math.floor(x / TILE_SIZE); column <= lastColumn; column++) {
                for (let above = Math.ceil(objectHeight / TILE_SIZE); above > 0; above--) {
                    isFree = isFree && !isSolid(column, row - above);
                }
            }
            if (isFree) {
                addObject(gid, x, row);
                x += objectWidth;
            }
            x += random(60, 500);
        }
        if (isEnd) {
            addObject(SIGN, right + TILE_SIZE / 2, row);
        }
    });

    for (let i = random(2, 4); i > 0; i--) {
        const floor = floors[random(0, floors.length - 1)];
        const column = floor.left + random(0, floor.width - 1);
        const isFree = column >= MARGIN - 1 && column < width - MARGIN && !enemyWalks.some(({ left, row }) =>
            row === floor.row && column >= left && column < left + CAT_WALK);

        if (isFree) {
            addObject(CRATE, column * TILE_SIZE + 11, floor.row);
        }
    }

    const cats: LevelOptions['cats'] = [];
    const bigCats: LevelOptions['bigCats'] = [];
    const bigCatCount = level > 2 ? Math.round(1 + 3 * difficulty) : 0;

    enemyWalks.forEach(({ left, row }, i) => {
        // As far from each other as possible
        const isBigCat = (i * bigCatCount + Math.floor(enemyCount / 2)) % enemyCount < bigCatCount;
        const top = row * TILE_SIZE - (isBigCat ? BIG_CAT_HEIGHT : CAT_HEIGHT);
        (isBigCat ? bigCats : cats).push([left * TILE_SIZE + 43, top, random(0, 1) ? 1 : -1]);
    });

    return {
        bigCats,
        cats,
        catVelocity: 100 + 50 * difficulty,
        map: {
            height,
            layers: [
                { data: ground, height, name: 'ground', opacity: 1, type: 'tilelayer', visible: true, width, x: 0, y: 0 },
                { name: 'background', objects, opacity: 1, type: 'objectgroup', visible: true, x: 0, y: 0 },
                { data: bones, height, name: 'deco', opacity: 0.5, type: 'tilelayer', visible: true, width, x: 0, y: 0 }
            ],
            width
        },
        start: (height - (terrain.ground[0] - bottom)) * TILE_SIZE - KNIGHT_HEIGHT
    };
}

export { FIRST_OBJECT, generateLevel };
