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
        'tic-tac-toe/game.css': 'text/css',
        'tic-tac-toe/rules.js': 'text/javascript',
        'tic-tac-toe/bot.js': 'text/javascript',
        'tic-tac-toe/game.js': 'text/javascript',
        'connect-four/index.html': 'text/html',
        'connect-four/game.css': 'text/css',
        'connect-four/rules.js': 'text/javascript',
        'connect-four/bot.js': 'text/javascript',
        'connect-four/game.js': 'text/javascript',
        'battleship/index.html': 'text/html',
        'battleship/game.css': 'text/css',
        'battleship/rules.js': 'text/javascript',
        'battleship/bot.js': 'text/javascript',
        'battleship/game.js': 'text/javascript',
        'settings.js': 'text/javascript',
        'settings.css': 'text/css',
        'game.css': 'text/css',
        'characters.js': 'text/javascript',
        'characters/tomato.png': 'image/png',
        'characters/tomato-hit.png': 'image/png',
        'characters/avocado.png': 'image/png',
        'characters/avocado-hit.png': 'image/png',
        'characters/fork-and-knife.png': 'image/png',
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
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Fork and Knife player name').fill('Fork Fan');
    await page.getByLabel('Avocado player name').fill('Guac Fan');
    await page.getByLabel('Your piece against the bot').selectOption('avocado');
    await page.getByLabel('First turn against the bot').selectOption('avocado');
    await page.getByLabel('Remember my settings').check();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await expect(page.getByText('Settings saved for this browser.')).toBeVisible();

    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Fork and Knife player name')).toHaveValue('Fork Fan');
    await expect(page.getByLabel('Avocado player name')).toHaveValue('Guac Fan');
    await expect(page.getByLabel('Your piece against the bot')).toHaveValue('avocado');
    await expect(page.getByLabel('First turn against the bot')).toHaveValue('avocado');
    await expect(page.getByLabel('Remember my settings')).toBeChecked();
    await page.getByLabel('Remember my settings').uncheck();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    expect(await context.cookies()).toEqual([]);

    await page.getByRole('link', { name: 'All games' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Avocado player name')).toHaveValue('');
    await expect(page.getByLabel('Remember my settings')).not.toBeChecked();
});

test('without consent, the chosen name and side work in the game but are not saved', async ({ page, context }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(homeUrl);
    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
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
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Avocado player name')).toHaveValue('');
});

test('dismissing settings discards unapplied changes to cookie consent', async ({ page, context }) => {
    await page.goto(homeUrl);
    const cog = page.getByRole('button', { name: 'Settings', exact: true });
    const remember = page.getByLabel('Remember my settings');
    const apply = page.getByRole('button', { name: 'Apply settings' });
    await cog.click();
    await remember.check();
    await page.keyboard.press('Escape');
    await cog.click();
    await expect(remember).not.toBeChecked();
    await page.getByLabel('Player 1 name').fill('Seedling');
    await apply.click();
    expect(await context.cookies()).toEqual([]);

    await remember.check();
    await apply.click();
    await remember.uncheck();
    await page.getByRole('button', { name: 'Close settings' }).click();
    await cog.click();
    await expect(remember).toBeChecked();
    await page.getByLabel('Player 1 name').fill('Sprout');
    await apply.click();
    await expect(page.getByText('Settings saved for this browser.')).toBeVisible();
    await page.reload();
    await cog.click();
    await expect(page.getByLabel('Player 1 name')).toHaveValue('Sprout');
});

