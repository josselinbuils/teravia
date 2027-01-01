import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { BigCat } from './bigCat';
import { Cat } from './cat';
import { endDeathScene, startDeathScene } from './deathScene';
import { Control } from './keyCap';
import { Knight } from './knight';
import { Level } from './level';
import { getLevel } from './levels';
import { PauseDialog } from './pauseDialog';
import { Player } from './player';
import { Enemy } from './enemy';
import { getGameSize, isUpright } from './screen';
import { getSetting } from './settings';
import { SoundButton } from './soundButton';
import { load, save } from './storage';
import { FONT, INK, loadFont, PAPER } from './text';
import { getZoom, TitleScreen, TitleScreenOptions } from './titleScreen';
import { TouchControls } from './touchControls';

// More pixels than the longest fall crosses in a frame, or it would go through the ground
const TILE_BIAS = 48;
// Heights on the screen between which the head of the knight moves without the camera
const CAMERA_TOP = 230;
const CAMERA_BOTTOM = 346;
// Of the width of an upright screen, for the knight to see the cats that see it
const CAMERA_LEFT = 0.35;
// For a crate, or for the cat under the feet of the knight
const LONG_REACH = 110;
// In milliseconds, for the fingers and the keys that were still playing when the title screen came
const TAP_DELAY = 500;

const MOVES: Control[] = [
    { action: 'run', keys: ['left', 'right'] },
    { action: 'jump, twice to go higher', keys: ['up'] }
];
const CONTROLS: Control[] = [
    ...MOVES,
    { action: 'hit', keys: ['Space'] },
    { action: 'pause', keys: ['Esc'] },
    { action: 'full screen', keys: ['F'] }
];
const TOUCH_CONTROLS: Control[] = [...MOVES, { action: 'hit', keys: ['hit'] }];

/** Each kind of enemy with its picture at the top of the screen, at the right of a number. */
const COUNTERS = [
    { kind: 'cat', left: 22, scale: 0.45, top: 4 },
    { kind: 'big-cat', left: 9, scale: 0.37, top: 1 }
];
const COUNTER_WIDTH = 95;

/** Apart from the times of a former level 2, which some browsers still keep. */
function getBestTimeKey(level: number): string {
    return `teravia-best-time-${level === 1 ? level : `generated-${level}`}`;
}

/** Any key, without the ones of the browser nor the ones that do something else on the title screens. */
function isStartKey({ altKey, ctrlKey, key, metaKey, repeat }: KeyboardEvent): boolean {
    return /^([^fhm]|Enter|ArrowUp|ArrowDown)$/i.test(key) && !altKey && !ctrlKey && !metaKey && !repeat;
}

class Teravia {
    /** An attack in the air that has not touched anything yet. */
    private airStrike = false;
    private clock: Phaser.Text;
    private cursors: Phaser.CursorKeys;
    private enemies: Phaser.Group;
    private game: Phaser.Game;
    private introShown = false;
    /** Or the start builds it. */
    private isLevelReady: boolean;
    private isPaused = false;
    private level: Level;
    /** The one that a key starts. */
    private levelNumber = this.getLastLevel();
    private loadingBar: Phaser.Graphics;
    /** One for each of COUNTERS. */
    private objectives: { icon: Phaser.Sprite, text: Phaser.Text }[];
    private player: Player;
    private soundButton: SoundButton;
    private startTime: number;
    /** Or the dialog of the pause. */
    private titleScreen: Phaser.Group;
    private titleScreenOptions: Partial<TitleScreenOptions>;
    /** When it came. */
    private titleScreenTime: number;
    private touchControls: TouchControls;

    constructor() {
        const { height, width } = getGameSize();
        this.game = new Phaser.Game(width, height, Phaser.AUTO, 'content', this);
    }

    init(): void {
        this.game.stage.backgroundColor = INK;

        this.game.scale.scaleMode = Phaser.ScaleManager.SHOW_ALL;
        this.game.scale.fullScreenScaleMode = Phaser.ScaleManager.SHOW_ALL;
        // With the buttons of the touch screens
        this.game.scale.fullScreenTarget = <any> document.documentElement;
        this.game.scale.pageAlignHorizontally = true;
        this.game.scale.pageAlignVertically = true;
        // The title screen pauses the game, which then fits the window at this pace only
        this.game.scale.trackParentInterval = 100;

        // Also changes when the phone tells its notch. ResizeObserver is an unknown class
        new (<any> window).ResizeObserver(() => this.resize()).observe(document.getElementById('content'));
    }

