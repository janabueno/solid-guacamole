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
        'characters/parsley.png': 'image/png',
        'characters/parsley-hit.png': 'image/png',
        'characters/chili-pepper.png': 'image/png',
        'characters/chili-pepper-hit.png': 'image/png',
        'characters/lime.png': 'image/png',
        'characters/lime-hit.png': 'image/png',
        'characters/red-onion.png': 'image/png',
        'characters/red-onion-hit.png': 'image/png',
        'characters/fork-and-knife.png': 'image/png',
        'characters/fork-and-knife-hit.png': 'image/png',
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
    await page.getByLabel('Player 1 name').fill('Fork Fan');
    await page.getByLabel('Player 1 character').selectOption('fork-and-knife');
    await page.getByLabel('Player 2 name').fill('Guac Fan');
    await page.getByLabel('Your player against the bot').selectOption('1');
    await page.getByLabel('Who moves first').selectOption('1');
    await page.getByLabel('Remember my settings').check();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await expect(page.getByText('Settings saved for this browser.')).toBeVisible();

    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 1 name')).toHaveValue('Fork Fan');
    await expect(page.getByLabel('Player 1 character')).toHaveValue('fork-and-knife');
    await expect(page.getByLabel('Player 2 name')).toHaveValue('Guac Fan');
    await expect(page.getByLabel('Your player against the bot')).toHaveValue('1');
    await expect(page.getByLabel('Who moves first')).toHaveValue('1');
    await expect(page.getByLabel('Remember my settings')).toBeChecked();
    await page.getByLabel('Remember my settings').uncheck();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    expect(await context.cookies()).toEqual([]);

    await page.getByRole('link', { name: 'All games' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 2 name')).toHaveValue('');
    await expect(page.getByLabel('Remember my settings')).not.toBeChecked();
});

