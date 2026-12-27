import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { Player } from './player';

const FPS = 60;
const SLOWDOWN = 3;
/** Of the shade, transparent in its middle and larger than the screen in the end. */
const SIZE = 512;
const SCALE = { from: 26, to: 6.5 };

/** Throws the knight back in slow motion, while the dark closes on it. */
function startDeathScene(game: Phaser.Game, knight: Player, enemies: Phaser.Group): void {
    setSlowdown(game, SLOWDOWN);
    enemies.forEach(({ animations }) => animations.currentAnim.speed /= SLOWDOWN, null);

    knight.body.acceleration.x = 0;
    knight.body.drag.x = 500;
    knight.body.velocity.set(-450 * knight.scale.x, -650);

    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        game.camera.flash(0xa30d1a, 450, true, 0.6);
        game.camera.shake(0.008, 400);
    }

    const shade = game.make.sprite(0, 55, getShade(game));
    shade.anchor.set(0.5);
    shade.alpha = 0;
    shade.scale.set(SCALE.from);
    knight.addChild(shade);
    // The shade also covers what is written at the top of the screen
    game.world.bringToTop(knight);

    game.add.tween(shade).to({ alpha: 1 }, 900, Phaser.Easing.Quadratic.Out, true, 200);
    game.add.tween(shade.scale).to({ x: SCALE.to, y: SCALE.to }, 1500, Phaser.Easing.Cubic.Out, true, 200);
}

function endDeathScene(game: Phaser.Game): void {
    setSlowdown(game, 1);
}

function getShade(game: Phaser.Game): Phaser.BitmapData {
    if (game.cache.checkBitmapDataKey('shade')) {
        return game.cache.getBitmapData('shade');
    }
    const shade = game.make.bitmapData(SIZE, SIZE, 'shade', true);
    const middle = SIZE / 2;
    const gradient = shade.ctx.createRadialGradient(middle, middle, 0, middle, middle, middle);
    gradient.addColorStop(0.03, 'rgba(20, 3, 8, 0)');
    gradient.addColorStop(0.13, 'rgba(20, 3, 8, 0.97)');
    shade.ctx.fillStyle = gradient;
    shade.ctx.fillRect(0, 0, SIZE, SIZE);
    shade.dirty = true;
    return shade;
}

/** With as many steps per second as before, each one shorter. */
function setSlowdown({ time }: Phaser.Game, slowdown: number): void {
    time.slowMotion = slowdown;
    time.desiredFps = FPS * slowdown;
}

export { endDeathScene, startDeathScene };