    preload(): void {
        this.loadingBar = this.game.add.graphics(this.game.width / 2 - 150, this.game.height / 2);
        this.loadingBar.beginFill(0xf3e6c8);
        this.loadingBar.drawRect(0, 0, 300, 6);

        Level.loadSetting(this.game, getSetting(this.levelNumber));

        // Already loaded when the level restarts
        if (this.game.cache.checkImageKey('cat-walk')) {
            return;
        }

        Enemy.loadAssets(this.game);
        Cat.loadAssets(this.game);
        BigCat.loadAssets(this.game);
        Level.loadAssets(this.game);
        Knight.loadAssets(this.game);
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

        const { bigCats, cats, catVelocity, map, start } = getLevel(this.levelNumber);
        const { isDay, outline } = Level.setting;

        this.level = new Level(this.game, map);
        this.isLevelReady = true;

        this.enemies = this.game.add.group();
        cats.forEach(([xMin, y, sens]) => this.enemies.add(<Enemy> new Cat(this.game, xMin, y, sens, catVelocity)));
        bigCats.forEach(([xMin, y, sens]) =>
            this.enemies.add(<Enemy> new BigCat(this.game, xMin, y, sens, catVelocity)));

        // Must be added after enemies
        this.player = new Knight(this.game, 30, start);
        Enemy.setPlayer(this.player);
        this.player.onDying.addOnce(this.die, this);
        this.player.events.onKilled.addOnce(this.lose, this);

        this.game.camera.follow(this.player);

        this.game.physics.arcade.gravity.y = 3000;

        this.game.input.mspointer.capture = false;

        let fKey = this.game.input.keyboard.addKey(Phaser.Keyboard.F);
        fKey.onDown.add(() => {
            if (this.game.scale.isFullScreen) {
                this.game.scale.stopFullScreen();
            } else {
                // Phaser would wait for a click after a touch
                this.game.scale.startFullScreen(undefined, false);
            }
        }, this);

        let escapeKey = this.game.input.keyboard.addKey(Phaser.Keyboard.ESC);
        escapeKey.onDown.add(({ event }) => {
            // The end of the pause forgets that the key is already down
            if (event.repeat) {
                return;
            }
            if (this.isPaused) {
                this.start();
            } else {
                this.pause();
            }
        }, this);

        let hKey = this.game.input.keyboard.addKey(Phaser.Keyboard.H);
        hKey.onDown.add(() => this.chooseLevel(0), this);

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

        // Once per press: a new level forgets that the key is already down
        this.cursors.left.onDown.add(({ event }) => !event.repeat && this.chooseLevel(-1));
        this.cursors.right.onDown.add(({ event }) => !event.repeat && this.chooseLevel(1));

        this.game.input.keyboard.addCallbacks(this, (event: KeyboardEvent) => {
            if (isStartKey(event)) {
                // Some browsers open a search with a letter or a sign
                event.preventDefault();
                this.tap();
            }
        });
        this.game.input.onDown.add((pointer: Phaser.Pointer) => {
            // The buttons are the only targets
            if (!pointer.targetObject) {
                if (pointer.isMouse) {
                    this.start();
                } else {
                    this.tap();
                }
            }
        }, this);

        const textStyle = {
            fill: isDay ? INK : PAPER,
            font: `30px ${FONT}`,
            stroke: isDay ? PAPER : INK,
            strokeThickness: outline
        };

        this.objectives = COUNTERS.map(({ kind, scale, top }) => {
            const icon = this.game.add.sprite(0, top, `${kind}-walk`);
            const text = this.game.add.text(0, 8, '', textStyle);
            icon.scale.set(scale);
            icon.fixedToCamera = true;
            text.fixedToCamera = true;
            return { icon, text };
        });
        this.updateObjective();

        // At the left of the sound button
        this.clock = this.game.add.text(0, 36, '', textStyle);
        this.clock.anchor.set(1, 0.5);
        this.clock.fixedToCamera = true;
        this.startTime = this.game.time.events.ms;

        // The title screen does not wait for the music, and a level that starts meanwhile cancels its loading
        if (!this.game.cache.checkSoundKey('music')) {
            this.game.load.audio('music', 'assets/audio/levels/level1.mp3');
            this.game.load.onLoadComplete.removeAll();
            this.game.load.onLoadComplete.addOnce(() => this.level.playMusic());
            this.game.load.start();
        }

        if (!this.soundButton) {
            this.soundButton = new SoundButton(this.game);
        }
        this.soundButton.setDark(isDay);

        if (!this.touchControls) {
            this.touchControls = new TouchControls(this.game, {
                onChange: () => this.adapt(),
                onTap: () => this.tap()
            });

            // Browsers keep Escape for themselves in full screen
            this.game.scale.onFullScreenChange.add(({ isFullScreen }) => !isFullScreen && this.pause());
        }
        this.adapt();

        if (!this.introShown) {
            this.introShown = true;
            this.showIntro();
        }
    }

