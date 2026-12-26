import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { addKeyCap } from './keyCap';
import { FONT, INK, PAPER } from './text';

const GROUND_HEIGHT = 128;
const MOON = { width: 330, x: 680, y: 275 };

interface TitleScreenOptions {
    /** What a click or Enter does. */
    action: string;
    /** Of the level, dead or alive. */
    cats: number;
    catsLeft: number;
    /** Keys, see addKeyCap(), and what they do. */
    controls: [string[], string][];
    knight: 'dead' | 'idle';
    /** What the moon tells under the title. */
    lines: string[];
    title: string;
}

/** Shown over the paused game, with the cats that are still alive. */
class TitleScreen extends Phaser.Group {

    static loadAssets(game: Phaser.Game): void {
        game.load.image('grass', 'assets/images/tiles/Tile (2).png');
    }

    constructor(game: Phaser.Game, { action, cats, catsLeft, controls, knight, lines, title }: TitleScreenOptions) {
        // On the stage, so that the camera does not move it
        super(game, null, 'titleScreen', true);

        const ground = game.height - GROUND_HEIGHT;

        this.create(0, 0, 'background');
        game.add.tileSprite(0, ground, game.width, GROUND_HEIGHT, 'grass', null, this);
        this.addCharacter(330, ground, `knight-${knight}`, knight === 'dead' ? 9 : 0);

        for (let i = 0; i < cats; i++) {
            const x = 1282 - (cats - 1 - i) * 72;
            const isAlive = i < catsLeft;
            this.addCharacter(x, ground, isAlive ? 'cat-walk' : 'cat-dead', isAlive ? i : 9).scale.x = -1;
        }

        const titleText = this.addText(MOON.x, MOON.y, title, 104, INK);
        titleText.scale.set(Math.min(1, MOON.width / titleText.width));
        lines.forEach((line, i) => this.addText(MOON.x, MOON.y + 80 + i * 40, line, 30, INK));
        this.addText(MOON.x, MOON.y + 225, `Click or press Enter to ${action}`, 46, PAPER);

        this.addControls(controls, ground + 76);
    }

    private addCharacter(x: number, ground: number, key: string, frame: number): Phaser.Sprite {
        const sprite = this.create(x, ground + 4, key, frame);
        sprite.anchor.set(0.5, 1);
        return sprite;
    }

    private addControls(controls: [string[], string][], y: number): void {
        const row = this.game.add.group(this);
        let x = 0;

        controls.forEach(([keys, action]) => {
            keys.forEach(key => x += addKeyCap(row, x, key) + 6);
            const text = this.addText(x + 6, 0, action, 28, PAPER, row);
            text.anchor.x = 0;
            x += text.width + 50;
        });

        row.position.set(Math.round((this.game.width - x + 50) / 2), y);
    }

    private addText(x: number, y: number, text: string, size: number, fill: string, group: Phaser.Group = this): Phaser.Text {
        const sprite = this.game.add.text(x, y, text, { fill, font: `${size}px ${FONT}` }, group);
        sprite.anchor.set(0.5);
        return sprite;
    }
}

export { TitleScreen };
