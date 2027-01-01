const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const gameUrl = pathToFileURL(path.join(__dirname, '..', 'dist', 'dots-and-boxes', 'index.html')).href;
const botDelay = 400;
const line = (page, orientation, row, column) =>
    page.getByRole('button', { name: `${orientation} line, row ${row}, column ${column}`, exact: true });
const allLines = (page, disabled) => page.getByRole('button', { name: /line, row \d, column \d$/, disabled });
const box = (page, row, column, owner) =>
    page.getByRole('img', { name: `Box row ${row}, column ${column}: ${owner}`, exact: true });
const status = page => page.getByRole('status');
const bot = page => page.getByRole('checkbox', { name: 'Play against bot' });

// Moves are [orientation initial, row, column] using the 1-based numbers in the line labels.
async function play(page, moves) {
    for (const [orientation, row, column] of moves) {
        await line(page, orientation === 'H' ? 'Horizontal' : 'Vertical', row, column).click();
    }
}

async function openSettings(page) {
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
}

async function applySettings(page) {
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.keyboard.press('Escape');
}

test.beforeEach(async ({ page }) => {
    await page.clock.install();
    // The bot always picks the first legal line: horizontal lines row by row, then vertical lines.
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(gameUrl);
});

test('local players alternate and a drawn line cannot be drawn again', async ({ page }) => {
    await bot(page).uncheck();
    await expect(allLines(page, false)).toHaveCount(24);
    await line(page, 'Horizontal', 1, 1).click();
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");
    await expect(line(page, 'Horizontal', 1, 1)).toBeDisabled();
    await line(page, 'Horizontal', 1, 1).focus();
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");
    await expect(allLines(page, true)).toHaveCount(1);
    await line(page, 'Vertical', 3, 4).focus();
    await page.keyboard.press('Space');
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
    await expect(allLines(page, true)).toHaveCount(2);
    await expect(line(page, 'Horizontal', 1, 1)).toHaveAttribute('data-character', 'tomato');
    await expect(line(page, 'Vertical', 3, 4)).toHaveAttribute('data-character', 'avocado');
});

test('closing one box scores it and grants another turn', async ({ page }) => {
    await bot(page).uncheck();
    await play(page, [['H', 1, 1], ['H', 2, 1], ['V', 1, 1], ['V', 1, 2]]);
    await expect(status(page)).toHaveText('Player 2 (Avocado) claimed 1 box and goes again.');
    await expect(box(page, 1, 1, 'Player 2 (Avocado)')).toBeVisible();
    await expect(box(page, 1, 1, 'Player 2 (Avocado)').getByText('P2')).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'Player 2 (Avocado)' })).toHaveText('Player 2 (Avocado): 1 box');
    await expect(page.getByRole('listitem').filter({ hasText: 'Player 1 (Tomato)' })).toHaveText('Player 1 (Tomato): 0 boxes');
    await line(page, 'Horizontal', 1, 2).click();
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
});

test('a line shared by two boxes claims both and grants one more turn', async ({ page }) => {
    await bot(page).uncheck();
    await play(page, [['H', 1, 1], ['H', 2, 1], ['V', 1, 1], ['H', 1, 2], ['H', 2, 2], ['V', 1, 3]]);
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
    await line(page, 'Vertical', 1, 2).click();
    await expect(status(page)).toHaveText('Player 1 (Tomato) claimed 2 boxes and goes again.');
    await expect(box(page, 1, 1, 'Player 1 (Tomato)')).toBeVisible();
    await expect(box(page, 1, 2, 'Player 1 (Tomato)')).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'Player 1 (Tomato)' })).toHaveText('Player 1 (Tomato): 2 boxes');
    await line(page, 'Horizontal', 4, 3).click();
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");
});

test('the player with the most boxes wins, the board locks, and restart clears it', async ({ page }) => {
    await bot(page).uncheck();
    const horizontal = [1, 2, 3, 4].flatMap(row => [1, 2, 3].map(column => ['H', row, column]));
    const vertical = [1, 2, 3].flatMap(row => [1, 2, 3, 4].map(column => ['V', row, column]));
    await play(page, [...horizontal, ...vertical.slice(0, -1)]);
    await expect(status(page)).toHaveText('Player 2 (Avocado) claimed 1 box and goes again.');
    await line(page, 'Vertical', 3, 4).click();
    await expect(status(page)).toHaveText('Player 2 (Avocado) wins with 6 boxes!');
    await expect(page.getByRole('listitem').filter({ hasText: 'Player 1 (Tomato)' })).toHaveText('Player 1 (Tomato): 3 boxes');
    await expect(page.getByRole('img', { name: /: empty$/ })).toHaveCount(0);
    await expect(allLines(page, true)).toHaveCount(24);
    await line(page, 'Vertical', 3, 4).focus();
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Player 2 (Avocado) wins with 6 boxes!');

    await page.getByRole('button', { name: 'Restart' }).click();
    await expect(allLines(page, false)).toHaveCount(24);
    await expect(page.getByRole('img', { name: /: empty$/ })).toHaveCount(9);
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
});

