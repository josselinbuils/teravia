import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

import { SHAPES } from './keyCap';
import { TouchKey } from './touchKey';

const { KeyCode } = Phaser;

const SPEAKER = `<g transform="translate(-13) scale(0.72)">
    <polygon points="0,-7 8,-7 19,-16 19,16 8,7 0,7"/>
    <path class="waves" d="M25.6 -5.7A8 8 0 0 1 25.6 5.7M31.1 -11.5A16 16 0 0 1 31.1 11.5"/>
    <path class="cross" d="M25 -6L37 6M37 -6L25 6"/>
</g>`;
const CORNERS = '<path d="M-9 -4V-9H-4M4 -9H9V-4M9 4V9H4M-4 9H-9V4"/>';

const BARS = '<polygon points="-8,-10 -3,-10 -3,10 -8,10"/><polygon points="3,-10 8,-10 8,10 3,10"/>';

export interface TouchControlsOptions {
    /** When the visitor goes from the mouse or the keyboard to the fingers, or back. */
    onChange: () => void;
    /** Anywhere but on a button. */
    onTap: () => void;
}

/** Buttons over the game, or under it when there is room. Each one plays a key of the keyboard. */
class TouchControls {
    /** Whether the visitor uses the fingers. Until the first touch, whether the screen is made for them. */
    isActive = matchMedia('(pointer: coarse)').matches;

    private container = document.createElement('div');
    private keys: { button: Element, key: TouchKey }[];
    private touches: TouchList;

    constructor(private game: Phaser.Game, private options: TouchControlsOptions) {
        this.container.id = 'touch-controls';
        this.container.hidden = !this.isActive;
        document.body.appendChild(this.container);

        const run = this.addGroup('run');
        const act = this.addGroup('act');
        const tools = this.addGroup('tools');

        this.keys = [
            this.addKey(run, 'Left', 'left', KeyCode.LEFT),
            this.addKey(run, 'Right', 'right', KeyCode.RIGHT),
            this.addKey(act, 'Hit', 'hit', KeyCode.SPACEBAR),
            this.addKey(act, 'Jump', 'up', KeyCode.UP)
        ];

        this.addTool(tools, 'Sound', SPEAKER, KeyCode.M);

        if (document.fullscreenEnabled || (<any> document).webkitFullscreenEnabled) {
            this.addTool(tools, 'Full screen', CORNERS, KeyCode.F);
        }

        this.addTool(tools, 'Pause', BARS, KeyCode.ESC);

        ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(type =>
            document.addEventListener(type, (event: TouchEvent) => this.onTouch(event), { passive: false }));

        // The end of these touches may never come
        window.addEventListener('blur', () => this.releaseKeys());
        document.addEventListener('visibilitychange', () => this.releaseKeys());

        // Before the game, which plays the same keys
        window.addEventListener('keydown', () => this.setActive(false), true);
        window.addEventListener('pointerdown', ({ pointerType }) => {
            if (pointerType === 'mouse') {
                this.setActive(false);
            }
        }, true);
    }

    /** Shows the buttons that are for the game only, or not. */
    setPlaying(isPlaying: boolean): void {
        if (this.container.classList.contains('playing') !== isPlaying) {
            this.container.classList.toggle('playing', isPlaying);

            if (isPlaying) {
                this.followTouches();
            } else {
                this.releaseKeys();
            }
        }
    }

    /** At the start of each step of the game, before it reads its keys. */
    update(): void {
        this.setPlaying(true);
        this.keys.forEach(({ key }) => key.update());
    }

    private addButton(group: Element, label: string, drawing: string): Element {
        group.insertAdjacentHTML('beforeend',
            `<button aria-label="${label}" type="button"><svg viewBox="-22 -22 44 44">${drawing}</svg></button>`);
        return group.lastElementChild;
    }

    private addGroup(name: string): Element {
        const group = document.createElement('div');
        group.className = name;
        return this.container.appendChild(group);
    }

    private addKey(group: Element, label: string, shape: string, code: number): { button: Element, key: TouchKey } {
        const button = this.addButton(group, label, `<polygon points="${SHAPES[shape].join(' ')}"/>`);
        return { button, key: new TouchKey(this.game.input.keyboard, code) };
    }

    /** At the end of the tap: browsers refuse the full screen before. */
    private addTool(group: Element, label: string, drawing: string, code: number): void {
        this.addButton(group, label, drawing).addEventListener('click', () => {
            const key = new TouchKey(this.game.input.keyboard, code);
            key.hold(true);
            key.release();
        });
    }

    /** Holds the keys whose button is under a finger, which may have slid from another one. */
    private followTouches(): void {
        const touched = [].filter.call(this.touches || [], ({ target }) => this.container.contains(target))
            .map(({ clientX, clientY }) => document.elementFromPoint(clientX, clientY));

        this.keys.forEach(({ button, key }) => {
            const isHeld = touched.indexOf(button) !== -1;
            button.classList.toggle('held', isHeld);
            key.hold(isHeld);
        });
    }

    private onTouch(event: TouchEvent): void {
        const target = <Element> event.target;

        // Without it, the page would scroll, zoom, select, open a menu or go back. The tools need their click
        if (event.cancelable && !target.closest('.tools')) {
            event.preventDefault();
        }

        if (event.type === 'touchstart') {
            // After a call or another window. A touch does not give the focus once its default action is prevented
            window.focus();
            this.game.gameResumed(<any> event);

            if (!this.container.contains(target)) {
                this.options.onTap();
            }
            this.setActive(true);
        } else if (event.type === 'touchend') {
            this.resumeSound();
        }

        this.touches = event.touches;
        this.followTouches();
    }

    private releaseKeys(): void {
        this.keys.forEach(({ button, key }) => {
            button.classList.remove('held');
            key.release();
        });
    }

    /** Phones keep the sound off until the end of a touch, and may stop it during a call. */
    private resumeSound(): void {
        const sound = <any> this.game.sound;
        sound.unlock();

        if (sound.context && sound.context.state !== 'running') {
            sound.context.resume();
        }
    }

    private setActive(isActive: boolean): void {
        if (this.isActive !== isActive) {
            this.isActive = isActive;
            this.container.hidden = !isActive;
            this.releaseKeys();
            this.options.onChange();
        }
    }
}

export { TouchControls };
