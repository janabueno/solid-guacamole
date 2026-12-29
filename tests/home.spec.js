const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

test('home page links to tic-tac-toe', async ({ page }) => {
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).href);
    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await expect(page.getByRole('heading', { name: 'Tic Tac Toe' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText("Fork and Knife's turn");
});
