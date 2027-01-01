function chooseDotsAndBoxesBotEdge(game) {
    const edges = dotsAndBoxes.legalEdges(game);
    if (!edges.length) throw new Error('The Dots and Boxes bot has no legal line.');
    return edges[Math.floor(Math.random() * edges.length)];
}