test('a previously saved nickname stays with its original piece', async ({ page, context }) => {
    const value = encodeURIComponent(JSON.stringify({ name: 'Guac Fan', piece: 'avocado' }));
    await context.addCookies([{ name: 'solid-guacamole-settings', value, url: homeUrl }]);
    await page.goto(homeUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Avocado player name')).toHaveValue('Guac Fan');
    await expect(page.getByLabel('Your piece against the bot')).toHaveValue('avocado');
    await expect(page.getByLabel('Remember my settings')).toBeChecked();
});

test('the settings cog opens a dialog that closes with Escape and returns focus', async ({ page }) => {
    await page.goto(homeUrl);
    const cog = page.getByRole('button', { name: 'Settings', exact: true });
    await cog.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();
    await expect(cog).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(cog).toBeFocused();
    await expect(cog).toHaveAttribute('aria-expanded', 'false');

    await cog.click();
    await page.getByRole('button', { name: 'Close settings' }).click();
    await expect(dialog).toBeHidden();
    await expect(cog).toBeFocused();
});

test('character player slots are saved separately from tic-tac-toe settings', async ({ page }) => {
    await page.goto(homeUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Player 1 name').fill('Tom');
    await page.getByLabel('Player 1 character').selectOption('avocado');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('tomato');
    await page.getByLabel('Your player against the bot').selectOption('1');
    await page.getByLabel('Who moves first').selectOption('1');
    await page.getByLabel('Remember my settings').check();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await expect(page.getByText('Settings saved for this browser.')).toBeVisible();

    await page.goto(homeUrl.replace('index.html', 'tic-tac-toe/index.html'));
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 1 name')).toHaveCount(0);
    await page.getByLabel('Fork and Knife player name').fill('Fork Fan');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await expect(page.getByText('Settings saved for this browser.')).toBeVisible();

    await page.goto(homeUrl);
    await page.getByRole('link', { name: 'Connect Four' }).click();
    await expect(page.getByRole('status')).toHaveText("Player 2 (Tomato)'s turn");
    await expect(page.getByText('Tom (Avocado) - Bot')).toBeVisible();
    await page.getByRole('link', { name: 'All games' }).click();
    await page.getByRole('link', { name: 'Battleship' }).click();
    await expect(page.getByRole('status')).toContainText('Player 2 (you): place a ship');
    await page.getByRole('button', { name: 'Place fleet randomly' }).click();
    await expect(page.getByRole('group', { name: 'Your fleet' }).locator('[data-character="tomato"]')).toHaveCount(17);
    const hostedArt = await page.evaluate(() => Promise.all(Object.values(gameCharacters)
        .flatMap(({ image, explosionImage }) => [image, explosionImage].filter(Boolean))
        .map(src => new Promise(resolve => {
            const image = new Image();
            image.onload = () => resolve(`${new URL(src).pathname} ${image.naturalWidth}`);
            image.onerror = () => resolve(`${src} failed`);
            image.src = src;
        }))));
    expect(hostedArt).toEqual([
        '/solid-guacamole/characters/tomato.png 256',
        '/solid-guacamole/characters/tomato-hit.png 256',
        '/solid-guacamole/characters/avocado.png 256',
        '/solid-guacamole/characters/avocado-hit.png 256',
        '/solid-guacamole/characters/fork-and-knife.png 256',
    ]);
    await page.getByRole('link', { name: 'All games' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Fork and Knife player name')).toHaveValue('Fork Fan');
    await expect(page.getByLabel('Player 1 name')).toHaveValue('Tom');
    await expect(page.getByLabel('Player 1 character')).toHaveValue('avocado');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('tomato');
    await expect(page.getByLabel('Your player against the bot')).toHaveValue('1');
    await expect(page.getByLabel('Who moves first')).toHaveValue('1');
});

test('Fork and Knife is available for normal artwork games but prompts for a change when exploded artwork is required', async ({ page }) => {
    await page.goto(homeUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Player 1 character').selectOption('fork-and-knife');
    await page.getByLabel('Remember my settings').check();
    await page.getByRole('button', { name: 'Apply settings' }).click();

    await page.goto(homeUrl.replace('index.html', 'connect-four/index.html'));
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 1 character')).toHaveValue('fork-and-knife');
    await page.getByRole('button', { name: 'Close settings' }).click();
    await expect(page.getByText('Player 1 (Fork and Knife) - You')).toBeVisible();

    await page.goto(homeUrl.replace('index.html', 'battleship/index.html'));
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Fork and Knife cannot be used.+exploded artwork/)).toBeVisible();
    await expect(dialog.getByLabel('Player 1 character')).toHaveValue('tomato');
    await expect(dialog.getByLabel('Player 1 character').getByRole('option', { name: 'Fork and Knife (no exploded artwork)' })).toBeDisabled();
});

test('unreadable player slots fall back to defaults without losing tic-tac-toe names', async ({ page, context }) => {
    const value = encodeURIComponent(JSON.stringify({
        forkName: 'Fork Fan', avocadoName: '', piece: 'fork-and-knife', firstPiece: 'fork-and-knife',
        players: [{ name: 'Tom', character: 'tomato' }, { name: 'Avo', character: 'tomato' }], humanSlot: 0, startingSlot: 0,
    }));
    await context.addCookies([{ name: 'solid-guacamole-settings', value, url: homeUrl }]);
    await page.goto(homeUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Fork and Knife player name')).toHaveValue('Fork Fan');
    await expect(page.getByLabel('Player 1 name')).toHaveValue('');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('avocado');
});
