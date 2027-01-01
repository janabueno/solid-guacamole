const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const gameUrl = pathToFileURL(path.join(__dirname, '..', 'dist', 'connect-four', 'index.html')).href;
const column = (page, number) => page.getByRole('button', { name: `Drop in column ${number}`, exact: true });
const status = page => page.getByRole('status');
const pieces = page => page.getByRole('table').locator('img.character');
const bot = page => page.getByRole('checkbox', { name: 'Play against bot' });

async function play(page, columns) {
    for (const number of columns) await column(page, number).click();
}

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0.999; });
    await page.goto(gameUrl);
});

for (const [direction, moves] of Object.entries({
    horizontal: [1, 1, 2, 2, 3, 3, 4],
    vertical: [1, 2, 1, 2, 1, 2, 1],
    'rising right': [1, 2, 2, 3, 7, 3, 3, 4, 7, 4, 6, 4, 4],
    'rising left': [7, 6, 6, 5, 1, 5, 5, 4, 1, 4, 2, 4, 4],
})) {
    test(`local players can win with a ${direction} line`, async ({ page }) => {
        await bot(page).uncheck();
        await play(page, moves);
        await expect(status(page)).toHaveText('Player 1 (Tomato) wins!');
        await expect(column(page, 5)).toBeDisabled();
        await column(page, 5).focus();
        await page.keyboard.press('Enter');
        await expect(pieces(page)).toHaveCount(moves.length);
        await expect(status(page)).toHaveText('Player 1 (Tomato) wins!');
    });
}

test('gravity fills the column from the bottom and rejects a seventh drop', async ({ page }) => {
    await bot(page).uncheck();
    await column(page, 2).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('cell', { name: 'Row 6, column 2: Player 1 (Tomato)', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Row 5, column 2: empty', exact: true })).toBeVisible();
    await play(page, [2, 2, 2, 2, 2]);
    await expect(column(page, 2)).toBeDisabled();
    await page.keyboard.press('Enter');
    await expect(pieces(page)).toHaveCount(6);
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
    await expect(column(page, 3)).toBeEnabled();
});

test('a full board is a locked draw and restart clears it', async ({ page }) => {
    await bot(page).uncheck();
    await play(page, [6, 5, 7, 1, 1, 7, 7, 2, 2, 4, 4, 5, 2, 5, 1, 2, 4, 1, 4, 4, 7,
        6, 3, 4, 7, 6, 2, 2, 5, 3, 1, 7, 1, 6, 6, 3, 5, 6, 5, 3, 3, 3]);
    await expect(status(page)).toHaveText('Draw! The board is full.');
    await expect(page.getByRole('button', { name: /Drop in column/, disabled: true })).toHaveCount(7);
    await page.getByRole('button', { name: 'Restart' }).click();
    await expect(pieces(page)).toHaveCount(0);
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
    await expect(column(page, 3)).toBeEnabled();
});

test('the bot skips a full column even when it would have been the random choice', async ({ page }) => {
    await play(page, [7, 7, 7]);
    await expect(pieces(page)).toHaveCount(6);
    await expect(column(page, 7)).toBeDisabled();
    await column(page, 1).click();
    await expect(page.getByRole('cell', { name: 'Row 6, column 6: Player 2 (Avocado)', exact: true })).toBeVisible();
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
});

test('the bot pauses before moving and locks every column while it chooses', async ({ page }) => {
    await page.clock.install({ time: new Date('2027-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2027-01-01T00:01:00Z'));
    await page.reload();
    await column(page, 1).click();
    await expect(status(page)).toHaveText('Player 2 (Avocado) is choosing a move.');
    await expect(page.getByRole('button', { name: /Drop in column/, disabled: true })).toHaveCount(7);
    await expect(pieces(page)).toHaveCount(1);
    await page.clock.runFor(399);
    await expect(pieces(page)).toHaveCount(1);
    await page.clock.runFor(1);
    await expect(pieces(page)).toHaveCount(2);
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
});

test('names update during play while characters, human side and starting player wait for restart', async ({ page }) => {
    await column(page, 1).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Player 1 name').fill('Sprout');
    await page.getByLabel('Player 1 character').selectOption('avocado');
    await page.getByLabel('Your player against the bot').selectOption('1');
    await page.getByLabel('Who moves first').selectOption('1');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.keyboard.press('Escape');
    await expect(status(page)).toHaveText("Sprout (Tomato)'s turn");
    await expect(page.getByRole('cell', { name: 'Row 6, column 1: Sprout (Tomato)', exact: true })).toBeVisible();
    await expect(page.getByText('Sprout (Tomato) - You')).toBeVisible();
    await expect(page.getByText('Character, side, and starting player changes apply to the next game.')).toBeVisible();

    await page.getByRole('button', { name: 'Restart' }).click();
    await expect(pieces(page)).toHaveCount(0);
    await expect(status(page)).toHaveText("Player 2 (Tomato)'s turn");
    await expect(page.getByText('Player 2 (Tomato) - You')).toBeVisible();
    await expect(page.getByText('Character, side, and starting player changes apply to the next game.')).toBeHidden();
    await bot(page).uncheck();
    await expect(status(page)).toHaveText("Player 2 (Tomato)'s turn");
});

test('changing who starts before the first move lets the bot open', async ({ page }) => {
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Who moves first').selectOption('1');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('cell', { name: 'Row 6, column 7: Player 2 (Avocado)', exact: true })).toBeVisible();
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
});
