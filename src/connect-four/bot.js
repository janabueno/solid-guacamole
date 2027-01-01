function chooseConnectFourBotColumn(game) {
    const columns = connectFour.legalColumns(game);
    if (!columns.length) throw new Error('The Connect Four bot has no legal column.');
    return columns[Math.floor(Math.random() * columns.length)];
}
