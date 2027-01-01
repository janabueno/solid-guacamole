(() => {
    const botDelay = 400;
    const players = {
        X: { name: 'Fork and Knife', character: 'fork-and-knife' },
        O: { name: 'Avocado', character: 'avocado' },
    };
    const bot = document.querySelector('#game-bot');
    const status = document.querySelector('#game-status');
    const squares = [...document.querySelectorAll('#board button')];
    let game;
    let humanMark;
    let botTimer = null;

    function playerName(mark) {
        const { forkName, avocadoName } = playerSettings.current;
        return (mark === 'X' ? forkName : avocadoName) || players[mark].name;
    }

    function isBotTurn() {
        return bot.checked && game.turn !== humanMark;
    }

    function render() {
        const locked = isBotTurn();
        squares.forEach((square, index) => {
            const mark = game.board[index];
            square.dataset.mark = mark || '';
            square.replaceChildren();
            if (mark) square.append(renderCharacter(players[mark].character));
            square.setAttribute('aria-label', `Square ${index + 1}, ${mark ? players[mark].name : 'empty'}`);
            square.setAttribute('aria-disabled', String(locked));
        });
        delete status.dataset.result;
        if (game.winner) {
            status.textContent = `${playerName(game.winner)} wins!`;
            status.dataset.result = 'win';
        } else if (ticTacToe.isOver(game)) {
            status.textContent = "It's a draw!";
            status.dataset.result = 'draw';
        } else if (locked) {
            status.textContent = `${playerName(game.turn)} is choosing a move.`;
        } else {
            status.textContent = `${playerName(game.turn)}'s turn`;
        }
    }

    function cancelBot() {
        clearTimeout(botTimer);
        botTimer = null;
    }

    function scheduleBot() {
        cancelBot();
        if (ticTacToe.isOver(game) || !isBotTurn()) return;
        botTimer = setTimeout(() => {
            botTimer = null;
            if (ticTacToe.isOver(game) || !isBotTurn()) return;
            ticTacToe.play(game, chooseTicTacToeBotSquare(game));
            render();
        }, botDelay);
    }

    function play(square) {
        if (isBotTurn() || !ticTacToe.play(game, square)) return;
        render();
        scheduleBot();
    }

    function restart() {
        cancelBot();
        const { piece, firstPiece } = playerSettings.current;
        humanMark = piece === 'avocado' ? 'O' : 'X';
        const firstMark = bot.checked && firstPiece === 'avocado' ? 'O' : 'X';
        game = ticTacToe.newGame(firstMark);
        render();
        scheduleBot();
    }

    squares.forEach((square, index) => square.addEventListener('click', () => play(index)));
    bot.addEventListener('change', () => {
        if (game.moves === 0) restart();
        else {
            render();
            scheduleBot();
        }
    });
    document.addEventListener('playersettingschange', () => {
        if (game.moves === 0) restart();
        else render();
    });
    document.querySelector('#restart').addEventListener('click', restart);
    restart();
})();
