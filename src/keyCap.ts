import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { FONT, INK } from './text';

/** Height, and width of an arrow. */
const KEY_SIZE = 44;

const SHAPES = {
    // A sword
    hit: [
        11.5, -11.5, 10.5, -6.9, -1.5, 5.2, 2, 8.6, -0.1, 10.8, -4, 6.9, -7.6, 10.4, -6.5, 11.5, -9, 13.9, -13.9, 9,
        -11.5, 6.5, -10.4, 7.6, -6.9, 4, -10.8, 0.1, -8.6, -2, -5.2, 1.5, 6.9, -10.5
    ],
    home: [0, -11, 12, 0, 8, 0, 8, 10, -8, 10, -8, 0, -12, 0],
    left: [-9, 0, 7, -10, 7, 10],
    right: [9, 0, -7, -10, -7, 10],
    up: [0, -9, -10, 7, 10, 7]
};

/** Draws a key, a name of SHAPES or a text, centered on y = 0. Returns its width. */
function addKeyCap(
    group: Phaser.Group, x: number, key: string, onClick?: () => void, hitArea: Phaser.Rectangle = null
): number {
    const graphics = group.game.add.graphics(x, 0, group);
    const shape = SHAPES[key];
    const text = shape ? null : group.game.add.text(0, 0, key, { fill: INK, font: `24px ${FONT}` }, group);
    const width = Math.max(KEY_SIZE, text ? Math.ceil(text.width) + 28 : 0);

    graphics.beginFill(0x9c8a63);
    graphics.drawRoundedRect(0, -KEY_SIZE / 2, width, KEY_SIZE + 5, 8);
    graphics.beginFill(0xf3e6c8);
    graphics.drawRoundedRect(0, -KEY_SIZE / 2, width, KEY_SIZE, 8);

    if (shape) {
        graphics.beginFill(0x1a1d1e);
        graphics.drawPolygon(shape.map((value, i) => i % 2 ? value : value + width / 2));
    } else {
        text.anchor.set(0.5);
        text.x = x + width / 2;
    }

    if (onClick) {
        graphics.hitArea = hitArea;
        makeClickable(graphics, onClick);
    }

    return width;
}

/** Also over the title screen, which pauses the game. */
function makeClickable(graphics: Phaser.Graphics, onClick: () => void): void {
    graphics.inputEnabled = true;
    graphics.input.useHandCursor = true;
    // Unknown property
    (<any> graphics).noPause = true;
    graphics.events.onInputDown.add(onClick);
}

export { addKeyCap, KEY_SIZE, makeClickable, SHAPES };
