const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { expect, test } = require('@playwright/test');

let server;
let homeUrl;

test.beforeAll(async () => {
    const files = {
        'index.html': 'text/html',
        'tic-tac-toe/index.html': 'text/html',
        'settings.js': 'text/javascript',
        'settings.css': 'text/css',
        'tic-tac-toe/avocado.png': 'image/png',
        'tic-tac-toe/fork-and-knife.png': 'image/png',
    };
    const pages = new Map(Object.entries(files).map(([file, type]) => [
        `/solid-guacamole/${file}`,
        { type, body: readFileSync(join(__dirname, '..', 'dist', file)) },
    ]));
    server = createServer((request, response) => {
        const page = pages.get(request.url);
        if (!page) {
            response.writeHead(404).end();
            return;
        }
        response.writeHead(200, { 'Content-Type': page.type }).end(page.body);
    });
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    homeUrl = `http://127.0.0.1:${server.address().port}/solid-guacamole/index.html`;
});

test.afterAll(async () => {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test('opted-in settings travel across the site and can be forgotten from the game', async ({ page, context }) => {
    await page.goto(homeUrl);
    await page.getByText('Settings', { exact: true }).click();
    await page.getByLabel('Fork and Knife player name').fill('Fork Fan');
    await page.getByLabel('Avocado player name').fill('Guac Fan');
    await page.getByLabel('Your piece against the bot').selectOption('avocado');
    await page.getByLabel('First turn against the bot').selectOption('avocado');
    await page.getByLabel('Remember my settings').check();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await expect(page.getByText('Settings saved for this browser.')).toBeVisible();

    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await page.reload();
    await page.getByText('Settings', { exact: true }).click();
    await expect(page.getByLabel('Fork and Knife player name')).toHaveValue('Fork Fan');
    await expect(page.getByLabel('Avocado player name')).toHaveValue('Guac Fan');
    await expect(page.getByLabel('Your piece against the bot')).toHaveValue('avocado');
    await expect(page.getByLabel('First turn against the bot')).toHaveValue('avocado');
    await expect(page.getByLabel('Remember my settings')).toBeChecked();
    await page.getByLabel('Remember my settings').uncheck();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    expect(await context.cookies()).toEqual([]);

    await page.getByRole('link', { name: 'All games' }).click();
    await page.getByText('Settings', { exact: true }).click();
    await expect(page.getByLabel('Avocado player name')).toHaveValue('');
    await expect(page.getByLabel('Remember my settings')).not.toBeChecked();
});

test('without consent, the chosen name and side work in the game but are not saved', async ({ page, context }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(homeUrl);
    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await page.getByText('Settings', { exact: true }).click();
    await page.getByLabel('Avocado player name').fill('Guac Fan');
    await page.getByLabel('Your piece against the bot').selectOption('avocado');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.getByLabel('Play against bot').check();
    await expect(page.getByRole('button', { name: 'Square 1, Fork and Knife', exact: true })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText("Guac Fan's turn");
    await page.getByRole('button', { name: 'Square 5, empty', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Square 5, Avocado', exact: true })).toBeVisible();
    expect(await context.cookies()).toEqual([]);

    await page.reload();
    await page.getByText('Settings', { exact: true }).click();
    await expect(page.getByLabel('Avocado player name')).toHaveValue('');
});

test('a previously saved nickname stays with its original piece', async ({ page, context }) => {
    const value = encodeURIComponent(JSON.stringify({ name: 'Guac Fan', piece: 'avocado' }));
    await context.addCookies([{ name: 'solid-guacamole-settings', value, url: homeUrl }]);
    await page.goto(homeUrl);
    await page.getByText('Settings', { exact: true }).click();
    await expect(page.getByLabel('Avocado player name')).toHaveValue('Guac Fan');
    await expect(page.getByLabel('Your piece against the bot')).toHaveValue('avocado');
    await expect(page.getByLabel('Remember my settings')).toBeChecked();
});
