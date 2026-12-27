import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { addControls, Control } from './keyCap';
import { FONT, PAPER } from './text';

const HEIGHT = 280;
const PADDING = 60;

/** Over the game, which stays visible behind it. */
class PauseDialog extends Phaser.Group {

    constructor(game: Phaser.Game, controls: Control[], zoom: number) {
        // On the stage, so that the camera does not move it
        super(game, null, 'pauseDialog', true);

        const x = game.width / 2;
        const y = game.height / 2;
        const box = game.add.graphics(0, 0, this);

        const title = game.add.text(x, y - 50, 'Pause', { fill: PAPER, font: `84px ${FONT}` }, this);
        title.anchor.set(0.5);

        const width = addControls(this, controls, x, y + 60, zoom) + 2 * PADDING;

        box.beginFill(0x1a1d1e, 0.5);
        box.drawRect(0, 0, game.width, game.height);
        box.beginFill(0x1a1d1e);
        box.lineStyle(4, 0xf3e6c8);
        box.drawRoundedRect(x - width / 2, y - HEIGHT / 2, width, HEIGHT, 16);
    }
}

export { PauseDialog };
