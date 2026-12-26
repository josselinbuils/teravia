import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { addKeyCap } from './keyCap';

const STORAGE_KEY = 'teravia-muted';

/** Speaker with its key, which turns the sound off and on. */
class SoundButton extends Phaser.Group {
    private muted = false;
    private speaker: Phaser.Graphics;

    constructor(game: Phaser.Game) {
        // On the stage, so that the camera does not move it and that it outlives the level
        super(game, null, 'soundButton', true);

        this.position.set(game.width - 110, 36);
        addKeyCap(this, 46, 'M');

        this.speaker = game.add.graphics(0, 0, this);
        this.speaker.hitArea = new Phaser.Rectangle(-10, -30, 110, 64);
        this.speaker.inputEnabled = true;
        this.speaker.input.useHandCursor = true;
        // Unknown property, for the clicks on the title screen
        (<any> this.speaker).noPause = true;
        this.speaker.events.onInputDown.add(this.toggle, this);

        try {
            this.muted = localStorage.getItem(STORAGE_KEY) === 'true';
        } catch {
            // The storage is not available
        }

        // Phaser also mutes a paused game, and forgets a change made meanwhile
        game.onResume.add(this.applyChoice, this);
        this.applyChoice();
        this.draw();
    }

    toggle(): void {
        this.muted = !this.muted;

        try {
            localStorage.setItem(STORAGE_KEY, `${this.muted}`);
        } catch {
            // The storage is not available
        }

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
