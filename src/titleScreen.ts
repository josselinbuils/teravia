import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { addKeyCap, KEY_SIZE } from './keyCap';
import { FONT, INK, PAPER } from './text';

const GROUND_HEIGHT = 128;
const MOON = { width: 330, x: 680, y: 275 };
const CATS = { gap: 72, right: 1282, width: 860 };

export interface TitleScreenOptions {
    /** What a click or Enter does. */
    action: string;
    /** Of the level, dead or alive. */
    cats: number;
    catsLeft: number;
    /** Keys, see addKeyCap(), and what they do. */
    controls: [string[], string][];
    knight: 'dead' | 'idle';
    /** The one that a click or Enter starts. */
    level: number;
    /** What the moon tells under the title. */
    lines: string[];
    /** What the arrows around the level do, without the arrow when there is none. */
    onNext?: () => void;
    onPrevious?: () => void;
    title: string;
}

/** Shown over the paused game, with the cats that are still alive. */
class TitleScreen extends Phaser.Group {

    static loadAssets(game: Phaser.Game): void {
        game.load.image('grass', 'assets/images/tiles/Tile (2).png');
    }

    constructor(game: Phaser.Game, options: TitleScreenOptions) {
        // On the stage, so that the camera does not move it
        super(game, null, 'titleScreen', true);

        const { action, cats, catsLeft, controls, knight, lines, title } = options;
        const ground = game.height - GROUND_HEIGHT;
        const gap = Math.min(CATS.gap, CATS.width / cats);

        this.create(0, 0, 'background');
        game.add.tileSprite(0, ground, game.width, GROUND_HEIGHT, 'grass', null, this);
        this.addCharacter(330, ground, `knight-${knight}`, knight === 'dead' ? 9 : 0);

        for (let i = 0; i < cats; i++) {
            const x = CATS.right - (cats - 1 - i) * gap;
            const isAlive = i < catsLeft;
            this.addCharacter(x, ground, isAlive ? 'cat-walk' : 'cat-dead', isAlive ? i : 9).scale.x = -1;
        }

        const titleText = this.addText(MOON.x, MOON.y, title, 104, INK);
        titleText.scale.set(Math.min(1, MOON.width / titleText.width));
        lines.forEach((line, i) => this.addText(MOON.x, MOON.y + 80 + i * 40, line, 30, INK));
        this.addText(MOON.x, MOON.y + 225, `Click or press Enter to ${action}`, 46, PAPER);

        this.addLevel(options);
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

    private addLevel({ level, onNext, onPrevious }: TitleScreenOptions): void {
        const row = this.game.add.group(this);
        row.position.set(MOON.x, MOON.y - 90);

        const side = this.addText(0, 0, `Level ${level}`, 34, INK, row).width / 2 + 14;

        if (onPrevious) {
            addKeyCap(row, -side - KEY_SIZE, 'left', onPrevious);
        }
        if (onNext) {
            addKeyCap(row, side, 'right', onNext);
        }
    }

    private addText(x: number, y: number, text: string, size: number, fill: string, group: Phaser.Group = this): Phaser.Text {
        const sprite = this.game.add.text(x, y, text, { fill, font: `${size}px ${FONT}` }, group);
        sprite.anchor.set(0.5);
        return sprite;
    }
}

export { TitleScreen };
