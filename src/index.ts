import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';
import * as _ from 'underscore';

import { Cat } from './cat';
import { Knight } from './knight';
import { Level } from './level';
import { LEVELS } from './levels';
import { Player } from './player';
import { Enemy } from './enemy';
import { SoundButton } from './soundButton';
import { load, save } from './storage';
import { FONT, INK, loadFont, PAPER } from './text';
import { TitleScreen } from './titleScreen';

const WIDTH = 1365;
const HEIGHT = 768;
// More pixels than the longest fall crosses in a frame, or it would go through the ground
const TILE_BIAS = 48;
// Heights on the screen between which the head of the knight moves without the camera
const CAMERA_TOP = 230;
const CAMERA_BOTTOM = 346;
// For a crate, or for the cat under the feet of the knight
const LONG_REACH = 110;
const BEST_TIME_KEY = 'teravia-best-time-';

class Teravia {
    /** An attack in the air that has not touched anything yet. */
    private airStrike = false;
    private clock: Phaser.Text;
    private closeTitleScreen: () => void = _.noop;
    private cursors: Phaser.CursorKeys;
    private enemies: Phaser.Group;
    private game: Phaser.Game;
    private introShown = false;
    private level: Level;
    /** In LEVELS, the one that Enter starts. */
    private levelIndex = 0;
    private loadingBar: Phaser.Graphics;
    private objective: { icon: Phaser.Sprite, text: Phaser.Text };
    private player: Player;
    private soundButton: SoundButton;
    private startTime: number;

    constructor() {
        this.game = new Phaser.Game(WIDTH, HEIGHT, Phaser.AUTO, 'content', this);
    }

    init(): void {
        this.game.stage.backgroundColor = INK;

        this.game.scale.scaleMode = Phaser.ScaleManager.SHOW_ALL;
        this.game.scale.fullScreenScaleMode = Phaser.ScaleManager.SHOW_ALL;
        this.game.scale.pageAlignHorizontally = true;
        this.game.scale.pageAlignVertically = true;
        this.game.scale.setResizeCallback(this.setMaxDimensions, this);
        // The title screen pauses the game, which then fits the window at this pace only
        this.game.scale.trackParentInterval = 100;
    }

    preload(): void {
        // Already loaded when the level restarts
        if (this.game.cache.checkImageKey('background')) {
            return;
        }

        this.loadingBar = this.game.add.graphics(WIDTH / 2 - 150, HEIGHT / 2);
        this.loadingBar.beginFill(0xf3e6c8);
        this.loadingBar.drawRect(0, 0, 300, 6);

        Cat.loadAssets(this.game);
        Level.loadAssets(this.game);
        Knight.loadAssets(this.game);
        TitleScreen.loadAssets(this.game);
    }

    loadUpdate(): void {
        this.loadingBar.scale.x = this.game.load.progress / 100;
    }

