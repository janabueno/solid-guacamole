const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

test('home page links to tic-tac-toe', async ({ page }) => {
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href);
    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await expect(page.getByRole('heading', { name: 'Tic Tac Toe' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText("Fork and Knife's turn");
});

test('players can open Connect Four and return to the game list', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href);
    await page.getByRole('link', { name: 'Connect Four' }).click();
    await expect(page.getByRole('heading', { name: 'Connect Four' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Drop in column 7' })).toBeInViewport();
    await page.getByRole('link', { name: 'All games' }).click();
    await expect(page.getByRole('heading', { name: 'Solid Guacamole Games' })).toBeVisible();
});

test('players can open Dots and Boxes on a small screen and return to the game list', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href);
    await page.getByRole('link', { name: 'Dots and Boxes' }).click();
    await expect(page.getByRole('heading', { name: 'Dots and Boxes' })).toBeVisible();
    const corner = page.getByRole('button', { name: 'Vertical line, row 3, column 4' });
    await corner.scrollIntoViewIfNeeded();
    await expect(corner).toBeInViewport();
    const { width, height } = await corner.boundingBox();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    await page.getByRole('link', { name: 'All games' }).click();
    await expect(page.getByRole('heading', { name: 'Solid Guacamole Games' })).toBeVisible();
});
