/** The part of Phaser.Keyboard that plays a key. */
interface Keyboard {
    isDown(code: number): boolean;
    processKeyDown(event: any): void;
    processKeyUp(event: any): void;
}

/**
 * Plays a key of the keyboard with a finger. The game reads its keys once per step: each change waits until the one
 * before has been read, so that a quick tap is never lost on a slow phone.
 */
class TouchKey {
    private isDown = false;
    private isHeld = false;
    private isTapped = false;
    private isUnread = false;
    private code: number;
    private keyboard: Keyboard;

    constructor(keyboard: Keyboard, code: number) {
        this.keyboard = keyboard;
        this.code = code;
    }

    /** Tells whether a finger is on the key. */
    hold(isHeld: boolean): void {
        this.isTapped = this.isTapped || (isHeld && !this.isHeld);
        this.isHeld = isHeld;

        if (!this.isUnread) {
            this.isUnread = this.play();
        }
    }

    /** Whatever the game has read. */
    release(): void {
        this.isTapped = false;
        this.isUnread = false;
        this.hold(false);
    }

    /** At the start of each step of the game, before it reads its keys. */
    update(): void {
        if (!this.isUnread) {
            this.play();
        }
        this.isUnread = false;
    }

    /** Returns whether the key has changed. */
    private play(): boolean {
        const event = { keyCode: this.code, preventDefault: () => undefined };
        // The game releases all its keys when it starts and when it resumes
        const isDown = this.isDown && this.keyboard.isDown(this.code);

        if (isDown && (this.isTapped || !this.isHeld)) {
            this.isDown = false;
            this.keyboard.processKeyUp(event);
            return true;
        }

        if (!isDown && (this.isTapped || this.isHeld)) {
            this.isDown = true;
            this.isTapped = false;
            this.keyboard.processKeyDown(event);
            return true;
        }

        return false;
    }
}

export { TouchKey };
