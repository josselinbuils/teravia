import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';
import { Enemy } from './enemy';

/** Runs to the knight and scratches it. */
class Cat extends Enemy {

    static loadAssets(game: Phaser.Game): void {
        game.load.atlasJSONHash('cat-dead', 'assets/sprites/cat/dead.png', 'assets/sprites/cat/dead.json');
        game.load.atlasJSONHash('cat-run', 'assets/sprites/cat/run.png', 'assets/sprites/cat/run.json');
        game.load.atlasJSONHash('cat-walk', 'assets/sprites/cat/walk.png', 'assets/sprites/cat/walk.json');
        game.load.audio('cat-die', 'assets/audio/cat/die.wav');
        game.load.audio('cat-meow', 'assets/audio/cat/meow.m4a');
    }

    constructor(game: Phaser.Game, xMin: number, y: number, sens: number, velocity: number) {

        super(game, xMin, y, sens, velocity, 'cat');

        this.animations.getAnimation('run').speed = 25;
        this.animations.getAnimation('walk').speed = 15;

        this.body.setSize(Math.abs(this.width) - 52, this.height - 10, 23, 7);

        this.sounds.die = game.add.audio('cat-die');
        this.sounds.playerDetected = game.add.audio('cat-meow');
    }

    protected attack(): void {
        if (this.canHurtPlayer()) {
            Enemy.player.hurt();
        }
    }

    private canHurtPlayer(): boolean {
        let distance = this.game.physics.arcade.distanceBetween(this, Enemy.player);

        return distance < 80 && (
            (Enemy.player.x < this.x && this.scale.x < 0 && this.body.touching.left) ||
            (Enemy.player.x > this.x && this.scale.x > 0 && this.body.touching.right)
        );
    }
}

export { Cat };
