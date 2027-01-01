function randomBattleshipChoice(options) {
    if (!options.length) throw new Error('No legal Battleship action is available.');
    return options[Math.floor(Math.random() * options.length)];
}

function randomBattleshipFleet() {
    const fleet = battleship.newFleet();
    for (let ship = 0; ship < battleship.fleetLengths.length; ship++) {
        const placements = [];
        for (const square of battleship.squares) {
            for (const vertical of [false, true]) {
                const cells = battleship.placement(fleet, square, vertical);
                if (cells) placements.push(cells);
            }
        }
        fleet.ships.push(randomBattleshipChoice(placements));
    }
    return fleet;
}

function chooseBattleshipBotShot(fleet) {
    return randomBattleshipChoice(battleship.untargeted(fleet));
}
