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

test.beforeEach(async ({ page }) => {
    await page.goto(gameUrl);
});

test('players alternate and cannot overwrite a move', async ({ page }) => {
    const status = page.getByRole('status');
    await expect(status).toHaveText("X's turn");
    await play(page, 1, 1);
    await expect(square(page, 1)).toHaveText('X');
    await expect(status).toHaveText("O's turn");
    await play(page, 5);
    await expect(square(page, 5)).toHaveText('O');
    await expect(status).toHaveText("X's turn");
});

test('a win ends the game', async ({ page }) => {
    await play(page, 1, 2, 3, 5, 4, 8);
    await expect(page.getByRole('status')).toHaveText('O wins!');
    await play(page, 7);
    await expect(square(page, 7)).toBeEmpty();
    await expect(page.getByRole('status')).toHaveText('O wins!');
});

test('a winning move on a full board is not a draw', async ({ page }) => {
    await play(page, 1, 2, 3, 4, 8, 6, 7, 9, 5);
    await expect(page.getByRole('status')).toHaveText('X wins!');
});

test('a full board with no winner is a draw', async ({ page }) => {
    await play(page, 1, 2, 3, 5, 4, 6, 8, 7, 9);
    await expect(page.getByRole('status')).toHaveText("It's a draw!");
});

test('restart clears a finished board and lets X play again', async ({ page }) => {
    await play(page, 1, 4, 2, 5, 9, 6);
    await expect(page.getByRole('status')).toHaveText('O wins!');
    await page.getByRole('button', { name: 'Restart' }).click();
    for (let number = 1; number <= 9; number++) {
        const emptySquare = page.getByRole('button', { name: `Square ${number}, empty` });
        await expect(emptySquare).toBeEmpty();
    }
    await expect(page.getByRole('status')).toHaveText("X's turn");
    await play(page, 5);
    await expect(square(page, 5)).toHaveText('X');
});
