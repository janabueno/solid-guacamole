(() => {
    const botDelay = 400;
    const board = document.querySelector('.board');
    const bot = document.querySelector('#game-bot');
    const status = document.querySelector('#game-status');
    const pending = document.querySelector('#pending-settings');
    const players = [document.querySelector('#player-one'), document.querySelector('#player-two')];
    const size = dotsAndBoxes.size;
    const lines = new Map();
    const boxes = [];
    let game;
    let preferences;
    let botTimer = null;
    let lastEdge = null;

    function edgeAt(orientation, row, column) {
        const button = document.createElement('button');
        const id = `${orientation[0]}-${row}-${column}`;
        button.type = 'button';
        button.className = `line ${orientation}`;
        const name = orientation === 'horizontal' ? 'Horizontal' : 'Vertical';
        button.setAttribute('aria-label', `${name} line, row ${row + 1}, column ${column + 1}`);
        button.addEventListener('click', () => play(id));
        lines.set(id, button);
        return button;
    }

    // Lay out dots, lines and boxes on a (2n + 1) square grid in reading order.
    for (let gridRow = 0; gridRow <= size * 2; gridRow++) {
        const boxRow = [];
        for (let gridColumn = 0; gridColumn <= size * 2; gridColumn++) {
            const row = Math.floor(gridRow / 2);
            const column = Math.floor(gridColumn / 2);
            if (gridRow % 2 === 0 && gridColumn % 2 === 0) {
                const dot = document.createElement('span');
                dot.className = 'dot';
                board.append(dot);
            } else if (gridRow % 2 === 0) {
                board.append(edgeAt('horizontal', row, column));
            } else if (gridColumn % 2 === 0) {
                board.append(edgeAt('vertical', row, column));
            } else {
                const box = document.createElement('span');
                box.className = 'box';
                box.setAttribute('role', 'img');
                board.append(box);
                boxRow.push(box);
            }
        }
        if (boxRow.length) boxes.push(boxRow);
    }

    function character(slot) {
        return preferences.players[slot].character;
    }

    function playerLabel(slot) {
        return `${playerSettings.playerName(slot)} (${gameCharacters[character(slot)].label})`;
    }

    function boxCount(count) {
        return `${count} ${count === 1 ? 'box' : 'boxes'}`;
    }

    function isBotTurn() {
        return bot.checked && game.turn !== preferences.humanSlot;
    }

    function render() {
        const locked = isBotTurn();
        const legal = new Set(dotsAndBoxes.legalEdges(game));
        lines.forEach((button, id) => {
            button.setAttribute('aria-disabled', String(locked || !legal.has(id)));
            button.classList.toggle('drawn', Object.hasOwn(game.edges, id));
            button.classList.toggle('last', id === lastEdge);
            button.dataset.character = Object.hasOwn(game.edges, id) ? character(game.edges[id]) : '';
        });
        boxes.forEach((row, r) => {
            row.forEach((box, c) => {
                const slot = game.boxes[r][c];
                box.setAttribute('aria-label', `Box row ${r + 1}, column ${c + 1}: ${slot === null ? 'empty' : playerLabel(slot)}`);
                box.replaceChildren();
                box.dataset.character = slot === null ? '' : character(slot);
                if (slot !== null) {
                    const badge = document.createElement('span');
                    badge.className = 'badge';
                    badge.textContent = `P${slot + 1}`;
                    box.append(renderCharacter(character(slot)), badge);
                }
            });
        });
        players.forEach((item, slot) => {
            const role = !bot.checked ? '' : slot === preferences.humanSlot ? ' - You' : ' - Bot';
            const score = document.createElement('strong');
            score.textContent = boxCount(game.scores[slot]);
            item.replaceChildren(renderCharacter(character(slot)), `${playerLabel(slot)}${role}: `, score);
        });
        if (dotsAndBoxes.isOver(game)) {
            const winner = dotsAndBoxes.winner(game);
            status.textContent = winner === null
                ? `Tie! Both players have ${boxCount(game.scores[0])}.`
                : `${playerLabel(winner)} wins with ${boxCount(game.scores[winner])}!`;
        } else if (game.lastCompleted > 0) {
            status.textContent = `${playerLabel(game.turn)} claimed ${boxCount(game.lastCompleted)} and goes again.`;
        } else {
            status.textContent = `${playerLabel(game.turn)}'s turn`;
        }
        const next = playerSettings.current;
        pending.hidden = next.humanSlot === preferences.humanSlot &&
            next.startingSlot === preferences.startingSlot &&
            next.players.every((player, slot) => player.character === character(slot));
    }

    function cancelBot() {
        clearTimeout(botTimer);
        botTimer = null;
    }

    // The bot plays one line per timer tick, so bonus turns never recurse and
    // there are at most as many ticks as lines on the board.
    function scheduleBot() {
        cancelBot();
        if (dotsAndBoxes.isOver(game) || !isBotTurn()) return;
        botTimer = setTimeout(() => {
            botTimer = null;
            if (dotsAndBoxes.isOver(game) || !isBotTurn()) return;
            lastEdge = chooseDotsAndBoxesBotEdge(game);
            dotsAndBoxes.claimEdge(game, lastEdge);
            render();
            scheduleBot();
        }, botDelay);
    }

    function play(id) {
        if (isBotTurn() || dotsAndBoxes.claimEdge(game, id) === null) return;
        lastEdge = id;
        render();
        scheduleBot();
    }

    function restart() {
        cancelBot();
        preferences = playerSettings.current;
        game = dotsAndBoxes.newGame(preferences.startingSlot);
        lastEdge = null;
        render();
        scheduleBot();
    }

    bot.addEventListener('change', restart);
    document.querySelector('#restart').addEventListener('click', restart);
    document.addEventListener('playersettingschange', () => {
        if (game.moves === 0) restart();
        else render();
    });
    restart();
})();