    update(): void {
        let cursors = this.cursors,
            player = this.player;

        // The knight dies just before this step, whose title screen is already there
        if (!this.titleScreen) {
            this.touchControls.update();
        }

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
        const step = this.game.time.slowMotion * this.game.time.physicsElapsedMS;

        while (game._deltaTime > 1.25 * step) {
            game._deltaTime -= step;
            game.updateLogic(game.time.desiredFpsMult);
        }
    }

    shutdown(): void {
        this.game.sound.removeAll();
    }

    /** To the shape of the screen, and to the fingers or the mouse. */
    private adapt(): void {
        // The end of the loading does it
        if (!this.isLevelReady && !this.titleScreen) {
            return;
        }

        // The buttons for the fingers have a larger one
        this.soundButton.visible = !this.touchControls.isActive;
        this.placeForScreen();
        // Phaser does not do it during a pause, whose dialog leaves the game visible
        this.game.stage.postUpdate();

        if (this.titleScreen) {
            this.showTitleScreen(this.titleScreenOptions);
        }
    }

    /** From any title screen, to the first one of another level, or of the same one with 0. */
    private chooseLevel(step: -1 | 0 | 1): void {
        // The keys that move the knight must not lose a level during a pause
        if (this.titleScreen && !(this.isPaused && step) && this.isOpen(this.levelNumber + step)) {
            this.introShown = false;
            this.isLevelReady = false;
            this.levelNumber += step;
            this.start();
        }
    }

    private die(): void {
        this.level.stopMusic();
        startDeathScene(this.game, this.player, this.enemies);
    }

    /** In seconds, undefined for a level never finished. */
    private getBestTime(level: number): number {
        return Number(load(getBestTimeKey(level))) || undefined;
    }

    private getSeconds(): number {
        return Math.floor((this.game.time.events.ms - this.startTime) / 1000);
    }

    /** The first one that was never finished. */
    private getLastLevel(): number {
        let level = 1;

        while (this.getBestTime(level)) {
            level++;
        }

        return level;
    }

    private isOpen(level: number): boolean {
        return level === 1 || Boolean(this.getBestTime(level - 1));
    }

    private lose(): void {
        endDeathScene(this.game);
        this.isLevelReady = false;
        this.showTitleScreen({ action: 'try again', lines: [], title: 'You died' });
    }

    /** Until a click or a key. */
    private pause(): void {
        if (!this.titleScreen && this.player.alive) {
            this.isPaused = true;
            this.showTitleScreen();
        }
    }

    /** Puts what depends on the shape of the screen. */
    private placeForScreen(): void {
        const { camera, height, stage, width } = this.game;
        const left = width * (isUpright(this.game) ? CAMERA_LEFT : 0.5);
        // High on an upright phone, to see the bottom of the pits above the buttons
        const bottom = Math.max(CAMERA_BOTTOM, Math.round(0.34 * height));
        const top = Math.max(CAMERA_TOP, bottom - 200);

        camera.deadzone = new Phaser.Rectangle(left, top, 0, bottom - top);
        // The buttons for the fingers are lower on an upright phone
        this.clock.cameraOffset.x = width - (height > width && !this.soundButton.visible ? 20 : 135);
        this.level.place();
        this.soundButton.place();

        // Bodies are placed from the camera, which would jump at the first step
        camera.update();
        stage.updateTransform();
    }