test('the bot draws legal lines, takes bonus turns, and locks input while it plays', async ({ page }) => {
    await line(page, 'Vertical', 1, 1).click();
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");
    await expect(allLines(page, true)).toHaveCount(24);
    await line(page, 'Vertical', 1, 2).click({ force: true });
    await page.clock.runFor(botDelay);
    await expect(line(page, 'Horizontal', 1, 1)).toBeDisabled();
    await expect(line(page, 'Vertical', 1, 2)).toBeEnabled();
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");

    for (const [human, botLine] of [[['V', 1, 2], ['Horizontal', 1, 2]], [['V', 3, 4], ['Horizontal', 1, 3]]]) {
        await play(page, [human]);
        await page.clock.runFor(botDelay);
        await expect(line(page, ...botLine)).toBeDisabled();
        await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
    }

    // The bot's next first-legal line closes the top-left box, so it plays twice.
    await play(page, [['V', 3, 1]]);
    await page.clock.runFor(botDelay);
    await expect(box(page, 1, 1, 'Player 2 (Avocado)')).toBeVisible();
    await expect(status(page)).toHaveText('Player 2 (Avocado) claimed 1 box and goes again.');
    await page.clock.runFor(botDelay);
    await expect(line(page, 'Horizontal', 2, 2)).toBeDisabled();
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
    await expect(allLines(page, true)).toHaveCount(9);
    await expect(page.getByRole('listitem').filter({ hasText: 'Bot' })).toHaveText('Player 2 (Avocado) - Bot: 1 box');
});

test('every bot move draws exactly one new line and highlights it as the latest move', async ({ page }) => {
    await page.evaluate(() => {
        let seed = 7;
        Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    const drawn = page.locator('.line.drawn');
    const latest = page.locator('.line.last');
    let total = 0;
    while (total < 24) {
        const open = allLines(page, false);
        if (await open.count()) {
            await open.first().click();
        } else {
            await page.clock.runFor(botDelay);
        }
        total++;
        await expect(drawn).toHaveCount(total);
        await expect(latest).toHaveCount(1);
        await expect(latest).toHaveClass(/drawn/);
    }
    await expect(status(page)).toHaveText(/wins|Tie/);
    await page.getByRole('button', { name: 'Restart' }).click();
    await expect(latest).toHaveCount(0);
});

test('restarting or switching modes cancels a pending bot move', async ({ page }) => {
    await openSettings(page);
    await page.getByLabel('Who moves first').selectOption('1');
    await applySettings(page);
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");
    await page.clock.runFor(botDelay / 2);
    await page.getByRole('button', { name: 'Restart' }).click();
    await page.clock.runFor(botDelay / 2);
    await expect(allLines(page, false)).toHaveCount(0);
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");
    await page.clock.runFor(botDelay / 2);
    await expect(status(page)).toHaveText("Player 1 (Tomato)'s turn");
    await expect(allLines(page, false)).toHaveCount(23);
    await expect(line(page, 'Horizontal', 1, 1)).toBeDisabled();

    await page.getByRole('button', { name: 'Restart' }).click();
    await bot(page).uncheck();
    await page.clock.runFor(botDelay * 3);
    await expect(allLines(page, false)).toHaveCount(24);
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");
});

test('names update during play while characters, human side and starting player wait for restart', async ({ page }) => {
    await line(page, 'Horizontal', 1, 1).click();
    await page.clock.runFor(botDelay);
    await openSettings(page);
    await page.getByLabel('Player 1 name').fill('Sprout');
    await page.getByLabel('Player 1 character').selectOption('avocado');
    await page.getByLabel('Your player against the bot').selectOption('1');
    await page.getByLabel('Who moves first').selectOption('1');
    await applySettings(page);
    await expect(status(page)).toHaveText("Sprout (Tomato)'s turn");
    await expect(page.getByText('Sprout (Tomato) - You: 0 boxes')).toBeVisible();
    await expect(page.getByText('Character, side, and starting player changes apply to the next game.')).toBeVisible();
    await line(page, 'Horizontal', 4, 3).click();
    await expect(status(page)).toHaveText("Player 2 (Avocado)'s turn");

    await page.getByRole('button', { name: 'Restart' }).click();
    await expect(allLines(page, false)).toHaveCount(24);
    await expect(status(page)).toHaveText("Player 2 (Tomato)'s turn");
    await expect(page.getByText('Player 2 (Tomato) - You: 0 boxes')).toBeVisible();
    await expect(page.getByText('Sprout (Avocado) - Bot: 0 boxes')).toBeVisible();
    await expect(page.getByText('Character, side, and starting player changes apply to the next game.')).toBeHidden();
    await line(page, 'Vertical', 1, 1).click();
    await page.clock.runFor(botDelay);
    await expect(line(page, 'Horizontal', 1, 1)).toBeDisabled();
    await expect(status(page)).toHaveText("Player 2 (Tomato)'s turn");
});
