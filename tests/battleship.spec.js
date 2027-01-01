const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const home = pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href;
const game = pathToFileURL(path.join(__dirname, '..', 'dist', 'battleship', 'index.html')).href;
const botDelay = 400;
const status = page => page.getByRole('status');
const fleet = page => page.getByRole('group', { name: 'Your fleet' });
const waters = page => page.getByRole('group', { name: 'Target waters' });
const square = (board, label) => board.getByRole('button', { name: label, exact: true });
const cell = (board, label) => board.locator('.square', { hasText: new RegExp(`^${label}$`) });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function randomize(page) {
    await button(page, 'Place fleet randomly').click();
    await expect(fleet(page).locator('img')).toHaveCount(17);
    await button(page, 'Ready').click();
}

async function expectArt(image, file) {
    await expect(image).toHaveAttribute('src', new RegExp(`/characters/${file}$`));
    await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth)).toBe(256);
}

async function openWithClock(page) {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
    await page.goto(game);
}

test('manual placement rejects overlaps and overflow, accepts adjacent vertical ships, and works by keyboard on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(home);
    await page.getByRole('link', { name: 'Battleship' }).click();
    await expect(page.getByRole('heading', { name: 'Battleship' })).toBeVisible();
    const corner = square(fleet(page), 'J10, place ship');
    await corner.scrollIntoViewIfNeeded();
    await expect(corner).toBeInViewport();
    const { width, height } = await corner.boundingBox();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    await corner.click();
    await expect(status(page)).toContainText('Ship does not fit');
    await expect(fleet(page).locator('img')).toHaveCount(0);

    await square(fleet(page), 'A1, place ship').press('Enter');
    await expect(status(page)).toContainText('length 4');
    await expect(square(fleet(page), 'A5, ship')).toBeVisible();
    await square(fleet(page), 'A1, ship').press('ArrowRight');
    const overlap = square(fleet(page), 'A2, ship');
    await expect(overlap).toBeFocused();
    await overlap.press('Space');
    await expect(status(page)).toContainText('Ship does not fit');
    await expect(fleet(page).locator('img')).toHaveCount(5);

    await page.getByLabel('Orientation').selectOption('vertical');
    await square(fleet(page), 'H1, place ship').click();
    await expect(status(page)).toContainText('Ship does not fit');
    await square(fleet(page), 'B1, place ship').click();
    await expect(square(fleet(page), 'E1, ship')).toBeVisible();
    await expect(square(fleet(page), 'B2, place ship')).toBeVisible();
    await expect(fleet(page).locator('img[data-character="tomato"]')).toHaveCount(9);
    await expect(button(page, 'Ready')).toBeDisabled();
    await page.getByRole('link', { name: 'All games' }).click();
    await expect(page.getByRole('heading', { name: 'Solid Guacamole Games' })).toBeVisible();
});

test('hot-seat setup and turns remove private boards, with hits and misses both passing the turn', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(game);
    await page.getByLabel('Play against bot').uncheck();
    await randomize(page);
    const reveal = button(page, 'Open my view');
    const boards = page.locator('#boards');
    await expect(status(page)).toContainText('Hand off to Player 2 to place ships');
    await expect(reveal).toBeFocused();
    await expect(boards).toBeEmpty();
    await reveal.click();
    await expect(fleet(page).locator('img')).toHaveCount(0);
    await expect(waters(page)).toHaveCount(0);
    await randomize(page);
    await expect(status(page)).toContainText('Hand off to Player 1 to fire');
    await expect(boards).toBeEmpty();
    await reveal.click();
    await expect(fleet(page).locator('[data-character="tomato"]')).toHaveCount(17);
    await expect(boards.locator('[data-character="avocado"]')).toHaveCount(0);
    await expect(waters(page).getByRole('button', { name: /^[A-J]\d+, fire$/ })).toHaveCount(100);
    await expect(waters(page).locator('.square.fire, .square.ship, [data-character], .marker')).toHaveCount(0);
    await square(waters(page), 'A1, fire').click();
    await expect(status(page)).toContainText('Hand off to Player 2 to fire');
    await expect(status(page)).toContainText('Player 1 fired at A1: hit.');
    await expect(boards).toBeEmpty();
    await reveal.click();
    await expect(fleet(page).locator('[data-character="avocado"]')).toHaveCount(17);
    await expectArt(cell(fleet(page), 'A1, hit').locator('img'), 'avocado-hit.png');
    await expectArt(cell(fleet(page), 'A2, ship').locator('img'), 'avocado.png');
    await expect(fleet(page).locator('img.exploded')).toHaveCount(1);
    await expect(boards.locator('[data-character="tomato"]')).toHaveCount(0);
    await square(waters(page), 'J10, fire').click();
    await expect(status(page)).toContainText('Player 2 fired at J10: miss.');
    await expect(boards).toBeEmpty();
    await reveal.click();
    await expect(square(waters(page), 'A1, hit')).toBeDisabled();
    await expectArt(square(waters(page), 'A1, hit').locator('img[data-character="avocado"]'), 'avocado-hit.png');
    await expect(waters(page).locator('img, [data-character]')).toHaveCount(1);
    await expect(waters(page).getByRole('button', { name: /, ship$/ })).toHaveCount(0);
    await expect(square(waters(page), 'A2, fire')).toBeVisible();
});

