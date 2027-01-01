(() => {
    const botDelay = 400;
    const bot = document.querySelector('#game-bot');
    const status = document.querySelector('#game-status');
    const battleStatus = document.querySelector('.battle-status');
    const shotResults = document.querySelector('#shot-results');
    const pending = document.querySelector('#pending-settings');
    const handoff = document.querySelector('#handoff');
    const reveal = document.querySelector('#reveal');
    const controls = document.querySelector('#placement');
    const orientation = document.querySelector('#orientation');
    const ready = document.querySelector('#ready');
    const boards = document.querySelector('#boards');
    const { size, fleetLengths, squares, newFleet, placeShip, receiveShot } = battleship;
    let game;
    let preferences;
    let botTimer;

    function player(slot) {
        const name = playerSettings.playerName(slot);
        return bot.checked ? `${name} (${slot === preferences.humanSlot ? 'you' : 'bot'})` : name;
    }

    function coordinate(square) {
        return `${String.fromCharCode(65 + Math.floor(square / size))}${square % size + 1}`;
    }

    function board(kind, fleet, character, action, verb, disabled) {
        // Target waters only reveal ships at squares that were already hit.
        const revealShips = kind === 'own';
        const panel = document.createElement('section');
        panel.className = 'board-panel';
        const title = document.createElement('h2');
        title.id = `${kind}-title`;
        title.textContent = kind === 'own' ? 'Your fleet' : 'Target waters';
        const grid = document.createElement('div');
        grid.className = 'board';
        grid.setAttribute('role', 'group');
        grid.setAttribute('aria-labelledby', title.id);
        const occupied = new Set(fleet.ships.flat());
        const cursor = game.cursor[kind];
        const cells = [];

        function axis(text) {
            const label = document.createElement('span');
            label.className = 'axis';
            label.setAttribute('aria-hidden', 'true');
            label.textContent = text;
            grid.append(label);
        }

        axis('');
        for (let column = 1; column <= size; column++) axis(column);
        for (const square of squares) {
            if (square % size === 0) axis(coordinate(square)[0]);
            const cell = document.createElement(action ? 'button' : 'span');
            cell.className = 'square';
            const targeted = fleet.shots.has(square);
            const hasShip = occupied.has(square);
            const mark = targeted ? hasShip ? 'hit' : 'miss' : '';
            const label = `${coordinate(square)}, ${mark || (revealShips && hasShip ? 'ship' : verb || 'water')}`;
            if (action) {
                cell.type = 'button';
                cell.id = `${kind}-${square}`;
                cell.tabIndex = square === cursor ? 0 : -1;
                cell.setAttribute('aria-label', label);
                if (disabled || (kind === 'target' && targeted)) cell.setAttribute('aria-disabled', 'true');
                cell.addEventListener('focus', () => {
                    cells[game.cursor[kind]].tabIndex = -1;
                    game.cursor[kind] = square;
                    cell.tabIndex = 0;
                });
                cell.addEventListener('keydown', event => {
                    const next = {
                        ArrowLeft: square % size > 0 ? square - 1 : square,
                        ArrowRight: square % size < size - 1 ? square + 1 : square,
                        ArrowUp: square >= size ? square - size : square,
                        ArrowDown: square < size * (size - 1) ? square + size : square,
                    };
                    if (!Object.hasOwn(next, event.key)) return;
                    event.preventDefault();
                    cells[next[event.key]].focus();
                });
                cell.addEventListener('click', () => {
                    if (cell.getAttribute('aria-disabled') !== 'true') action(square);
                });
            } else {
                const description = document.createElement('span');
                description.className = 'visually-hidden';
                description.textContent = label;
                cell.append(description);
            }
            if (hasShip && (revealShips || targeted)) cell.append(renderCharacter(character, { exploded: targeted }));
            if (mark) cell.classList.add(mark);
            if (mark === 'miss') {
                const marker = document.createElement('span');
                marker.className = 'marker';
                marker.setAttribute('aria-hidden', 'true');
                marker.textContent = '\u2022';
                cell.append(marker);
            }
            cells.push(cell);
            grid.append(cell);
        }
        panel.append(title, grid);
        boards.append(panel);
    }

    function isBotTurn() {
        return bot.checked && game.slot !== preferences.humanSlot;
    }

    function render() {
        const focusedSquare = boards.contains(document.activeElement) ? document.activeElement.id : '';
        const { slot, phase, covered, fleets, winner } = game;
        const placing = phase === 'placement';
        battleStatus.classList.toggle('battle-started', !placing);
        const length = fleetLengths[fleets[slot].ships.length];
        const next = playerSettings.current;
        pending.hidden = next.humanSlot === preferences.humanSlot &&
            next.startingSlot === preferences.startingSlot &&
            next.players.every((entry, index) => entry.character === preferences.players[index].character);
        boards.replaceChildren();
        handoff.hidden = !covered;
        controls.hidden = covered || !placing;
        ready.disabled = Boolean(length);
        shotResults.textContent = game.results.map(({ shooter, square, result }) => {
            const text = { hit: 'hit.', miss: 'miss.', sunk: 'ship sunk!', victory: 'last ship sunk!' };
            return `${player(shooter)} fired at ${coordinate(square)}: ${text[result]}`;
        }).join(' ');

        if (covered) {
            status.textContent = `Hand off to ${player(slot)} ${placing ? 'to place ships' : 'to fire'}.`;
            return;
        }

        const viewer = bot.checked ? preferences.humanSlot : slot;
        const character = preferences.players[viewer].character;
        if (placing) {
            status.textContent = game.placementError || (length
                ? `${player(slot)}: place a ship of length ${length}. Choose a starting square.`
                : `${player(slot)}: fleet placed. Select Ready to continue.`);
            board('own', fleets[viewer], character, length ? place : null, 'place ship');
        } else {
            status.textContent = winner !== null ? `${player(winner)} wins!` :
                isBotTurn() ? `${player(slot)} is choosing a target.` : `${player(slot)}: choose a target.`;
            board('own', fleets[viewer], character);
            board('target', fleets[1 - viewer], preferences.players[1 - viewer].character, fire, 'fire', winner !== null || isBotTurn());
        }
        if (focusedSquare) document.getElementById(focusedSquare)?.focus();
    }

    function place(square) {
        const fleet = game.fleets[game.slot];
        const placed = placeShip(fleet, square, orientation.value === 'vertical');
        game.placementError = placed ? '' : 'Ship does not fit there. Choose an open stretch inside the board.';
        if (placed) game.started = true;
        render();
        if (!ready.disabled) ready.focus();
    }

    function changeView(slot, cover) {
        game.slot = slot;
        game.covered = cover;
        game.cursor = { own: 0, target: 0 };
        render();
        if (cover) reveal.focus();
        else if (game.phase === 'battle') document.querySelector('#target-0').focus();
        scheduleBot();
    }

    function finishPlacement() {
        if (game.fleets[game.slot].ships.length !== fleetLengths.length) return;
        if (!bot.checked && game.fleets[1 - game.slot].ships.length < fleetLengths.length) {
            orientation.value = 'horizontal';
            changeView(1 - game.slot, true);
            return;
        }
        game.phase = 'battle';
        changeView(preferences.startingSlot, !bot.checked);
    }

    function fire(square) {
        if (game.phase !== 'battle' || game.covered || game.winner !== null) return;
        const shooter = game.slot;
        const result = receiveShot(game.fleets[1 - shooter], square);
        if (!result) return;
        game.results = [...game.results.slice(-1), { shooter, square, result }];
        if (result === 'victory') {
            game.winner = shooter;
            render();
        } else if (bot.checked) {
            game.slot = 1 - shooter;
            render();
            scheduleBot();
        } else {
            changeView(1 - shooter, true);
        }
    }

    function scheduleBot() {
        if (!bot.checked || game.phase !== 'battle' || game.winner !== null || !isBotTurn()) return;
        botTimer = setTimeout(() => {
            fire(chooseBattleshipBotShot(game.fleets[preferences.humanSlot]));
        }, botDelay);
    }

    function restart() {
        clearTimeout(botTimer);
        preferences = playerSettings.current;
        game = {
            phase: 'placement',
            slot: bot.checked ? preferences.humanSlot : preferences.startingSlot,
            fleets: [newFleet(), newFleet()],
            started: false,
            winner: null,
            covered: false,
            placementError: '',
            results: [],
            cursor: { own: 0, target: 0 },
        };
        if (bot.checked) game.fleets[1 - game.slot] = randomBattleshipFleet();
        orientation.value = 'horizontal';
        render();
    }

    document.querySelector('#randomize').addEventListener('click', () => {
        game.fleets[game.slot] = randomBattleshipFleet();
        game.started = true;
        game.placementError = '';
        render();
        ready.focus();
    });
    ready.addEventListener('click', finishPlacement);
    reveal.addEventListener('click', () => {
        changeView(game.slot, false);
        if (game.phase === 'placement') orientation.focus();
    });
    bot.addEventListener('change', restart);
    document.querySelector('#restart').addEventListener('click', restart);
    document.addEventListener('playersettingschange', () => {
        if (!game.started) restart();
        else render();
    });
    restart();
})();
