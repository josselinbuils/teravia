import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

const FONT = '"New Rocker"';
const INK = '#1a1d1e';
const PAPER = '#f3e6c8';

// Phaser measures a font by reading the pixels of a canvas, which some browsers fill with noise
// against fingerprinting: the text then lands far too low
(<any> Phaser.Text.prototype).determineFontProperties = (font: string) => {
    const context = (<any> Phaser.Text).fontPropertiesContext;
    context.font = font;
    const metrics = context.measureText('|MÉq');
    const ascent = Math.ceil(metrics.actualBoundingBoxAscent);
    const descent = Math.ceil(metrics.actualBoundingBoxDescent);
    return { ascent, descent, fontSize: ascent + descent };
};

/** A canvas only draws with a font already loaded. */
function loadFont(): Promise<any> {
    return (<any> document).fonts.load(`30px ${FONT}`);
}

export { FONT, INK, loadFont, PAPER };
