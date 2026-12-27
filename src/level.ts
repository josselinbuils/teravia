import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { BigCat } from './bigCat';
import { FIRST_OBJECT, LevelOptions } from './generateLevel';
import { Setting } from './settings';

const WIDTH = 1365;
const HEIGHT = 768;
const FIRST_MAP = 'tilemap';
const GENERATED_MAP = 'generated-tilemap';
const BONES = ['Bone (1)', 'Bone (2)', 'Bone (3)', 'Bone (4)'];

class Level {
    crates: Phaser.Group;
    ground: Phaser.TilemapLayer;

    /** Whose pictures are loaded. */
    static setting: Setting;

    private background: Phaser.TileSprite;
    private crateDebris: Phaser.Particles.Arcade.Emitter;
    private deco: Phaser.TilemapLayer;
    private music: Phaser.Sound;

    static loadAssets(game: Phaser.Game) {
        BONES.forEach(name => game.load.image(name, `assets/images/tiles/${name}.png`));
        game.load.tilemap(FIRST_MAP, 'assets/tilemaps/tilemap.json', null, Phaser.Tilemap.TILED_JSON);
    }

    /** In the place of the pictures of another setting, which nothing must show any more. */
    static loadSetting(game: Phaser.Game, setting: Setting) {
        if (setting === Level.setting) {
            return;
        }

        const { folder, objects, windowColors } = setting;
        Level.setting = setting;

        game.load.image('background', `${folder}/BG_resize.png`);
        game.load.image('tileset', `${folder}/tiles/tileset.png`);
        game.load.image('grass', `${folder}/tiles/Tile (2).png`);
        objects.forEach(([name]) => game.load.image(name, `${folder}/objects/${name}.png`));
        BigCat.loadPictures(game, folder);

        // Around the game, then around the window of the portfolio
        document.body.style.background = windowColors.background;
        window.parent.postMessage({ windowColors }, '*');
    }

    constructor(private game: Phaser.Game, generatedMap?: LevelOptions['map']) {

        this.playMusic();

        this.background = game.add.tileSprite(0, 0, WIDTH, HEIGHT, 'background');
        this.background.fixedToCamera = true;

        if (generatedMap) {
            // With the same tilesets
            const data = { ...game.cache.getTilemapData(FIRST_MAP).data, ...generatedMap };
            game.cache.addTilemap(GENERATED_MAP, null, data, Phaser.Tilemap.TILED_JSON);
        }

        let map = game.add.tilemap(generatedMap ? GENERATED_MAP : FIRST_MAP);

        ['tileset', ...BONES].forEach(name => map.addTilesetImage(name));

        this.crates = game.add.physicsGroup();

        Level.setting.objects.forEach(([name], i) => map.createFromObjects('background', FIRST_OBJECT + i, name,
            undefined, true, false, name === 'Crate' ? this.crates : undefined));

        // Above the other objects
        game.world.bringToTop(this.crates);
        this.crates.setAll('body.immovable', true);
        this.crates.setAll('body.moves', false);

        this.ground = map.createLayer('ground');
        this.ground.resizeWorld();

        game.physics.arcade.enable(this.ground);
        this.ground.body.friction.x = 1;

        map.setCollisionBetween(1, 16, true, 'ground');

        this.deco = map.createLayer('deco');
        this.deco.alpha = 0.5;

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

    /** To call when the shape of the screen changes. */
    place(): void {
        this.background.cameraOffset.x = (this.game.width - WIDTH) / 2;
        [this.ground, this.deco].forEach(layer => layer.resize(this.game.width, HEIGHT));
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
            this.music = this.game.add.audio('music', 0.3, true).play();
        }
    }

    stopMusic(): void {
        if (this.music) {
            this.music.fadeOut(300);
        }
    }
}

export { Level };