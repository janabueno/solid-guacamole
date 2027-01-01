const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const pageUrl = (...parts) => pathToFileURL(path.join(__dirname, '..', 'dist', ...parts)).href;
const cell = (page, row, column, state = 'hidden') =>
    page.getByRole('button', { name: `Row ${row}, column ${column}: ${state}`, exact: true });
const status = page => page.getByRole('status');
const flagMode = page => page.getByRole('checkbox', { name: 'Flag mode' });
const board = page => page.getByRole('group', { name: 'Minesweeper board' });

test.beforeEach(async ({ page }) => {
    // Plant mines in the earliest row-major cells other than the first reveal.
    await page.addInitScript(() => { Math.random = () => 0; });
});

test('flags do not consume the safe first reveal, and restart grants it again after a loss', async ({ page }) => {
    await page.goto(pageUrl('minesweeper', 'index.html'));
    await flagMode(page).check();
    await cell(page, 9, 9).click();
    await expect(status(page)).toHaveText('Your first reveal is safe.');
    await flagMode(page).uncheck();

    await cell(page, 1, 1).focus();
    await page.keyboard.press('Enter');
    await expect(cell(page, 1, 1, 'revealed, 3 neighboring mines')).toHaveText('3');
    await cell(page, 1, 2).click();
    await expect(status(page)).toHaveText('Player 1 hit a mine. Game over.');
    await expect(board(page).getByRole('button', { name: /: mine/ })).toHaveCount(10);
    const explosion = cell(page, 1, 2, 'mine, exploded').locator('img');
    await expect(explosion).toHaveAttribute('src', /\/characters\/tomato-hit\.png$/);
    await expect.poll(() => explosion.evaluate(image => image.complete && image.naturalWidth)).toBe(256);
    await expect(board(page).locator('img')).toHaveCount(1);
    await expect(page.locator('#player img')).toHaveAttribute('src', /\/characters\/tomato-hit\.png$/);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Your character').selectOption('red-onion');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.keyboard.press('Escape');
    for (const image of [explosion, page.locator('#player img')]) {
        await expect(image).toHaveAttribute('src', /\/characters\/red-onion-hit\.png$/);
        await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth)).toBe(256);
    }
    await expect(board(page).getByRole('button', { disabled: false })).toHaveCount(0);
    await flagMode(page).check();
    await cell(page, 9, 8).focus();
    await page.keyboard.press('Space');
    await expect(cell(page, 9, 8)).toBeVisible();

    await page.getByRole('button', { name: 'Restart' }).click();
    await expect(flagMode(page)).not.toBeChecked();
    await expect(board(page).getByRole('button', { name: /: hidden$/ })).toHaveCount(81);
    await expect(page.getByText('0 flags / 10 mines')).toBeVisible();
    await expect(board(page).locator('img')).toHaveCount(0);
    await expect(page.locator('#player img')).toHaveAttribute('src', /\/characters\/red-onion\.png$/);
    await cell(page, 1, 2).click();
    await expect(cell(page, 1, 2, 'revealed, 4 neighboring mines')).toHaveText('4');
});

test('flood reveal opens numbered boundaries but skips a flagged safe cell', async ({ page }) => {
    await page.goto(pageUrl('minesweeper', 'index.html'));
    await flagMode(page).check();
    await cell(page, 9, 8).click();
    await expect(page.getByText('1 flag / 10 mines')).toBeVisible();
    await flagMode(page).uncheck();
    const flagged = cell(page, 9, 8, 'flagged');
    await expect(flagged).toBeDisabled();
    await flagged.focus();
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Your first reveal is safe.');

    await cell(page, 9, 9).click();
    await expect(cell(page, 9, 9, 'revealed, 0 neighboring mines')).toBeVisible();
    await expect(cell(page, 2, 2, 'revealed, 4 neighboring mines')).toHaveText('4');
    await expect(flagged).toBeVisible();
    await expect(status(page)).toHaveText('1 safe cell left.');
    await flagMode(page).check();
    await flagged.click();
    await flagMode(page).uncheck();
    await cell(page, 9, 8).click();
    await expect(status(page)).toHaveText('Player 1 cleared the board!');
    await expect(board(page).getByRole('button', { name: /: revealed,/ })).toHaveCount(71);
    await expect(board(page).getByRole('button', { disabled: false })).toHaveCount(0);
});

test('ten placed flags do not win without revealing safe cells', async ({ page }) => {
    await page.goto(pageUrl('minesweeper', 'index.html'));
    await flagMode(page).check();
    for (let column = 1; column <= 9; column++) await cell(page, 1, column).click();
    await cell(page, 2, 1).click();
    await expect(page.getByText('10 flags / 10 mines')).toBeVisible();
    await expect(status(page)).toHaveText('Your first reveal is safe.');
    await flagMode(page).uncheck();
    await cell(page, 2, 2).click();
    await expect(status(page)).toHaveText('70 safe cells left.');
});

test('the game fits at 320px, offers only solo settings, and links back home', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(pageUrl('index.html'));
    await page.getByRole('link', { name: 'Minesweeper' }).click();
    await expect(page.getByRole('heading', { name: 'Minesweeper' })).toBeVisible();
    const corner = cell(page, 9, 9);
    await corner.scrollIntoViewIfNeeded();
    await expect(corner).toBeInViewport();
    const { width, height } = await corner.boundingBox();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await corner.click();

    const settings = page.getByRole('button', { name: 'Settings', exact: true });
    await settings.scrollIntoViewIfNeeded();
    await expect(settings).toBeInViewport();
    await settings.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await expect(dialog.getByRole('textbox')).toHaveCount(1);
    await expect(dialog.getByRole('combobox')).toHaveCount(1);
    await dialog.getByLabel('Your name (optional)').fill('Sprout');
    await dialog.getByLabel('Your character').selectOption('avocado');
    await dialog.getByRole('button', { name: 'Apply settings' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Sprout (Avocado)')).toBeVisible();
    await expect(status(page)).toHaveText('Sprout cleared the board!');

    await page.getByRole('link', { name: 'All games' }).click();
    await expect(page.getByRole('heading', { name: 'Solid Guacamole Games' })).toBeVisible();
});