    /** When the phone turns, or when its notch or the bars of its browser come and go. */
    private resize(): void {
        const { height, width } = getGameSize();

        if (height === this.game.height && width === this.game.width) {
            return;
        }

        this.game.scale.setGameSize(width, height);
        this.adapt();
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

    /** The title screen of a level that has not started yet. */
    private showIntro(): void {
        const best = this.getBestTime(this.levelNumber);

        this.showTitleScreen({
            action: 'start',
            lines: ['Kill the cats and get out', ...(best ? [`Best: ${best} s`] : [])],
            title: 'Teravia'
        });
    }

    /** During a pause, a dialog without options takes its place. */
    private showTitleScreen(options?: Partial<TitleScreenOptions>): void {
        if (this.titleScreen) {
            this.titleScreen.destroy();
        }

        const isTouch = this.touchControls.isActive;
        const home = { action: 'home', keys: [isTouch ? 'home' : 'H'], onClick: () => this.chooseLevel(0) };

        this.titleScreen = this.isPaused ? new PauseDialog(this.game, [
            { action: 'continue', keys: [isTouch ? 'right' : 'Esc'], onClick: () => this.start() },
            home
        ], getZoom(this.game, isTouch)) : new TitleScreen(this.game, <TitleScreenOptions> {
            // Before a level, then the way back there
            controls: this.isLevelReady ? (isTouch ? TOUCH_CONTROLS : CONTROLS) : [home],
            enemies: this.enemies.children,
            isDay: Level.setting.isDay,
            isTouch,
            knight: this.player.alive ? 'idle' : 'dead',
            level: this.levelNumber,
            onNext: this.isOpen(this.levelNumber + 1) && (() => this.chooseLevel(1)),
            onPrevious: this.isOpen(this.levelNumber - 1) && (() => this.chooseLevel(-1)),
            ...options
        });
        this.titleScreenOptions = options;
        this.titleScreenTime = Date.now();
        // Above the title screen
        this.game.stage.addChild(this.soundButton);
        this.game.paused = true;
        this.touchControls.setPlaying(false);
    }

    /** Closes the title screen. */
    private start(): void {
        if (!this.titleScreen) {
            return;
        }

        this.titleScreen.destroy();
        this.titleScreen = null;
        this.isPaused = false;
        this.game.paused = false;
        // Browsers keep the sound off until a key or a click, resumeWebAudio is an unknown property
        (<any> this.game.sound).resumeWebAudio();

        if (!this.isLevelReady) {
            this.game.state.restart();
        }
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

    /** Starts with a finger or a key. */
    private tap(): void {
        if (Date.now() - this.titleScreenTime > TAP_DELAY) {
            this.start();
        }
    }

    private updateObjective(): void {
        const kindsLeft = this.enemies.filter(enemy => enemy.alive).list.map(enemy => enemy.texturePrefix);
        let x = 190;

        COUNTERS.forEach(({ kind, left }, i) => {
            const { icon, text } = this.objectives[i];
            const count = kindsLeft.filter(other => other === kind).length;

            icon.cameraOffset.x = x + left;
            icon.visible = count > 0;
            text.cameraOffset.x = x;
            text.text = count > 0 ? `${count}` : '';
            x += count > 0 ? COUNTER_WIDTH : 0;
        });

        if (kindsLeft.length === 0) {
            this.objectives[0].text.text = 'Get out';
        }

        this.game.physics.arcade.checkCollision.right = kindsLeft.length > 0;
    }

    private win(): void {
        const seconds = this.getSeconds();
        const best = this.getBestTime(this.levelNumber);
        const isRecord = !(best <= seconds);

        if (isRecord) {
            save(getBestTimeKey(this.levelNumber), `${seconds}`);
        }

        this.isLevelReady = false;
        this.levelNumber++;
        this.showTitleScreen({
            action: `play level ${this.levelNumber}`,
            lines: [`in ${seconds} seconds`, isRecord ? 'New record' : `Best: ${best} s`],
            title: 'You got out'
        });
    }
}

// The portfolio gives it the keys: a game that loads behind another window must not take them
(<any> window).PhaserGlobal = { stopFocus: true };

const start = () => new Teravia();

window.onload = () => loadFont().then(start, start);
