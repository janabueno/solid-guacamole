const dotsAndBoxes = (() => {
    // A 4 by 4 grid of dots makes 3 by 3 boxes.
    const size = 3;
    const edges = [
        ...Array.from({ length: (size + 1) * size }, (_, i) => ({
            id: `h-${Math.floor(i / size)}-${i % size}`,
            orientation: 'horizontal',
            row: Math.floor(i / size),
            column: i % size,
        })),
        ...Array.from({ length: size * (size + 1) }, (_, i) => ({
            id: `v-${Math.floor(i / (size + 1))}-${i % (size + 1)}`,
            orientation: 'vertical',
            row: Math.floor(i / (size + 1)),
            column: i % (size + 1),
        })),
    ];
    const edgeIds = new Set(edges.map(edge => edge.id));

    function boxEdges(row, column) {
        return [`h-${row}-${column}`, `h-${row + 1}-${column}`, `v-${row}-${column}`, `v-${row}-${column + 1}`];
    }

    function touchingBoxes({ orientation, row, column }) {
        const boxes = orientation === 'horizontal'
            ? [[row - 1, column], [row, column]]
            : [[row, column - 1], [row, column]];
        return boxes.filter(([r, c]) => r >= 0 && r < size && c >= 0 && c < size);
    }

    function newGame(startingSlot) {
        return {
            edges: {},
            boxes: Array.from({ length: size }, () => Array(size).fill(null)),
            scores: [0, 0],
            turn: startingSlot,
            moves: 0,
            lastCompleted: 0,
        };
    }

    function isOver(game) {
        return game.scores[0] + game.scores[1] === size * size;
    }

    function legalEdges(game) {
        if (isOver(game)) return [];
        return edges.filter(edge => !Object.hasOwn(game.edges, edge.id)).map(edge => edge.id);
    }

    // Returns the number of boxes the move completed, or null if the move is not allowed.
    function claimEdge(game, id) {
        if (!edgeIds.has(id) || isOver(game) || Object.hasOwn(game.edges, id)) return null;
        const edge = edges.find(candidate => candidate.id === id);
        game.edges[id] = game.turn;
        game.moves++;
        let completed = 0;
        for (const [row, column] of touchingBoxes(edge)) {
            if (boxEdges(row, column).every(side => Object.hasOwn(game.edges, side))) {
                game.boxes[row][column] = game.turn;
                game.scores[game.turn]++;
                completed++;
            }
        }
        game.lastCompleted = completed;
        if (completed === 0) game.turn = 1 - game.turn;
        return completed;
    }

    // The leading slot once the game is over, or null for a tie or an unfinished game.
    function winner(game) {
        if (!isOver(game) || game.scores[0] === game.scores[1]) return null;
        return game.scores[0] > game.scores[1] ? 0 : 1;
    }

    return { size, edges, newGame, isOver, legalEdges, claimEdge, winner };
})();
