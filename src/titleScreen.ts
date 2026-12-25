import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { FONT } from './text';

const CATS = 7;
const GROUND_HEIGHT = 128;
const INK = '#1a1d1e';
const KEY_HEIGHT = 44;
const MOON = { width: 330, x: 680, y: 275 };
const PAPER = '#f3e6c8';

const ARROWS = {
    left: [-9, 0, 7, -10, 7, 10],
    right: [9, 0, -7, -10, -7, 10],
    up: [0, -9, -10, 7, 10, 7]
};

interface TitleScreenOptions {
    /** What a click or Enter does. */
    action: string;
    catsLeft: number;
    /** Keys, a name of ARROWS or a text, and what they do. */
    controls: [string[], string][];
    knight: 'dead' | 'idle';
    line: string;
    title: string;
}

/** Shown over the paused game, with the cats that are still alive. */
class TitleScreen extends Phaser.Group {

    static loadAssets(game: Phaser.Game): void {
        game.load.image('grass', 'assets/images/tiles/Tile (2).png');
    }

    constructor(game: Phaser.Game, { action, catsLeft, controls, knight, line, title }: TitleScreenOptions) {
        // On the stage, so that the camera does not move it
        super(game, null, 'titleScreen', true);

        const ground = game.height - GROUND_HEIGHT;

        this.create(0, 0, 'background');
        game.add.tileSprite(0, ground, game.width, GROUND_HEIGHT, 'grass', null, this);
        this.addCharacter(330, ground, `knight-${knight}`, knight === 'dead' ? 9 : 0);

        for (let i = 0; i < CATS; i++) {
            const isAlive = i < catsLeft;
            this.addCharacter(850 + i * 72, ground, isAlive ? 'cat-walk' : 'cat-dead', isAlive ? i : 9).scale.x = -1;
        }

        const titleText = this.addText(MOON.x, MOON.y, title, 104, INK);
        titleText.scale.set(Math.min(1, MOON.width / titleText.width));
        this.addText(MOON.x, MOON.y + 80, line, 30, INK);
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
            keys.forEach(key => x += this.addKey(row, x, key) + 6);
            const text = this.addText(x + 6, 0, action, 28, PAPER, row);
            text.anchor.x = 0;
            x += text.width + 50;
        });

        row.position.set(Math.round((this.game.width - x + 50) / 2), y);
    }

    /** Returns the width of the key. */
    private addKey(row: Phaser.Group, x: number, key: string): number {
        const graphics = this.game.add.graphics(x, 0, row);
        const arrow = ARROWS[key];
        const text = arrow ? null : this.addText(0, 0, key, 24, INK, row);
        const width = Math.max(KEY_HEIGHT, text ? Math.ceil(text.width) + 28 : 0);

        graphics.beginFill(0x9c8a63);
        graphics.drawRoundedRect(0, -KEY_HEIGHT / 2, width, KEY_HEIGHT + 5, 8);
        graphics.beginFill(0xf3e6c8);
        graphics.drawRoundedRect(0, -KEY_HEIGHT / 2, width, KEY_HEIGHT, 8);

        if (arrow) {
            graphics.beginFill(0x1a1d1e);
            graphics.drawPolygon(arrow.map((value, i) => i % 2 ? value : value + width / 2));
        } else {
            text.x = x + width / 2;
        }

        return width;
    }

    private addText(x: number, y: number, text: string, size: number, fill: string, group: Phaser.Group = this): Phaser.Text {
        const sprite = this.game.add.text(x, y, text, { fill, font: `${size}px ${FONT}` }, group);
        sprite.anchor.set(0.5);
        return sprite;
    }
}

export { TitleScreen };
