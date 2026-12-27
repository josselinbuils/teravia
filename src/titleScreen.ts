import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { Enemy } from './enemy';
import { addControls, addKeyCap, Control, KEY_SIZE } from './keyCap';
import { FONT, INK, PAPER } from './text';

const GROUND_HEIGHT = 128;
/** A red dusk. */
const DEATH_TINT = 0xa04048;
const MOON = { width: 330, y: 275 };
// From the right of the screen, in proportion to its width
const ENEMIES = { gap: 72, right: 83, width: 0.63 };
// Of an arrow, for a finger on that screen
const TOUCH_AREA = new Phaser.Rectangle(-38, -80, 120, 120);

export interface TitleScreenOptions {
    /** What a click or a key does. */
    action: string;
    controls: Control[];
    /** Of the level, dead or alive. */
    enemies: Enemy[];
    isDay: boolean;
    /** For the fingers rather than for a mouse and a keyboard. */
    isTouch: boolean;
    knight: 'dead' | 'idle';
    /** The one that a click or a key starts. */
    level: number;
    /** What the moon tells under the title. */
    lines: string[];
    /** What the arrows around the level do, without the arrow when there is none. */
    onNext?: () => void;
    onPrevious?: () => void;
    title: string;
}

/** Of the texts. Touch screens may be as small as the one of a phone, on which a square game is larger. */
function getZoom({ height, width }: Phaser.Game, isTouch: boolean): number {
    return isTouch ? (width === height ? 1.2 : 1.5) : 1;
}

/** Shown over the paused game, with the enemies that are still alive. */
class TitleScreen extends Phaser.Group {

    constructor(game: Phaser.Game, options: TitleScreenOptions) {
        // On the stage, so that the camera does not move it
        super(game, null, 'titleScreen', true);

        const { action, controls, enemies, isDay, isTouch, knight, lines, title } = options;
        const ground = game.height - GROUND_HEIGHT;
        const isDead = knight === 'dead';
        const ink = isDead ? PAPER : INK;
        const gap = Math.min(ENEMIES.gap, ENEMIES.width * game.width / enemies.length);
        const x = game.width / 2;
        const zoom = getZoom(game, isTouch);
        const isSquare = game.width === game.height;

        const background = this.create(x, 0, 'background');
        background.anchor.x = 0.5;
        const grass = game.add.tileSprite(0, ground, game.width, GROUND_HEIGHT, 'grass', null, this);
        if (isDead) {
            background.tint = grass.tint = DEATH_TINT;
        }
        this.addCharacter(isSquare ? 96 : 330, ground, `knight-${knight}`, isDead ? 9 : 0);

        [...enemies.filter(({ alive }) => alive), ...enemies.filter(({ alive }) => !alive)].forEach((enemy, i) => {
            const right = ENEMIES.right + (enemies.length - 1 - i) * gap;
            const key = `${enemy.texturePrefix}-${enemy.alive ? (isDead ? 'run' : 'walk') : 'dead'}`;
            this.addCharacter(game.width - right, ground, key, enemy.alive ? i % 8 : 9).scale.x = -1;
        });

        const titleText = this.addText(x, MOON.y, title, 104, ink);
        titleText.scale.set(Math.min(1, MOON.width / titleText.width));
        lines.forEach((line, i) => this.addText(x, MOON.y + 80 + i * 40, line, 30, ink));
        this.addText(x, MOON.y + 225, `${isTouch ? 'Tap' : 'Click or press any key'} to ${action}`, 46 * zoom,
            isDay && !isDead ? INK : PAPER);

        this.addLevel(options, zoom, ink);
        addControls(this, controls, x, ground + 76, zoom);
    }

    private addCharacter(x: number, ground: number, key: string, frame: number): Phaser.Sprite {
        const sprite = this.create(x, ground + 4, key, frame);
        sprite.anchor.set(0.5, 1);
        return sprite;
    }

    private addLevel({ isTouch, level, onNext, onPrevious }: TitleScreenOptions, zoom: number, ink: string): void {
        const row = this.game.add.group(this);
        const hitArea = isTouch ? TOUCH_AREA : undefined;
        row.position.set(this.game.width / 2, MOON.y - 60 - 30 * zoom);
        row.scale.set(zoom);

        const side = this.addText(0, 0, `Level ${level}`, 34, ink, row).width / 2 + 14;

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

export { getZoom, TitleScreen };