    create(): void {
        this.loadingBar.destroy();

        this.game.physics.startSystem(Phaser.Physics.ARCADE);

        // TILE_BIAS is an unknown property
        (<any> this.game.physics.arcade).TILE_BIAS = TILE_BIAS;

        this.cursors = this.game.input.keyboard.createCursorKeys();

        const { cats, map, start } = LEVELS[this.levelIndex];

        this.level = new Level(this.game, map);

        this.enemies = this.game.add.group();
        cats.forEach(([xMin, y, sens]) => this.enemies.add(<Enemy> new Cat(this.game, xMin, y, sens)));

        // Must be added after enemies
        this.player = new Knight(this.game, 30, start);
        Cat.setPlayer(this.player);
        this.player.events.onKilled.addOnce(this.lose, this);

        const { camera } = this.game;
        camera.follow(this.player);
        camera.deadzone = new Phaser.Rectangle(camera.view.halfWidth, CAMERA_TOP, 0, CAMERA_BOTTOM - CAMERA_TOP);

        this.game.physics.arcade.gravity.y = 3000;

        this.game.input.mspointer.capture = false;

        let fKey = this.game.input.keyboard.addKey(Phaser.Keyboard.F);
        fKey.onDown.add(() => {
            if (this.game.scale.isFullScreen) {
                this.game.scale.stopFullScreen();
            } else {
                this.game.scale.startFullScreen();
            }
        }, this);

        let escapeKey = this.game.input.keyboard.addKey(Phaser.Keyboard.ESC);
        escapeKey.onDown.add(() => this.game.scale.stopFullScreen(), this);

        let spaceKey = this.game.input.keyboard.addKey(Phaser.Keyboard.SPACEBAR);
        spaceKey.onDown.add(() => {
            if (this.game.paused) {
                return;
            }
            if (this.player.isJumping()) {
                this.airStrike = this.player.attackInAir() || this.airStrike;
            } else if (this.player.attack()) {
                this.strike();
            }
        }, this);

        let mKey = this.game.input.keyboard.addKey(Phaser.Keyboard.M);
        mKey.onDown.add(() => this.soundButton.toggle(), this);

        let lKey = this.game.input.keyboard.addKey(Phaser.Keyboard.L);
        lKey.onDown.add(() => {
            if (this.game.paused && this.isSecondLevelOpen()) {
                this.levelIndex = 1 - this.levelIndex;
                this.closeTitleScreen();
                this.game.state.restart();
            }
        }, this);

        let enterKey = this.game.input.keyboard.addKey(Phaser.Keyboard.ENTER);
        enterKey.onDown.add(() => this.closeTitleScreen(), this);
        this.game.input.onDown.add((pointer: Phaser.Pointer) => {
            // The sound button is the only target
            if (!pointer.targetObject) {
                this.closeTitleScreen();
            }
        }, this);

        const textStyle = { fill: PAPER, font: `30px ${FONT}` };

        this.objective = {
            icon: this.game.add.sprite(212, 4, 'cat-walk'),
            text: this.game.add.text(190, 8, '', textStyle)
        };
        this.objective.icon.scale.set(0.45);
        this.objective.icon.fixedToCamera = true;
        this.objective.text.fixedToCamera = true;
        this.updateObjective();

        // At the left of the sound button
        this.clock = this.game.add.text(WIDTH - 135, 36, '', textStyle);
        this.clock.anchor.set(1, 0.5);
        this.clock.fixedToCamera = true;
        this.startTime = this.game.time.events.ms;

        if (!this.introShown) {
            this.introShown = true;
            this.soundButton = new SoundButton(this.game);

            // The title screen does not wait for the music
            this.game.load.audio('music', 'assets/audio/levels/level1.mp3');
            this.game.load.onLoadComplete.addOnce(() => this.level.playMusic());
            this.game.load.start();

            const lines = ['Kill the cats and get out'];
            const bestTimes = LEVELS.map((level, i) => this.getBestTime(i)).filter(Boolean);

            if (bestTimes.length > 0) {
                lines.push(`Best: ${bestTimes.map(best => `${best} s`).join(' and ')}`);
            }

            this.showTitleScreen('Teravia', lines, 'start', _.noop, [
                [['left', 'right'], 'run'],
                [['up'], 'jump, twice to go higher'],
                [['Space'], 'hit'],
                [['F'], 'full screen']
            ]);
        }
    }

    update(): void {
        let cursors = this.cursors,
            player = this.player;

        this.clock.text = `${this.getSeconds()} s`;

        this.game.physics.arcade.collide(this.player, this.level.ground);
        this.game.physics.arcade.collide(this.enemies, this.level.ground);
        this.game.physics.arcade.collide([this.player, this.enemies], this.level.crates);

        if (this.player.alive) {
            this.enemies.forEach(enemy => enemy.alive && this.separate(enemy), this);

            // Hits as soon as something is within reach. Before the moves, which end the attack of a knight that lands
            if (this.airStrike && player.isAttackingInAir()) {
                this.airStrike = !this.strike(LONG_REACH);
            }

            let move = false;

            if (cursors.left.isDown) {
                player.moveLeft();
                move = true;
            }

            if (cursors.right.isDown) {
                player.moveRight();
                move = true;
            }

            if (cursors.up.isDown) {
                player.jump();
                move = true;
            } else {
                player.releaseJumpKey();
            }

            if (!move) {
                player.idle();
            }

            if (player.body.x >= this.game.world.width) {
                this.win();
            }
        }
    }

    preRender(): void {
        // Phaser moves the game by 1/60 s at most per frame: catches up when the browser draws fewer frames,
        // _deltaTime is an unknown property
        const game = <any> this.game;
        const step = this.game.time.physicsElapsedMS;

        while (game._deltaTime > 1.25 * step) {
            game._deltaTime -= step;
            game.updateLogic(game.time.desiredFpsMult);
        }
    }

