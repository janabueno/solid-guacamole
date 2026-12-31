(() => {
    const board = document.querySelector('.board');
    const bot = document.querySelector('#game-bot');
    const status = document.querySelector('#game-status');
    const pending = document.querySelector('#pending-settings');
    const players = [document.querySelector('#player-one'), document.querySelector('#player-two')];
    const headers = board.tHead.insertRow();
    const controls = [];
    const cells = [];
    let game;
    let preferences;

    for (let column = 0; column < connectFour.columns; column++) {
        const header = document.createElement('th');
        header.scope = 'col';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = String(column + 1);
        button.setAttribute('aria-label', `Drop in column ${column + 1}`);
        button.addEventListener('click', () => play(column));
        header.append(button);
        headers.append(header);
        controls.push(button);
    }

    for (let row = 0; row < connectFour.rows; row++) {
        const tr = board.tBodies[0].insertRow();
        const spaces = [];
        for (let column = 0; column < connectFour.columns; column++) {
            const space = document.createElement('span');
            space.className = 'space';
            const cell = tr.insertCell();
            cell.append(space);
            spaces.push(space);
        }
        cells.push(spaces);
    }

    function character(slot) {
        return preferences.players[slot].character;
    }

    function playerLabel(slot) {
        return `${playerSettings.playerName(slot)} (${gameCharacters[character(slot)].label})`;
    }

    function render() {
        const legal = connectFour.legalColumns(game);
        controls.forEach((button, column) => {
            button.setAttribute('aria-disabled', String(!legal.includes(column)));
        });
        cells.forEach((row, r) => {
            row.forEach((space, c) => {
                const slot = game.board[r][c];
                const label = document.createElement('span');
                label.className = 'cell-label';
                label.textContent = `Row ${r + 1}, column ${c + 1}: ${slot === null ? 'empty' : playerLabel(slot)}`;
                space.replaceChildren(label);
                if (slot !== null) space.append(renderCharacter(character(slot)));
            });
        });
        players.forEach((item, slot) => {
            const role = !bot.checked ? '' : slot === preferences.humanSlot ? ' - You' : ' - Bot';
            item.replaceChildren(renderCharacter(character(slot)), `${playerLabel(slot)}${role}`);
        });
        if (game.winner !== null) {
            status.textContent = `${playerLabel(game.winner)} wins!`;
        } else if (connectFour.isOver(game)) {
            status.textContent = 'Draw! The board is full.';
        } else {
            status.textContent = `${playerLabel(game.turn)}'s turn`;
        }
        const next = playerSettings.current;
        pending.hidden = next.humanSlot === preferences.humanSlot &&
            next.startingSlot === preferences.startingSlot &&
            next.players.every((player, slot) => player.character === character(slot));
    }

    function isBotTurn() {
        return bot.checked && game.turn !== preferences.humanSlot;
    }

    function playBot() {
        if (!connectFour.isOver(game) && isBotTurn()) {
            connectFour.dropPiece(game, chooseConnectFourBotColumn(game));
        }
    }

    function play(column) {
        if (isBotTurn() || !connectFour.dropPiece(game, column)) return;
        playBot();
        render();
    }

    function restart() {
        preferences = playerSettings.current;
        game = connectFour.newGame(preferences.startingSlot);
        playBot();
        render();
    }

    bot.addEventListener('change', restart);
    document.querySelector('#restart').addEventListener('click', restart);
    document.addEventListener('playersettingschange', () => {
        if (game.moves === 0) restart();
        else render();
    });
    restart();
})();
