import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';
import { Enemy } from './enemy';

const RUN_FRAMES = [0, 1, 2, 3, 4, 5, 6, 7];
/** Crouches for half a second, then pounces. */
const POUNCE_FRAMES = [0, 1, 1, 2, 2, 2, 3, 4, 5, 6, 7];
const STRIKE_FRAME = 3;
const DAMAGE = 20;
/** Between its middle and the one of the knight, to crouch then to strike. */
const NEAR = 80;
const REACH = 100;
/** Between their feet. */
const REACH_UP = 90;
const FRAME = { height: 124, width: 200 };
const BODY = { height: 100, width: 56 };

/** A panther, a tiger or a snow tiger, slow and heavy: to hit between its pounces, or from behind. */
class BigCat extends Enemy {
    protected chaseSpeed = 1;
    protected wound = 17;

    private pounce: Phaser.Sound;
    private hasStruck: boolean;

    static loadAssets(game: Phaser.Game): void {
        ['die', 'growl', 'pounce'].forEach(name =>
            game.load.audio(`big-cat-${name}`, `assets/audio/big-cat/${name}.m4a`));
    }

    /** From the folder of a setting, each one has its own. */
    static loadPictures(game: Phaser.Game, folder: string): void {
        ['attack', 'dead', 'run', 'walk'].forEach(name =>
            game.load.spritesheet(`big-cat-${name}`, `${folder}/big-cat/${name}.png`, FRAME.width, FRAME.height));
    }

    constructor(game: Phaser.Game, xMin: number, y: number, sens: number, catVelocity: number) {

        super(game, xMin, y, sens, 0.6 * catVelocity, 'big-cat');

        this.animations.add('attack', POUNCE_FRAMES, 12).onComplete.add(() => this.setAnimation('run'));
        this.animations.add('run', RUN_FRAMES, 10, true);
        this.animations.play('walk');

        this.body.setSize(BODY.width, BODY.height, (FRAME.width - BODY.width) / 2, FRAME.height - BODY.height - 3);

        this.pounce = game.add.audio('big-cat-pounce');
        this.sounds.die = game.add.audio('big-cat-die');
        this.sounds.playerDetected = game.add.audio('big-cat-growl');
    }

    protected attack(): void {
        if (this.canReachPlayer(NEAR)) {
            this.hasStruck = false;
            this.setAnimation('attack');
            this.pounce.play();
        }
    }

    /** Too heavy to be pushed back. */
    protected flinch(): void {
        if (!this.isAttacking()) {
            this.faceHit();
        }
    }

    /** Neither walks nor turns around until the end of its pounce. */
    protected move(): void {
        if (!this.isAttacking()) {
            super.move();
            return;
        }

        this.body.velocity.x = 0;

        if (!this.hasStruck && this.animations.frame >= STRIKE_FRAME) {
            this.hasStruck = true;

            if (this.canReachPlayer(REACH)) {
                Enemy.player.hurt(DAMAGE);
            }
        }
    }

    private canReachPlayer(reach: number): boolean {
        const { player } = Enemy;

        return this.isPlayerVisible() &&
            Math.abs(player.x - this.x) < reach &&
            Math.abs(player.body.bottom - this.body.bottom) < REACH_UP;
    }

    private isAttacking(): boolean {
        return this.currentMove === 'attack';
    }
}

export { BigCat };