    shutdown(): void {
        this.game.sound.removeAll();
    }

    /** In seconds, undefined for a level never finished. */
    private getBestTime(levelIndex: number): number {
        return Number(load(BEST_TIME_KEY + (levelIndex + 1))) || undefined;
    }

    private getCatsLeft(): number {
        return this.enemies.filter(enemy => enemy.alive).total;
    }

    private getSeconds(): number {
        return Math.floor((this.game.time.events.ms - this.startTime) / 1000);
    }

    /** Once the first one is finished. */
    private isSecondLevelOpen(): boolean {
        return Boolean(this.getBestTime(0));
    }

    private lose(): void {
        this.showTitleScreen('You died', [], 'try again', () => this.game.state.restart());
    }

    /** Keeps the knight and a cat side by side. What a wall refuses to one goes to the other. */
    private separate(enemy: Enemy): void {
        const cat = enemy.body;
        const knight = this.player.body;
        const { x } = knight;

        this.game.physics.arcade.collide(this.player, enemy);

        if (knight.x !== x) {
            knight.x += this.level.stop(enemy);
            cat.x += this.level.stop(this.player);
        }
    }

    private setMaxDimensions() {
        const gameRatio = this.game.scale.sourceAspectRatio;
        const screenRatio = window.innerWidth / window.innerHeight;
        const scaleToWidth = screenRatio < gameRatio;
        const maxWidth = Math.min(scaleToWidth ? window.innerWidth : window.innerHeight * gameRatio, WIDTH);
        const maxHeight = Math.min(scaleToWidth ? window.innerWidth / gameRatio : window.innerHeight, HEIGHT);
        this.game.scale.setMinMax(0, 0, maxWidth, maxHeight);
    }

    private showTitleScreen(
        title: string,
        lines: string[],
        action: string,
        onClose: () => void,
        controls: [string[], string][] = []
    ): void {
        const titleScreen = new TitleScreen(this.game, {
            action,
            cats: this.enemies.total,
            catsLeft: this.getCatsLeft(),
            controls: this.isSecondLevelOpen() ? [...controls, [['L'], `level ${2 - this.levelIndex}`]] : controls,
            knight: this.player.alive ? 'idle' : 'dead',
            lines,
            title
        });
        // Above the title screen
        this.game.stage.addChild(this.soundButton);
        this.game.paused = true;

        this.closeTitleScreen = () => {
            this.closeTitleScreen = _.noop;
            titleScreen.destroy();
            this.game.paused = false;
            // Browsers keep the sound off until a key or a click, resumeWebAudio is an unknown property
            (<any> this.game.sound).resumeWebAudio();
            onClose();
        };
    }

    /** Hurts the cats and breaks the crates within reach. Returns whether there were any. */
    private strike(catReach?: number): boolean {
        const cats = this.enemies.filter(cat => cat.alive && this.player.canHurt(cat, catReach)).list;
        const crates = this.level.crates.filter(crate => crate.alive && this.player.canHurt(crate, LONG_REACH)).list;

        cats.forEach(cat => cat.hurt(this.level));
        crates.forEach(crate => this.level.breakCrate(crate));
        this.updateObjective();

        return cats.length + crates.length > 0;
    }

    private updateObjective(): void {
        const catsLeft = this.getCatsLeft();

        this.objective.icon.visible = catsLeft > 0;
        this.objective.text.text = catsLeft > 0 ? `${catsLeft}` : 'Get out';

        this.game.physics.arcade.checkCollision.right = catsLeft > 0;
    }

    private win(): void {
        const seconds = this.getSeconds();
        const best = this.getBestTime(this.levelIndex);
        const isRecord = !(best <= seconds);

        if (isRecord) {
            save(BEST_TIME_KEY + (this.levelIndex + 1), `${seconds}`);
        }

        const lines = [`in ${seconds} seconds`, isRecord ? 'New record' : `Best: ${best} s`];
        const action = this.levelIndex === 0 ? 'play level 2' : 'play again';
        this.levelIndex = 1;
        this.showTitleScreen('You got out', lines, action, () => this.game.state.restart());
    }
}

const start = () => new Teravia();

window.onload = () => loadFont().then(start, start);
