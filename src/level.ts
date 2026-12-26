import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { LevelOptions } from './generateLevel';

const WIDTH = 1365;
const HEIGHT = 768;
const FIRST_MAP = 'tilemap';
const GENERATED_MAP = 'generated-tilemap';

class Level {
    crates: Phaser.Group;
    ground: Phaser.TilemapLayer;

    private crateDebris: Phaser.Particles.Arcade.Emitter;

    static loadAssets(game: Phaser.Game) {
        game.load.image('background', 'assets/images/BG_resize.png');
        game.load.image('tileset', 'assets/images/tiles/tileset.png');
        game.load.image('Bone (1)', 'assets/images/tiles/Bone (1).png');
        game.load.image('Bone (2)', 'assets/images/tiles/Bone (2).png');
        game.load.image('Bone (3)', 'assets/images/tiles/Bone (3).png');
        game.load.image('Bone (4)', 'assets/images/tiles/Bone (4).png');
        game.load.image('ArrowSign', 'assets/images/objects/ArrowSign.png');
        game.load.image('Bush (1)', 'assets/images/objects/Bush (1).png');
        game.load.image('Bush (2)', 'assets/images/objects/Bush (2).png');
        game.load.image('Crate', 'assets/images/objects/Crate.png');
        game.load.image('DeadBush', 'assets/images/objects/DeadBush.png');
        game.load.image('Skeleton', 'assets/images/objects/Skeleton.png');
        game.load.image('TombStone (1)', 'assets/images/objects/TombStone (1).png');
        game.load.image('TombStone (2)', 'assets/images/objects/TombStone (2).png');
        game.load.image('Tree', 'assets/images/objects/Tree.png');
        game.load.tilemap(FIRST_MAP, 'assets/tilemaps/tilemap.json', null, Phaser.Tilemap.TILED_JSON);
    }

    constructor(private game: Phaser.Game, generatedMap?: LevelOptions['map']) {

        this.playMusic();

        let background = game.add.tileSprite(0, 0, WIDTH, HEIGHT, 'background');
        background.fixedToCamera = true;

        if (generatedMap) {
            // With the same tilesets
            const data = { ...game.cache.getTilemapData(FIRST_MAP).data, ...generatedMap };
            game.cache.addTilemap(GENERATED_MAP, null, data, Phaser.Tilemap.TILED_JSON);
        }

        let map = game.add.tilemap(generatedMap ? GENERATED_MAP : FIRST_MAP);

        map.addTilesetImage('tileset');
        map.addTilesetImage('Bone (1)');
        map.addTilesetImage('Bone (2)');
        map.addTilesetImage('Bone (3)');
        map.addTilesetImage('Bone (4)');
        map.addTilesetImage('ArrowSign');
        map.addTilesetImage('Bush (1)');
        map.addTilesetImage('Bush (2)');
        map.addTilesetImage('Crate');
        map.addTilesetImage('DeadBush');
        map.addTilesetImage('Skeleton');
        map.addTilesetImage('TombStone (1)');
        map.addTilesetImage('TombStone (2)');
        map.addTilesetImage('Tree');

        map.createFromObjects('background', 21, 'Tree');
        map.createFromObjects('background', 22, 'Skeleton');
        map.createFromObjects('background', 23, 'ArrowSign');
        map.createFromObjects('background', 24, 'Bush (1)');
        map.createFromObjects('background', 25, 'Bush (2)');
        map.createFromObjects('background', 26, 'TombStone (1)');
        map.createFromObjects('background', 27, 'TombStone (2)');
        map.createFromObjects('background', 29, 'DeadBush');

        this.crates = game.add.physicsGroup();
        map.createFromObjects('background', 28, 'Crate', undefined, true, false, this.crates);
        this.crates.setAll('body.immovable', true);
        this.crates.setAll('body.moves', false);

        this.ground = map.createLayer('ground');
        this.ground.resizeWorld();

        game.physics.arcade.enable(this.ground);
        this.ground.body.friction.x = 1;

        map.setCollisionBetween(1, 16, true, 'ground');

        let deco = map.createLayer('deco');
        deco.alpha = 0.5;

        this.crateDebris = game.add.emitter(0, 0, 20);
        this.crateDebris.makeParticles('Crate');
        this.crateDebris.setScale(0.15, 0.35, 0.15, 0.35);
        this.crateDebris.setYSpeed(-700, -100);
    }

    breakCrate(crate: Phaser.Sprite): void {
        this.crateDebris.position.set(crate.centerX, crate.centerY);
        this.crateDebris.explode(1000, 10);
        crate.kill();
    }

    /**
     * Puts a sprite that something has just pushed back in front of the walls and the crates: the physics only see
     * the moves made before their own collisions. Returns the way back.
     */
    stop(sprite: Phaser.Sprite): number {
        const { body } = sprite;
        const { x } = body;

        // Phaser does not check twice in a step the side that a wall has blocked
        body.blocked.left = false;
        body.blocked.right = false;
        // Off the ground under the feet, which is not a wall
        body.y--;
        this.game.physics.arcade.collide(sprite, [this.ground, this.crates]);
        body.y++;

        return body.x - x;
    }

    /** Does nothing until the music is loaded. */
    playMusic(): void {
        if (this.game.cache.checkSoundKey('music')) {
            this.game.add.audio('music', 0.3, true).play();
        }
    }
}

export { Level };