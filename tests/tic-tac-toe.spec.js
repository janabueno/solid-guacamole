const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const gameUrl = pathToFileURL(path.join(__dirname, '..', 'dist', 'tic-tac-toe', 'index.html')).href;

function square(page, number) {
    return page.getByRole('button', { name: new RegExp(`^Square ${number}, `) });
}

async function play(page, ...moves) {
    for (const move of moves) {
        await square(page, move).click();
    }
}

async function expectPiece(page, number, name, filename) {
    const markedSquare = page.getByRole('button', { name: `Square ${number}, ${name}`, exact: true });
    const image = markedSquare.locator('img');
    await expect(image).toBeVisible();
    const source = filename instanceof RegExp ? filename : new RegExp(`/characters/${filename.replaceAll('.', '\\.')}$`);
    await expect(image).toHaveAttribute('src', source);
    await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBe(256);
}

test.beforeEach(async ({ page }) => {
    await page.goto(gameUrl);
});

test('players alternate and cannot overwrite a move', async ({ page }) => {
    const status = page.getByRole('status');
    await expect(status).toHaveText("Fork and Knife's turn");
    await play(page, 1, 1);
    await expectPiece(page, 1, 'Fork and Knife', 'fork-and-knife.png');
    await expect(status).toHaveText("Avocado's turn");
    await play(page, 5);
    await expectPiece(page, 5, 'Avocado', 'avocado.png');
    await expect(status).toHaveText("Fork and Knife's turn");
});

test('a win ends the game', async ({ page }) => {
    await play(page, 1, 2, 3, 5, 4, 8);
    await expect(page.getByRole('status')).toHaveText('Avocado wins!');
    await play(page, 7);
    await expect(square(page, 7)).toBeEmpty();
    await expect(page.getByRole('status')).toHaveText('Avocado wins!');
});

test('a winning move on a full board is not a draw', async ({ page }) => {
    await play(page, 1, 2, 3, 4, 8, 6, 7, 9, 5);
    await expect(page.getByRole('status')).toHaveText('Fork and Knife wins!');
});

test('a full board with no winner is a draw', async ({ page }) => {
    await play(page, 1, 2, 3, 5, 4, 6, 8, 7, 9);
    await expect(page.getByRole('status')).toHaveText("It's a draw!");
});

test('restart clears a finished board and lets Fork and Knife play again', async ({ page }) => {
    await play(page, 1, 4, 2, 5, 9, 6);
    await expect(page.getByRole('status')).toHaveText('Avocado wins!');
    await page.getByRole('button', { name: 'Restart' }).click();
    for (let number = 1; number <= 9; number++) {
        const emptySquare = page.getByRole('button', { name: `Square ${number}, empty` });
        await expect(emptySquare).toBeEmpty();
    }
    await expect(page.getByRole('status')).toHaveText("Fork and Knife's turn");
    await play(page, 5);
    await expectPiece(page, 5, 'Fork and Knife', 'fork-and-knife.png');
});

test.describe('against the bot', () => {
    test.beforeEach(async ({ page }) => {
        // Make the bot predictable: it always takes the first empty square.
        await page.addInitScript(() => { Math.random = () => 0; });
        await page.goto(gameUrl);
        await page.getByLabel('Play against bot').check();
    });

    test('the bot pauses before moving and locks the board while it chooses', async ({ page }) => {
        await page.clock.install({ time: new Date('2027-01-01T00:00:00Z') });
        await page.clock.pauseAt(new Date('2027-01-01T00:01:00Z'));
        await page.addInitScript(() => { Math.random = () => 0; });
        await page.goto(gameUrl);
        await page.getByLabel('Play against bot').check();
        await square(page, 5).click();
        await expect(page.getByRole('status')).toHaveText('Avocado is choosing a move.');
        await expect(square(page, 1)).toHaveAttribute('aria-disabled', 'true');
        await expect(square(page, 1)).toBeEmpty();
        await page.clock.runFor(399);
        await expect(square(page, 1)).toBeEmpty();
        await page.clock.runFor(1);
        await expectPiece(page, 1, 'Avocado', /\/characters\/avocado\.png$/);
    });

    test('the bot answers each move as Avocado', async ({ page }) => {
        await play(page, 5);
        await expectPiece(page, 5, 'Fork and Knife', 'fork-and-knife.png');
        await expectPiece(page, 1, 'Avocado', 'avocado.png');
        await expect(page.getByRole('status')).toHaveText("Fork and Knife's turn");
    });

    test('the bot stops once the player wins', async ({ page }) => {
        await play(page, 4, 5, 6);
        await expect(page.getByRole('status')).toHaveText('Fork and Knife wins!');
        await expect(page.getByRole('button', { name: /, Avocado$/ })).toHaveCount(2);
    });
});

test('turning the bot on during Avocado\'s turn makes it move right away', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(gameUrl);
    await play(page, 5);
    await expect(page.getByRole('status')).toHaveText("Avocado's turn");
    await page.getByLabel('Play against bot').check();
    await expectPiece(page, 1, 'Avocado', 'avocado.png');
    await expect(page.getByRole('status')).toHaveText("Fork and Knife's turn");
});

test('both player names appear in turn messages without restarting the round', async ({ page }) => {
    await play(page, 5, 1);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Fork and Knife player name').fill('Fork Fan');
    await page.getByLabel('Avocado player name').fill('Guac Fan');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await expectPiece(page, 5, 'Fork and Knife', 'fork-and-knife.png');
    await expect(page.getByRole('status')).toHaveText("Fork Fan's turn");
    await play(page, 3);
    await expect(page.getByRole('status')).toHaveText("Guac Fan's turn");
});

test('the chosen opener can be the human or the bot, and changes wait for the next round', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(gameUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Your piece against the bot').selectOption('avocado');
    await page.getByLabel('First turn against the bot').selectOption('avocado');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.getByLabel('Play against bot').check();
    await expect(page.getByRole('status')).toHaveText("Avocado's turn");
    await play(page, 5);
    await expectPiece(page, 5, 'Avocado', 'avocado.png');
    await expectPiece(page, 1, 'Fork and Knife', 'fork-and-knife.png');

    await page.getByLabel('Your piece against the bot').selectOption('fork-and-knife');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await play(page, 9);
    await expectPiece(page, 9, 'Avocado', 'avocado.png');
    await expectPiece(page, 2, 'Fork and Knife', 'fork-and-knife.png');
    await page.getByRole('button', { name: 'Restart' }).click();
    await expectPiece(page, 1, 'Avocado', 'avocado.png');
    await expect(page.getByRole('status')).toHaveText("Fork and Knife's turn");
});
