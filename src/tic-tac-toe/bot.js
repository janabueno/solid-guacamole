function chooseTicTacToeBotSquare(game) {
    const squares = ticTacToe.legalSquares(game);
    if (!squares.length) throw new Error('The Tic Tac Toe bot has no legal square.');
    return squares[Math.floor(Math.random() * squares.length)];
}