test('without consent, the chosen name and side work in the game but are not saved', async ({ page, context }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto(homeUrl);
    await page.getByRole('link', { name: 'Tic Tac Toe' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Player 2 name').fill('Guac Fan');
    await page.getByLabel('Your player against the bot').selectOption('1');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.getByLabel('Play against bot').check();
    await expect(page.getByRole('button', { name: 'Square 1, Tomato', exact: true })).toBeVisible();
    await expect(page.getByRole('status')).toHaveText("Guac Fan's turn");
    await page.getByRole('button', { name: 'Square 5, empty', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Square 5, Avocado', exact: true })).toBeVisible();
    expect(await context.cookies()).toEqual([]);

    await page.reload();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 2 name')).toHaveValue('');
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
    await expect(page.getByLabel('Player 2 name')).toHaveValue('Guac Fan');
    await expect(page.getByLabel('Player 1 character')).toHaveValue('fork-and-knife');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('avocado');
    await expect(page.getByLabel('Your player against the bot')).toHaveValue('1');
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

test('shared character player slots apply to tic-tac-toe and the other games', async ({ page }) => {
    await page.goto(homeUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByLabel('Player 1 name').fill('Tom');
    await page.getByLabel('Player 1 character').selectOption('parsley');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('avocado');
    await page.getByLabel('Your player against the bot').selectOption('1');
    await page.getByLabel('Who moves first').selectOption('1');
    await page.getByLabel('Remember my settings').check();
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await expect(page.getByText('Settings saved for this browser.')).toBeVisible();

    await page.goto(homeUrl.replace('index.html', 'tic-tac-toe/index.html'));
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 1 name')).toHaveValue('Tom');
    await expect(page.getByLabel('Player 1 character')).toHaveValue('parsley');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('avocado');
    await page.getByRole('button', { name: 'Close settings' }).click();
    await expect(page.getByRole('status')).toHaveText("Player 2's turn");
    await page.getByRole('button', { name: 'Square 5, empty' }).click();
    await expect(page.getByRole('button', { name: 'Square 5, Avocado' })).toBeVisible();

    await page.goto(homeUrl);
    await page.getByRole('link', { name: 'Connect Four' }).click();
    await expect(page.getByRole('status')).toHaveText("Player 2 (Avocado)'s turn");
    await expect(page.getByText('Tom (Parsley) - Bot')).toBeVisible();
    await page.getByRole('link', { name: 'All games' }).click();
    await page.getByRole('link', { name: 'Battleship' }).click();
    await expect(page.getByRole('status')).toContainText('Player 2 (you): place a ship');
    await page.getByRole('button', { name: 'Place fleet randomly' }).click();
    await expect(page.getByRole('group', { name: 'Your fleet' }).locator('[data-character="avocado"]')).toHaveCount(17);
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
        '/solid-guacamole/characters/parsley.png 256',
        '/solid-guacamole/characters/parsley-hit.png 256',
        '/solid-guacamole/characters/chili-pepper.png 256',
        '/solid-guacamole/characters/chili-pepper-hit.png 256',
        '/solid-guacamole/characters/lime.png 256',
        '/solid-guacamole/characters/lime-hit.png 256',
        '/solid-guacamole/characters/red-onion.png 256',
        '/solid-guacamole/characters/red-onion-hit.png 256',
        '/solid-guacamole/characters/fork-and-knife.png 256',
        '/solid-guacamole/characters/fork-and-knife-hit.png 256',
    ]);
    await page.getByRole('link', { name: 'All games' }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 1 name')).toHaveValue('Tom');
    await expect(page.getByLabel('Player 1 character')).toHaveValue('parsley');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('avocado');
    await expect(page.getByLabel('Your player against the bot')).toHaveValue('1');
    await expect(page.getByLabel('Who moves first')).toHaveValue('1');
});

test('every offered character has normal and exploded artwork in every character game', async ({ page }) => {
    await page.goto(homeUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const expected = ['tomato', 'avocado', 'parsley', 'chili-pepper', 'lime', 'red-onion', 'fork-and-knife'];
    await expect(page.getByLabel('Player 1 character').getByRole('option')).toHaveCount(expected.length);
    expect(await page.getByLabel('Player 1 character').locator('option').evaluateAll(options =>
        options.map(option => option.value))).toEqual(expected);

    await page.goto(homeUrl.replace('index.html', 'battleship/index.html'));
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const options = page.getByLabel('Player 1 character').locator('option');
    await expect(options).toHaveCount(expected.length);
    expect(await options.evaluateAll(entries => entries.map(option => ({
        value: option.value,
        disabled: option.disabled,
    })))).toEqual(expected.map(value => ({ value, disabled: false })));
    expect(await page.evaluate(() => Object.keys(gameCharacters).every(id =>
        characterSupports(id, 'normal') && characterSupports(id, 'exploded')))).toBe(true);
    await page.getByLabel('Player 1 character').selectOption('fork-and-knife');
    await page.getByRole('button', { name: 'Apply settings' }).click();
    await page.getByRole('button', { name: 'Close settings' }).click();
    await page.getByRole('button', { name: 'Place fleet randomly' }).click();
    await expect(page.getByRole('group', { name: 'Your fleet' }).locator('[data-character="fork-and-knife"]')).toHaveCount(17);
});

test('unreadable player slots fall back to shared defaults', async ({ page, context }) => {
    const value = encodeURIComponent(JSON.stringify({
        players: [{ name: 'Tom', character: 'tomato' }, { name: 'Avo', character: 'tomato' }], humanSlot: 0, startingSlot: 0,
    }));
    await context.addCookies([{ name: 'solid-guacamole-settings', value, url: homeUrl }]);
    await page.goto(homeUrl);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByLabel('Player 1 name')).toHaveValue('');
    await expect(page.getByLabel('Player 1 character')).toHaveValue('tomato');
    await expect(page.getByLabel('Player 2 character')).toHaveValue('avocado');
});
