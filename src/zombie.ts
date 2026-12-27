import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';
import { Enemy } from './enemy';

/** Lifts its arms for half a second, then the blow. */
const BLOW_FRAMES = [0, 1, 1, 2, 2, 2, 3, 4, 5, 6, 7];
const BLOW_FRAME = 3;
const DAMAGE = 20;
/** Between the middle of the zombie and the one of the knight, to start a blow then to land it. */
const NEAR = 80;
const REACH = 100;
/** Between their feet. */
const REACH_UP = 90;
const FRAME = { height: 124, width: 200 };
const BODY = { height: 100, width: 56 };

/** Slow and heavy: to hit between its blows, or from behind. */
class Zombie extends Enemy {
    protected chaseAnimation = 'walk';
    protected chaseSpeed = 1;
    protected wound = 17;

    private blow: Phaser.Sound;
    private hasStruck: boolean;

    static loadAssets(game: Phaser.Game): void {
        ['attack', 'dead', 'walk'].forEach(name =>
            game.load.spritesheet(`zombie-${name}`, `assets/sprites/zombie/${name}.png`, FRAME.width, FRAME.height));
        ['blow', 'die', 'groan'].forEach(name =>
            game.load.audio(`zombie-${name}`, `assets/audio/zombie/${name}.m4a`));
    }

    constructor(game: Phaser.Game, xMin: number, y: number, sens: number, catVelocity: number) {

        super(game, xMin, y, sens, 0.6 * catVelocity, 'zombie');

        this.animations.add('attack', BLOW_FRAMES, 12).onComplete.add(() => this.setAnimation('walk'));
        this.animations.play('walk');

        this.body.setSize(BODY.width, BODY.height, (FRAME.width - BODY.width) / 2, FRAME.height - BODY.height - 3);

        this.blow = game.add.audio('zombie-blow');
        this.sounds.die = game.add.audio('zombie-die');
        this.sounds.playerDetected = game.add.audio('zombie-groan');
    }

    protected attack(): void {
        if (this.canReachPlayer(NEAR)) {
            this.hasStruck = false;
            this.setAnimation('attack');
            this.blow.play();
        }
    }

    /** Too heavy to be pushed back. */
    protected flinch(): void {
        if (!this.isAttacking()) {
            this.faceHit();
        }
    }

    /** Neither walks nor turns around until the end of its blow. */
    protected move(): void {
        if (!this.isAttacking()) {
            super.move();
            return;
        }

        this.body.velocity.x = 0;

        if (!this.hasStruck && this.animations.frame >= BLOW_FRAME) {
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

export { Zombie };
