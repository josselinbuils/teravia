import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { Enemy } from './enemy';
import { addKeyCap, KEY_SIZE } from './keyCap';
import { FONT, INK, PAPER } from './text';

const GROUND_HEIGHT = 128;
const MOON = { width: 330, x: 680, y: 275 };
// Of the key and its text
const HOME_AREA = new Phaser.Rectangle(-20, -40, 170, 80);
const ENEMIES = { gap: 72, right: 1282, width: 860 };
// Of the texts, on a touch screen, which may be as small as the one of a phone held upright
const TOUCH_ZOOM = 1.5;
// Of an arrow, for a finger on that screen
const TOUCH_AREA = new Phaser.Rectangle(-38, -80, 120, 120);

export interface TitleScreenOptions {
    /** What a click or Enter does. */
    action: string;
    /** Keys, see addKeyCap(), and what they do. Hidden by onHome. */
    controls: [string[], string][];
    /** Of the level, dead or alive. */
    enemies: Enemy[];
    isDay: boolean;
    /** For the fingers rather than for a mouse and a keyboard. */
    isTouch: boolean;
    knight: 'dead' | 'idle';
    /** The one that a click or Enter starts. */
    level: number;
    /** What the moon tells under the title. */
    lines: string[];
    /** What the home key does, without the key when there is none. */
    onHome?: () => void;
    /** What the arrows around the level do, without the arrow when there is none. */
    onNext?: () => void;
    onPrevious?: () => void;
    title: string;
}

/** Shown over the paused game, with the enemies that are still alive. */
class TitleScreen extends Phaser.Group {

    constructor(game: Phaser.Game, options: TitleScreenOptions) {
        // On the stage, so that the camera does not move it
        super(game, null, 'titleScreen', true);

        const { action, controls, enemies, isDay, isTouch, knight, lines, onHome, title } = options;
        const ground = game.height - GROUND_HEIGHT;
        const gap = Math.min(ENEMIES.gap, ENEMIES.width / enemies.length);
        const zoom = isTouch ? TOUCH_ZOOM : 1;

        this.create(0, 0, 'background');
        game.add.tileSprite(0, ground, game.width, GROUND_HEIGHT, 'grass', null, this);
        this.addCharacter(330, ground, `knight-${knight}`, knight === 'dead' ? 9 : 0);

        [...enemies.filter(({ alive }) => alive), ...enemies.filter(({ alive }) => !alive)].forEach((enemy, i) => {
            const x = ENEMIES.right - (enemies.length - 1 - i) * gap;
            const key = `${enemy.texturePrefix}-${enemy.alive ? 'walk' : 'dead'}`;
            this.addCharacter(x, ground, key, enemy.alive ? i % 10 : 9).scale.x = -1;
        });

        const titleText = this.addText(MOON.x, MOON.y, title, 104, INK);
        titleText.scale.set(Math.min(1, MOON.width / titleText.width));
        lines.forEach((line, i) => this.addText(MOON.x, MOON.y + 80 + i * 40, line, 30, INK));
        this.addText(MOON.x, MOON.y + 225, `${isTouch ? 'Tap' : 'Click or press Enter'} to ${action}`, 46 * zoom,
            isDay ? INK : PAPER);

        this.addLevel(options, zoom);
        this.addControls(onHome ? [[[isTouch ? 'home' : 'H'], 'home']] : controls, ground + 76, zoom, onHome);
    }

    private addCharacter(x: number, ground: number, key: string, frame: number): Phaser.Sprite {
        const sprite = this.create(x, ground + 4, key, frame);
        sprite.anchor.set(0.5, 1);
        return sprite;
    }

    private addControls(controls: [string[], string][], y: number, zoom: number, onClick?: () => void): void {
        const row = this.game.add.group(this);
        let x = 0;

        controls.forEach(([keys, action]) => {
            keys.forEach(key => x += addKeyCap(row, x, key, onClick, HOME_AREA) + 6);
            const text = this.addText(x + 6, 0, action, 28, PAPER, row);
            text.anchor.x = 0;
            x += text.width + 50;
        });

        row.position.set(Math.round((this.game.width - (x - 50) * zoom) / 2), y);
        row.scale.set(zoom);
    }

    private addLevel({ isTouch, level, onNext, onPrevious }: TitleScreenOptions, zoom: number): void {
        const row = this.game.add.group(this);
        const hitArea = isTouch ? TOUCH_AREA : undefined;
        row.position.set(MOON.x, MOON.y - 60 - 30 * zoom);
        row.scale.set(zoom);

        const side = this.addText(0, 0, `Level ${level}`, 34, INK, row).width / 2 + 14;

        if (onPrevious) {
            addKeyCap(row, -side - KEY_SIZE, 'left', onPrevious, hitArea);
        }
        if (onNext) {
            addKeyCap(row, side, 'right', onNext, hitArea);
        }
    }

    private addText(x: number, y: number, text: string, size: number, fill: string, group: Phaser.Group = this): Phaser.Text {
        const sprite = this.game.add.text(x, y, text, { fill, font: `${size}px ${FONT}` }, group);
        sprite.anchor.set(0.5);
        return sprite;
    }
}

export { TitleScreen };
