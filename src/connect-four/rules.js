const connectFour = (() => {
    const rows = 6;
    const columns = 7;
    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

    function newGame(startingSlot) {
        return {
            board: Array.from({ length: rows }, () => Array(columns).fill(null)),
            turn: startingSlot,
            moves: 0,
            winner: null,
        };
    }

    function isOver(game) {
        return game.winner !== null || game.moves === rows * columns;
    }

    function legalColumns(game) {
        if (isOver(game)) return [];
        return game.board[0].flatMap((slot, column) => slot === null ? [column] : []);
    }

    function hasFour(board, row, column, slot) {
        function count(rowStep, columnStep) {
            let r = row + rowStep;
            let c = column + columnStep;
            let matches = 0;
            while (board[r]?.[c] === slot) {
                matches++;
                r += rowStep;
                c += columnStep;
            }
            return matches;
        }

        return directions.some(([r, c]) => 1 + count(r, c) + count(-r, -c) >= 4);
    }

    function dropPiece(game, column) {
        if (!legalColumns(game).includes(column)) return false;
        const row = game.board.findLastIndex(cells => cells[column] === null);
        game.board[row][column] = game.turn;
        game.moves++;
        if (hasFour(game.board, row, column, game.turn)) {
            game.winner = game.turn;
        } else if (!isOver(game)) {
            game.turn = 1 - game.turn;
        }
        return true;
    }

    return { rows, columns, newGame, isOver, legalColumns, dropPiece };
})();