test('a deterministic bot fires only at fresh squares; sinking the final ship locks the game', async ({ page }) => {
    await openWithClock(page);
    await randomize(page);
    await expect(page.locator('#placement')).toBeHidden();
    const target = waters(page);
    const targetTop = await target.evaluate(element => element.getBoundingClientRect().top + scrollY);
    await square(target, 'J10, fire').click();
    await expect(status(page)).toContainText('Player 1 (you) fired at J10: miss.');
    await expect(status(page)).toContainText('Player 2 (bot) is choosing a target.');
    expect(await target.evaluate(element => element.getBoundingClientRect().top + scrollY)).toBeCloseTo(targetTop, 0);
    await expect(square(target, 'A1, fire')).toBeDisabled();
    await expect(square(target, 'A2, fire')).toHaveCSS('filter', 'none');
    await page.clock.runFor(botDelay);
    await expect(status(page)).toContainText('Player 2 (bot) fired at A1: hit.');
    await expectArt(cell(fleet(page), 'A1, hit').locator('img'), 'tomato-hit.png');
    await expectArt(cell(fleet(page), 'A2, ship').locator('img'), 'tomato.png');
    await expect(target.locator('img, [data-character]')).toHaveCount(0);
    await square(target, 'J10, miss').press('Enter');
    await expect(status(page)).toContainText('Player 1 (you): choose a target.');

    const botShips = [
        ['A1', 'A2', 'A3', 'A4', 'A5'],
        ['A6', 'A7', 'A8', 'A9'],
        ['A10', 'B10', 'C10'],
        ['B1', 'B2', 'B3'],
        ['B4', 'B5'],
    ];
    for (const coordinate of botShips.flat()) {
        await square(target, `${coordinate}, fire`).click();
        if (coordinate === 'A5') await expect(status(page)).toContainText('A5: ship sunk!');
        await page.clock.runFor(botDelay);
    }
    await expect(status(page)).toContainText('Player 1 (you) wins!');
    await expect(status(page)).toContainText('B5: last ship sunk!');
    await expect(fleet(page).locator('.square.hit, .square.miss')).toHaveCount(17);
    await expect(target.locator('img.exploded[data-character="avocado"]')).toHaveCount(17);
    await expect(target.locator('.square:not(.hit) img, .square:not(.hit) [data-character]')).toHaveCount(0);
    await expectArt(square(target, 'B5, hit').locator('img'), 'avocado-hit.png');
    await expect(square(target, 'J9, fire')).toBeDisabled();
});

test('names apply immediately, side and characters latch, and resetting cancels queued bot moves', async ({ page }) => {
    await openWithClock(page);
    await button(page, 'Place fleet randomly').click();
    await button(page, 'Settings').click();
    await page.getByLabel('Player 1 name').fill('Seedling');
    await page.getByLabel('Player 1 character').selectOption('avocado');
    await page.getByLabel('Your player against the bot').selectOption('1');
    await page.getByLabel('Who moves first').selectOption('1');
    await button(page, 'Apply settings').click();
    await button(page, 'Close settings').click();
    await expect(status(page)).toContainText('Seedling (you): fleet placed');
    await expect(page.getByText('Character, side, and starting player changes apply to the next game.')).toBeVisible();
    await expect(fleet(page).locator('[data-character="tomato"]')).toHaveCount(17);
    await button(page, 'Ready').click();
    await expect(status(page)).toContainText('Seedling (you): choose a target.');
    await square(waters(page), 'A1, fire').click();
    await expect(status(page)).toContainText('is choosing a target.');
    await button(page, 'Restart').click();
    await randomize(page);
    await page.clock.runFor(botDelay);
    await expect(status(page)).toHaveText('Player 2 (you): choose a target.');
    await expect(fleet(page).locator('[data-character="tomato"]')).toHaveCount(17);
    await expect(fleet(page).locator('.marker')).toHaveCount(0);

    await square(waters(page), 'A1, fire').click();
    await page.getByLabel('Play against bot').uncheck();
    await page.clock.runFor(botDelay);
    await expect(status(page)).toContainText('Player 2: place a ship of length 5');
    await expect(fleet(page).locator('img, .marker')).toHaveCount(0);
    await expect(waters(page)).toHaveCount(0);

    await page.getByLabel('Play against bot').check();
    await button(page, 'Settings').click();
    await page.getByLabel('Who moves first').selectOption('0');
    await button(page, 'Apply settings').click();
    await button(page, 'Close settings').click();
    await randomize(page);
    await expect(status(page)).toContainText('Seedling (bot) is choosing a target.');
    await page.clock.runFor(botDelay);
    await expect(status(page)).toContainText('Seedling (bot) fired at A1: hit.');
    await expect(status(page)).toContainText('Player 2 (you): choose a target.');
});
