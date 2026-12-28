import * as Phaser from 'phaser-ce';

/** Of its picture, and of the game on a wide screen. */
const BACKGROUND = { height: 768, width: 1365 };
/** Of the game on an upright screen. */
const UPRIGHT_WIDTH = 768;
const TILE_SIZE = 128;
/** Of the ground on an upright phone, in pixels of the page: the buttons are over it. */
const PHONE_GROUND = 150;

function getContentSize(): { height: number, width: number } {
    const { clientHeight, clientWidth } = document.getElementById('content');
    return { height: clientHeight, width: clientWidth };
}

/** An upright phone is filled, an upright window has a square. */
function getGameSize(): { height: number, width: number } {
    const { height, width } = getContentSize();

    if (width === 0 || height < width) {
        return BACKGROUND;
    }

    const isPhone = matchMedia('(pointer: coarse)').matches;
    return { height: isPhone ? Math.round(UPRIGHT_WIDTH * height / width) : UPRIGHT_WIDTH, width: UPRIGHT_WIDTH };
}

function isUpright({ width }: Phaser.Game): boolean {
    return width === UPRIGHT_WIDTH;
}

/** The height of the lowest ground, then the scale of the background and its top, in pixels of the game. */
function getScene({ height, width }: Phaser.Game): { ground: number, scale: number, top: number } {
    const ground = height > width
        ? Math.max(TILE_SIZE, Math.round(PHONE_GROUND * width / getContentSize().width))
        : TILE_SIZE;
    // The sky goes on above the background
    const scale = Math.max(1, 0.68 * height / BACKGROUND.height);

    return { ground, scale, top: height - (ground - TILE_SIZE) - scale * BACKGROUND.height };
}

export { BACKGROUND, getGameSize, getScene, isUpright, TILE_SIZE };
