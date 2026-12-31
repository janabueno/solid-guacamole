(() => {
    const { size, mineCount, newGame, toggleFlag, reveal } = minesweeper;
    const board = document.querySelector('.board');
    const player = document.querySelector('#player');
    const status = document.querySelector('#game-status');
    const flagMode = document.querySelector('#flag-mode');
    const flagCount = document.querySelector('#flag-count');
    let game = newGame();

    board.style.setProperty('--size', size);
    const buttons = game.cells.map((_, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.addEventListener('click', () => {
            if (flagMode.checked) toggleFlag(game, index);
            else reveal(game, index);
            renderBoard();
        });
        board.append(button);
        return button;
    });

    function character() {
        return playerSettings.current.players[0].character;
    }

    function renderPlayer() {
        const name = playerSettings.playerName(0);
        const portrait = renderCharacter(character(), { exploded: game.result === 'lost' });
        player.replaceChildren(portrait, `${name} (${gameCharacters[character()].label})`);
        renderStatus();
    }

    function renderStatus() {
        const name = playerSettings.playerName(0);
        const remaining = size * size - mineCount - game.revealedSafe;
        const message = game.result === 'won' ? `${name} cleared the board!`
            : game.result === 'lost' ? `${name} hit a mine. Game over.`
            : !game.generated ? 'Your first reveal is safe.'
            : `${remaining} safe ${remaining === 1 ? 'cell' : 'cells'} left.`;
        if (status.textContent !== message) status.textContent = message;
    }

    function renderBoard() {
        const flags = game.cells.filter(cell => cell.flagged).length;
        flagCount.textContent = `${flags} ${flags === 1 ? 'flag' : 'flags'} / ${mineCount} mines`;
        buttons.forEach((button, index) => {
            const cell = game.cells[index];
            const row = Math.floor(index / size) + 1;
            const column = index % size + 1;
            let state = 'hidden';
            let label = state;
            let symbol = '';
            const exploded = index === game.explodedIndex;
            if (game.result === 'lost' && cell.mine) {
                state = 'mine';
                label = exploded ? 'mine, exploded' : cell.flagged ? 'mine, flagged' : state;
                symbol = exploded ? '' : '*';
            } else if (cell.flagged) {
                state = 'flagged';
                label = state;
                symbol = '\u2691';
            } else if (cell.revealed) {
                state = 'revealed';
                label = `revealed, ${cell.adjacent} neighboring ${cell.adjacent === 1 ? 'mine' : 'mines'}`;
                if (cell.adjacent > 0) symbol = String(cell.adjacent);
            }
            button.dataset.state = state;
            button.textContent = symbol;
            if (exploded) button.append(renderCharacter(character(), { exploded: true }));
            button.setAttribute('aria-label', `Row ${row}, column ${column}: ${label}`);
            button.setAttribute('aria-disabled', Boolean(game.result || cell.revealed || (cell.flagged && !flagMode.checked)));
            button.tabIndex = cell.revealed || game.result ? -1 : 0;
        });
        renderPlayer();
    }

    flagMode.addEventListener('change', renderBoard);
    document.querySelector('#restart').addEventListener('click', () => {
        game = newGame();
        flagMode.checked = false;
        renderBoard();
    });
    document.addEventListener('playersettingschange', renderPlayer);
    renderPlayer();
    renderBoard();
})();
