const minesweeper = (() => {
    const size = 9;
    const mineCount = 10;
    const cellCount = size * size;

    function newGame() {
        return {
            cells: Array.from({ length: cellCount }, () => ({
                mine: false, adjacent: 0, flagged: false, revealed: false,
            })),
            generated: false,
            revealedSafe: 0,
            result: null,
            explodedIndex: null,
        };
    }

    function neighbors(index) {
        const row = Math.floor(index / size);
        const column = index % size;
        const nearby = [];
        for (let r = Math.max(0, row - 1); r <= Math.min(size - 1, row + 1); r++) {
            for (let c = Math.max(0, column - 1); c <= Math.min(size - 1, column + 1); c++) {
                const neighbor = r * size + c;
                if (neighbor !== index) nearby.push(neighbor);
            }
        }
        return nearby;
    }

    function placeMines(game, firstReveal) {
        const candidates = game.cells.map((_, index) => index).filter(index => index !== firstReveal);
        // Shuffle only the ten picks we need, without replacement.
        for (let i = 0; i < mineCount; i++) {
            const pick = i + Math.floor(Math.random() * (candidates.length - i));
            [candidates[i], candidates[pick]] = [candidates[pick], candidates[i]];
            const mine = candidates[i];
            game.cells[mine].mine = true;
            for (const neighbor of neighbors(mine)) game.cells[neighbor].adjacent++;
        }
        game.generated = true;
    }

    function toggleFlag(game, index) {
        const cell = game.cells[index];
        if (game.result || cell.revealed) return;
        cell.flagged = !cell.flagged;
    }

    function reveal(game, index) {
        const cell = game.cells[index];
        if (game.result || cell.flagged || cell.revealed) return;
        if (!game.generated) placeMines(game, index);
        if (cell.mine) {
            game.result = 'lost';
            game.explodedIndex = index;
            return;
        }

        const pending = [index];
        while (pending.length > 0) {
            const current = pending.pop();
            const next = game.cells[current];
            if (next.flagged || next.revealed) continue;
            next.revealed = true;
            game.revealedSafe++;
            if (next.adjacent === 0) pending.push(...neighbors(current));
        }
        if (game.revealedSafe === cellCount - mineCount) game.result = 'won';
    }

    return { size, mineCount, newGame, toggleFlag, reveal };
})();
