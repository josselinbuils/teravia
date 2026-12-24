import 'pixi';
import 'p2';
import * as Phaser from 'phaser-ce';

const WIDTH = 860;
const PLANK_HEIGHT = 76;
const POST_WIDTH = 50;

const COLORS = {
    border: 0x5a3124,
    nail: 0x43241a,
    plank: 0x8e4e35,
    post: 0x74402d
};

/** Wooden sign shown over the paused game. */
class Panel extends Phaser.Group {

    constructor(game: Phaser.Game, title: string, lines: string[]) {
        // On the stage, so that the camera does not move it
        super(game, null, 'panel', true);

        const texts = [title, ...lines];
        const height = texts.length * PLANK_HEIGHT;

        this.x = Math.round((game.width - WIDTH) / 2);
        this.y = Math.round((game.height - height) / 2);

        this.drawPosts();
        texts.forEach((text, i) => {
            this.drawPlank(i);
            this.game.add.text(WIDTH / 2, (i + 0.5) * PLANK_HEIGHT, text, {
                fill: '#fff',
                font: i === 0 ? 'bold 54px Arial' : '30px Arial',
                stroke: '#43241a',
                strokeThickness: 5
            }, this).anchor.set(0.5);
        });
    }

    private drawPlank(index: number): void {
        const graphics = this.game.add.graphics(0, 0, this);
        const inset = index % 2 * 10;

        graphics.lineStyle(5, COLORS.border);
        graphics.beginFill(COLORS.plank);
        graphics.drawRect(inset, index * PLANK_HEIGHT, WIDTH - inset * 2, PLANK_HEIGHT);

        graphics.lineStyle(0);
        graphics.beginFill(COLORS.nail);
        [30, WIDTH - 30].forEach(x => graphics.drawCircle(x, (index + 0.5) * PLANK_HEIGHT, 10));
    }

    private drawPosts(): void {
        const graphics = this.game.add.graphics(0, 0, this);

        graphics.lineStyle(5, COLORS.border);
        graphics.beginFill(COLORS.post);
        [WIDTH / 4, WIDTH * 3 / 4].forEach(x => {
            graphics.drawRect(x - POST_WIDTH / 2, -30, POST_WIDTH, this.game.height);
        });
    }
}

export { Panel };
