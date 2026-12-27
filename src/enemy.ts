import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';
import { HealthBar } from './healthbar';
import { Level } from './level';
import { Player } from './player';

const DEFAULT_ANIMATION_FRAMERATE = 10;
const INVINCIBLE_DURATION = 2000;
const WALK = 400;

abstract class Enemy extends Phaser.Sprite {

    protected static player: Player;

    sounds: {
        die: Phaser.Sound,
        playerDetected: Phaser.Sound
    };
    /** Start of the names of its textures. */
    readonly texturePrefix: string;

    /** After the knight, the speed being a number of times the one of its walk. */
    protected chaseAnimation = 'run';
    protected chaseSpeed = 2;
    protected currentMove: string;
    /** What a hit takes from a life of 100. */
    protected wound = 100 / 3;

    private blood: Phaser.Sprite;
    private healthBar: HealthBar;
    private life: number;
    private playerDetected: boolean;
    private velocity: number;
    private visibleTimeout: Phaser.TimerEvent;
    private xMin: number;
    private xMax: number;

    constructor(game: Phaser.Game, xMin: number, y: number, sens: number, velocity: number, texturePrefix: string) {
        super(game, sens > 0 ? xMin : xMin + WALK, y, texturePrefix + '-walk');
        game.add.existing(this);

        this.xMin = xMin;
        this.xMax = xMin + WALK;
        this.velocity = velocity;

        this.playerDetected = false;
        this.texturePrefix = texturePrefix;

        this.scale.x = sens;
        this.anchor.x = 0.5;

        game.physics.arcade.enable(this);

        this.body.velocity.x = sens * velocity;
        this.body.velocity.y = 0;
        this.body.bounce.y = 0.3;
        this.body.friction = 1;
        this.body.collideWorldBounds = true;

        this.sounds = {
            die: null,
            playerDetected: null
        };

        let deadAnim = this.animations.add('dead', null, DEFAULT_ANIMATION_FRAMERATE);
        deadAnim.onComplete.add(() => this.body = null, this);

        this.animations.add('run', null, DEFAULT_ANIMATION_FRAMERATE, true);
        this.animations.add('walk', null, DEFAULT_ANIMATION_FRAMERATE, true);

        this.life = 100;

        this.blood = game.add.sprite(0, 0, 'blood');
        this.blood.anchor.x = 0.5;
        this.blood.visible = false;

        let bloodAnim = this.blood.animations.add('blood', null, 10);
        bloodAnim.onComplete.add(() => this.blood.visible = false, this);

        this.setAnimation('walk');
    }

    static loadAssets(game: Phaser.Game): void {
        game.load.atlasJSONHash('blood', 'assets/sprites/cat/blood.png', 'assets/sprites/cat/blood.json');
    }

    static setPlayer(player: Player) {
        Enemy.player = player;
    }

    hurt(level: Level): void {
        this.life = Math.max(0, this.life - this.wound);

        if (!this.healthBar) {
            this.healthBar = new HealthBar(this.game);
        }

        this.healthBar.setPercent(this.life);
        this.updateHealthBarPosition();

        if (this.life === 0) {
            this.kill();
        } else {
            this.flinch(level);
        }

        this.showBlood();
    }

    kill(): Phaser.Sprite {
        this.alive = false;
        this.game.time.events.remove(this.visibleTimeout);
        this.setAnimation('dead');
        this.sounds.die.play();
        this.body.velocity.x = 0;
        this.healthBar.destroy();
        this.updateBloodPosition(true);
        return this;
    }

    update(): void {

        // Useful when dead animation is playing
        if (!this.alive) {
            return;
        }

        this.move();

        if (this.healthBar) {
            this.updateHealthBarPosition();
        }

        if (this.blood.visible) {
            this.updateBloodPosition();
        }
    }

    /** Called again and again while the knight is near. */
    protected abstract attack(): void;

    /** Under a hit that does not kill it. */
    protected flinch(level: Level): void {
        this.faceHit();
        this.pushBack(level);
    }

