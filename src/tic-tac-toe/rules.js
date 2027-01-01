const ticTacToe = (() => {
    const winningLines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6],
    ];

    function newGame(startingMark = 'X') {
        return { board: Array(9).fill(null), turn: startingMark, winner: null, moves: 0 };
    }

    function isOver(game) {
        return game.winner !== null || game.moves === game.board.length;
    }

    function legalSquares(game) {
        if (isOver(game)) return [];
        return game.board.flatMap((mark, index) => mark === null ? [index] : []);
    }

    function play(game, square) {
        if (!legalSquares(game).includes(square)) return false;
        const mark = game.turn;
        game.board[square] = mark;
        game.moves++;
        if (winningLines.some(line => line.every(index => game.board[index] === mark))) {
            game.winner = mark;
        } else if (!isOver(game)) {
            game.turn = mark === 'X' ? 'O' : 'X';
        }
        return true;
    }

    return { newGame, isOver, legalSquares, play };
})();
