import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { addKeyCap, makeClickable } from './keyCap';
import { load, save } from './storage';

const STORAGE_KEY = 'teravia-muted';

/** Speaker with its key, which turns the sound off and on. */
class SoundButton extends Phaser.Group {
    private muted = load(STORAGE_KEY) === 'true';
    private speaker: Phaser.Graphics;

    constructor(game: Phaser.Game) {
        // On the stage, so that the camera does not move it and that it outlives the level
        super(game, null, 'soundButton', true);

        this.place();
        addKeyCap(this, 46, 'M');

        this.speaker = game.add.graphics(0, 0, this);
        this.speaker.hitArea = new Phaser.Rectangle(-10, -30, 110, 64);
        makeClickable(this.speaker, () => this.toggle());

        // Phaser also mutes a paused game, and forgets a change made meanwhile
        game.onResume.add(this.applyChoice, this);
        this.applyChoice();
        this.draw();
    }

    /** To call when the shape of the screen changes. */
    place(): void {
        this.position.set(this.game.width - 110, 36);
    }

    /** Dark over a light sky. */
    setDark(isDark: boolean): void {
        this.speaker.tint = isDark ? 0x1a1d1e : 0xffffff;
    }

    toggle(): void {
        this.muted = !this.muted;
        save(STORAGE_KEY, `${this.muted}`);
        this.applyChoice();
        this.draw();
    }

    private applyChoice(): void {
        if (!this.game.paused) {
            this.game.sound.mute = this.muted;
        }
    }

    private draw(): void {
        const { speaker } = this;

        // For the button of the touch screens
        document.body.classList.toggle('muted', this.muted);

        speaker.clear();
        speaker.beginFill(0xf3e6c8);
        speaker.drawPolygon([0, -7, 8, -7, 19, -16, 19, 16, 8, 7, 0, 7]);
        speaker.endFill();
        speaker.lineStyle(3, 0xf3e6c8);

        if (this.muted) {
            speaker.moveTo(25, -6);
            speaker.lineTo(37, 6);
            speaker.moveTo(37, -6);
            speaker.lineTo(25, 6);
        } else {
            [8, 16].forEach(radius => {
                speaker.moveTo(20 + radius * Math.cos(0.8), -radius * Math.sin(0.8));
                speaker.arc(20, 0, radius, -0.8, 0.8, false);
            });
        }
    }
}

export { SoundButton };