    /** Turns to a knight that hits from behind. */
    protected faceHit(): void {
        if (!this.isPlayerVisible()) {
            this.body.velocity.x *= -1;
            this.scale.x *= -1;
        }
    }

    /** Walks back and forth, or chases the knight. */
    protected move(): void {
        if (!this.playerDetected) {
            // The knight in front of it is not a wall
            if (!this.isPlayerVisible()) {
                this.walk();
            }
        } else if (Math.abs(this.x - Enemy.player.x) > 100) {
            let sens = Enemy.player.x < this.x ? -1 : 1;
            this.scale.x = sens;
            this.body.velocity.x = sens * this.velocity * this.chaseSpeed;
        } else {
            this.body.velocity.x = Math.round(this.scale.x * this.velocity);
            this.attack();
        }

        if (this.isPlayerVisible()) {

            if (!this.playerDetected) {
                this.body.velocity.x = this.scale.x * this.velocity * this.chaseSpeed;
                this.setAnimation(this.chaseAnimation);
                this.sounds.playerDetected.play();
                this.playerDetected = true;
            }

            if (this.visibleTimeout) {
                this.game.time.events.remove(this.visibleTimeout);
                this.visibleTimeout = null;
            }

        } else if (this.playerDetected) {
            if (!this.visibleTimeout) {
                this.visibleTimeout = this.game.time.events.add(INVINCIBLE_DURATION, () => {
                    this.body.velocity.x = this.scale.x * this.velocity;
                    this.setAnimation('walk');
                    this.playerDetected = false;
                    this.visibleTimeout = null;
                }, this);
            }
        }
    }

    protected isPlayerVisible(): boolean {
        return Enemy.player.alive &&
            ((Enemy.player.x < this.x && this.scale.x < 0) || (Enemy.player.x > this.x && this.scale.x > 0)) &&
            Math.abs(Enemy.player.y - this.y) <= 200 &&
            Math.abs(this.x - Enemy.player.x) < 500;
    }

    private pushBack(level: Level): void {
        const { anchor, body, scale } = this;
        const step = body.deltaX();
        // Where the sprite puts its body, which only follows at the next step
        const left = this.x - anchor.x * this.width + scale.x * body.offset.x - (scale.x < 0 ? body.width : 0);
        const x = left + step;

        body.x = x - scale.x * 30;
        level.stop(this);

        this.x += body.x - x;
        body.prev.x = body.x - step;
    }

    protected setAnimation(name: string): void {
        if (this.currentMove !== name) {
            this.loadTexture(this.texturePrefix + '-' + name, 0);
            this.animations.play(name);
            this.currentMove = name;
        }
    }

    private showBlood(): void {
        this.blood.visible = true;
        this.updateBloodPosition();
        this.blood.animations.stop();
        this.blood.animations.play('blood');
    }

    private updateBloodPosition(dying = false): void {
        let offset = dying ? 20 : 0;
        this.blood.x = this.body.x + (this.scale.x < 0 ? 25 + offset : 30 - offset);
        this.blood.y = this.body.y + 10;
        this.blood.scale.x = -this.scale.x;
    }

    /** Back and forth, from the wall or the crate that stops it if there is one. */
    private walk(): void {
        const { blocked, position, touching, velocity } = this.body;

        if (this.scale.x < 0 && (blocked.left || touching.left)) {
            this.xMin = position.x;
            this.xMax = this.xMin + WALK;
            this.scale.x = 1;
        } else if (this.scale.x > 0 && (blocked.right || touching.right)) {
            this.xMax = position.x;
            this.xMin = this.xMax - WALK;
            this.scale.x = -1;
        } else if (position.x < this.xMin) {
            this.scale.x = 1;
        } else if (position.x > this.xMax) {
            this.scale.x = -1;
        }

        velocity.x = this.scale.x * this.velocity;
    }

    private updateHealthBarPosition(): void {
        this.healthBar.setPosition(this.x, this.y - 20);
    }
}

export { Enemy };