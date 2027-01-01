const battleship = (() => {
    const size = 10;
    const fleetLengths = Object.freeze([5, 4, 3, 3, 2]);
    const squares = Object.freeze(Array.from({ length: size * size }, (_, index) => index));

    function newFleet() {
        return { ships: [], shots: new Set() };
    }

    function placement(fleet, start, vertical) {
        const length = fleetLengths[fleet.ships.length];
        if (!length || !squares.includes(start)) return null;
        const offset = vertical ? Math.floor(start / size) : start % size;
        if (offset + length > size) return null;
        const cells = Array.from({ length }, (_, step) => start + step * (vertical ? size : 1));
        if (fleet.ships.some(ship => cells.some(cell => ship.includes(cell)))) return null;
        return cells;
    }

    function placeShip(fleet, start, vertical) {
        const cells = placement(fleet, start, vertical);
        if (cells === null) return false;
        fleet.ships.push(cells);
        return true;
    }

    function untargeted(fleet) {
        return squares.filter(square => !fleet.shots.has(square));
    }

    function receiveShot(fleet, square) {
        if (!squares.includes(square) || fleet.shots.has(square)) return null;
        fleet.shots.add(square);
        const ship = fleet.ships.find(cells => cells.includes(square));
        if (!ship) return 'miss';
        const sunk = cells => cells.every(cell => fleet.shots.has(cell));
        if (!sunk(ship)) return 'hit';
        return fleet.ships.every(sunk) ? 'victory' : 'sunk';
    }

    return { size, fleetLengths, squares, newFleet, placement, placeShip, untargeted, receiveShot };
})();
