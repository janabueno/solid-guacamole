const playerSettings = (() => {
    if (typeof gameCharacters === 'undefined') {
        throw new Error('Load characters.js before settings.js.');
    }
    const sitePath = new URL('.', document.currentScript.src).pathname;
    const isHttps = location.protocol === 'https:';
    const isLocalServer = location.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    const canSave = isHttps || isLocalServer;
    const cookieName = 'solid-guacamole-settings';
    const cookieScope = `Path=${sitePath}; SameSite=Strict${isHttps ? '; Secure' : ''}`;
    const defaultPiece = 'fork-and-knife';
    const characterIds = Object.keys(gameCharacters);
    const slots = [0, 1];
    const container = document.querySelector('.player-settings');
    const sections = (container.dataset.settings ?? '').split(/\s+/).filter(Boolean);
    const requiredExpression = container.dataset.characterExpression || 'normal';
    const supportedCharacterIds = characterIds.filter(id => characterSupports(id, requiredExpression));

    function readCookie() {
        return document.cookie.split(';').map(cookie => cookie.trimStart()).find(cookie => cookie.startsWith(`${cookieName}=`))
            ?.slice(cookieName.length + 1);
    }

    function isPiece(value) {
        return value === defaultPiece || value === 'avocado';
    }

    function isName(value) {
        return typeof value === 'string' && value.length <= 24;
    }

    function isSlot(value) {
        return slots.includes(value);
    }

    function isCharacter(value) {
        return typeof value === 'string' && Object.hasOwn(gameCharacters, value);
    }

    function defaultPlayerPreferences() {
        return {
            players: [
                { name: '', character: characterIds[0] },
                { name: '', character: characterIds[1] },
            ],
            humanSlot: 0,
            startingSlot: 0,
        };
    }

    // Player slots are the stable identity in character games; characters are cosmetic.
    function savedPlayerPreferences(saved) {
        const { players, humanSlot, startingSlot } = saved;
        if (players === undefined && humanSlot === undefined && startingSlot === undefined) {
            return defaultPlayerPreferences();
        }
        if (Array.isArray(players) && players.length === slots.length &&
            players.every(player => isName(player?.name) && isCharacter(player.character)) &&
            players[0].character !== players[1].character &&
            isSlot(humanSlot) && isSlot(startingSlot)) {
            return {
                players: players.map(({ name, character }) => ({ name, character })),
                humanSlot,
                startingSlot,
            };
        }
        console.warn('Saved character player settings could not be read.');
        return defaultPlayerPreferences();
    }

    function savedPreferences() {
        if (!canSave) return null;
        const cookie = readCookie();
        if (cookie === undefined) return null;
        try {
            const saved = JSON.parse(decodeURIComponent(cookie));
            if (isPiece(saved?.piece)) {
                if (isName(saved.forkName) && isName(saved.avocadoName) && isPiece(saved.firstPiece)) {
                    return {
                        forkName: saved.forkName,
                        avocadoName: saved.avocadoName,
                        piece: saved.piece,
                        firstPiece: saved.firstPiece,
                        ...savedPlayerPreferences(saved),
                    };
                }
                if (isName(saved.name)) {
                    return {
                        forkName: saved.piece === defaultPiece ? saved.name : '',
                        avocadoName: saved.piece === 'avocado' ? saved.name : '',
                        piece: saved.piece,
                        firstPiece: defaultPiece,
                        ...defaultPlayerPreferences(),
                    };
                }
            }
        } catch (error) {
            if (!(error instanceof SyntaxError || error instanceof URIError)) throw error;
        }
        console.warn('Saved player settings could not be read.');
        return null;
    }

    function escapeHtml(text) {
        return text.replace(/[&<>"]/g, character => `&#${character.charCodeAt(0)};`);
    }

    function characterOptions() {
        return characterIds.map(id => {
            const supported = supportedCharacterIds.includes(id);
            const suffix = supported ? '' : ` (no ${requiredExpression} artwork)`;
            return `<option value="${id}"${supported ? '' : ' disabled'}>${escapeHtml(gameCharacters[id].label + suffix)}</option>`;
        }).join('');
    }

    function slotOptions() {
        return slots.map(slot => `<option value="${slot}">Player ${slot + 1}</option>`).join('');
    }

    const sectionMarkup = {
        'tic-tac-toe': `
            <fieldset>
                <legend>Tic Tac Toe</legend>
                <label for="fork-name">Fork and Knife player name (optional)</label>
                <input id="fork-name" type="text" maxlength="24" autocomplete="off">
                <label for="avocado-name">Avocado player name (optional)</label>
                <input id="avocado-name" type="text" maxlength="24" autocomplete="off">
                <label for="player-piece">Your piece against the bot</label>
                <select id="player-piece">
                    <option value="fork-and-knife">Fork and Knife</option>
                    <option value="avocado">Avocado</option>
                </select>
                <label for="first-piece">First turn against the bot</label>
                <select id="first-piece">
                    <option value="fork-and-knife">Fork and Knife</option>
                    <option value="avocado">Avocado</option>
                </select>
            </fieldset>`,
        players: `
            <fieldset>
                <legend>Two-player character games</legend>
                ${slots.map(slot => `
                <label for="player-${slot + 1}-name">Player ${slot + 1} name (optional)</label>
                <input id="player-${slot + 1}-name" type="text" maxlength="24" autocomplete="off">
                <label for="player-${slot + 1}-character">Player ${slot + 1} character</label>
                <select id="player-${slot + 1}-character">${characterOptions()}</select>`).join('')}
                <label for="human-slot">Your player against the bot</label>
                <select id="human-slot">${slotOptions()}</select>
                <label for="starting-slot">Who moves first</label>
                <select id="starting-slot">${slotOptions()}</select>
            </fieldset>`,
        solo: `
            <fieldset>
                <legend>Your player</legend>
                <label for="player-1-name">Your name (optional)</label>
                <input id="player-1-name" type="text" maxlength="24" autocomplete="off">
                <label for="player-1-character">Your character</label>
                <select id="player-1-character">${characterOptions()}</select>
            </fieldset>`,
    };

    if (sections.length === 0 || sections.some(section => !Object.hasOwn(sectionMarkup, section)) ||
        (sections.includes('players') && sections.includes('solo'))) {
        throw new Error(`Unsupported data-settings value: "${container.dataset.settings ?? ''}"`);
    }
    if ((sections.includes('players') && supportedCharacterIds.length < 2) ||
        (sections.includes('solo') && supportedCharacterIds.length < 1)) {
        throw new Error(`Not enough characters support the ${requiredExpression} expression.`);
    }

    function otherCharacter(characterId) {
        return supportedCharacterIds.find(id => id !== characterId);
    }

    function normalizeForPage(preferences) {
        if (!sections.includes('players') && !sections.includes('solo')) return { preferences, replaced: [] };
        const next = structuredClone(preferences);
        const replaced = [];
        const activeSlots = sections.includes('solo') ? [0] : slots;
        const used = new Set();
        for (const slot of activeSlots) {
            const selected = next.players[slot].character;
            if (supportedCharacterIds.includes(selected) && !used.has(selected)) {
                used.add(selected);
                continue;
            }
            const replacement = supportedCharacterIds.find(id => !used.has(id));
            replaced.push(gameCharacters[selected].label);
            next.players[slot].character = replacement;
            used.add(replacement);
        }
        return { preferences: next, replaced };
    }

    const saved = savedPreferences();
    let rememberApplied = Boolean(saved);
    const initial = saved ?? {
        forkName: '',
        avocadoName: '',
        piece: defaultPiece,
        firstPiece: defaultPiece,
        ...defaultPlayerPreferences(),
    };
    const normalized = normalizeForPage(initial);
    let current = normalized.preferences;

    const pageNotes = [...container.childNodes];
    container.innerHTML = `
        <button type="button" class="settings-toggle" aria-label="Settings" aria-haspopup="dialog"
            aria-controls="settings-dialog" aria-expanded="false">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="3.338 3.338"/>
                <circle cx="12" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="3"/>
            </svg>
        </button>
        <dialog id="settings-dialog" class="settings-dialog" aria-labelledby="settings-title">
            <div class="settings-content">
                <div class="settings-header">
                    <h2 id="settings-title">Settings</h2>
                    <button type="button" class="settings-close" aria-label="Close settings">&times;</button>
                </div>
                <form>
                    ${sections.map(section => sectionMarkup[section]).join('')}
                    <label>
                        <input id="remember-settings" type="checkbox" aria-describedby="settings-cookie-help">
                        Remember my settings
                    </label>
                    <small id="settings-cookie-help"></small>
                    <button type="submit">Apply settings</button>
                    <p class="settings-message" aria-live="polite"></p>
                </form>
            </div>
        </dialog>`;

    const toggle = container.querySelector('.settings-toggle');
    const dialog = container.querySelector('dialog');
    const form = dialog.querySelector('form');
    const remember = form.querySelector('#remember-settings');
    const message = form.querySelector('.settings-message');
    dialog.querySelector('.settings-header').after(...pageNotes);
    const field = id => form.querySelector(`#${id}`);

    function fillForm() {
        remember.checked = rememberApplied;
        if (sections.includes('tic-tac-toe')) {
            field('fork-name').value = current.forkName;
            field('avocado-name').value = current.avocadoName;
            field('player-piece').value = current.piece;
            field('first-piece').value = current.firstPiece;
        }
        for (const slot of slots) {
            if (!field(`player-${slot + 1}-name`)) continue;
            field(`player-${slot + 1}-name`).value = current.players[slot].name;
            field(`player-${slot + 1}-character`).value = current.players[slot].character;
        }
        if (sections.includes('players')) {
            field('human-slot').value = String(current.humanSlot);
            field('starting-slot').value = String(current.startingSlot);
        }
    }

    function readForm() {
        const next = structuredClone(current);
        if (sections.includes('tic-tac-toe')) {
            next.forkName = field('fork-name').value.trim();
            next.avocadoName = field('avocado-name').value.trim();
            next.piece = field('player-piece').value;
            next.firstPiece = field('first-piece').value;
        }
        for (const slot of slots) {
            if (!field(`player-${slot + 1}-name`)) continue;
            next.players[slot] = {
                name: field(`player-${slot + 1}-name`).value.trim(),
                character: field(`player-${slot + 1}-character`).value,
            };
        }
        if (next.players[0].character === next.players[1].character) {
            next.players[1].character = otherCharacter(next.players[0].character);
        }
        if (sections.includes('players')) {
            next.humanSlot = Number(field('human-slot').value);
            next.startingSlot = Number(field('starting-slot').value);
        }
        return next;
    }

    function incompatibleCharacters(preferences) {
        const activeSlots = sections.includes('solo') ? [0] : sections.includes('players') ? slots : [];
        return activeSlots
            .map(slot => preferences.players[slot].character)
            .filter(id => !supportedCharacterIds.includes(id));
    }

    // Both players always use different characters, so picking one swaps the other.
    if (sections.includes('players')) {
        for (const slot of slots) {
            const other = field(`player-${2 - slot}-character`);
            field(`player-${slot + 1}-character`).addEventListener('change', event => {
                if (other.value === event.target.value) other.value = otherCharacter(event.target.value);
            });
        }
    }

    fillForm();
    remember.disabled = !canSave;
    form.querySelector('#settings-cookie-help').textContent = canSave
        ? 'Allow a 180-day cookie for player names and bot preferences across this site. Otherwise, changes last until you leave or reload this page.'
        : 'Saving requires HTTPS or a local web server. Changes last until you leave or reload this page.';

    // Non-modal so players can keep using the game while the panel is open.
    toggle.addEventListener('click', () => {
        if (dialog.open) {
            dialog.close();
            return;
        }
        fillForm();
        message.textContent = '';
        dialog.show();
        toggle.setAttribute('aria-expanded', 'true');
    });
    dialog.querySelector('.settings-close').addEventListener('click', () => dialog.close());
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && dialog.open) dialog.close();
    });
    dialog.addEventListener('close', () => {
        toggle.setAttribute('aria-expanded', 'false');
        if (dialog.contains(document.activeElement) || document.activeElement === document.body) toggle.focus();
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        const next = readForm();
        const incompatible = incompatibleCharacters(next);
        if (incompatible.length) {
            message.textContent = `${gameCharacters[incompatible[0]].label} cannot be used in this game because it needs ${requiredExpression} artwork. Choose another character.`;
            return;
        }
        current = next;
        rememberApplied = remember.checked;
        fillForm();
        let notice = 'Settings applied for this page.';
        if (remember.checked) {
            const value = encodeURIComponent(JSON.stringify(current));
            document.cookie = `${cookieName}=${value}; Max-Age=15552000; ${cookieScope}`;
            notice = readCookie() === value
                ? 'Settings saved for this browser.'
                : 'Settings applied for this page, but the browser did not save the cookie.';
        } else if (canSave && readCookie() !== undefined) {
            document.cookie = `${cookieName}=; Max-Age=0; ${cookieScope}`;
            if (readCookie() !== undefined) {
                notice = 'Settings applied for this page, but the browser did not remove the cookie.';
            }
        }
        message.textContent = notice;
        container.dispatchEvent(new Event('playersettingschange', { bubbles: true }));
    });

    if (normalized.replaced.length) {
        message.textContent = `${[...new Set(normalized.replaced)].join(' and ')} cannot be used in this game because it needs ${requiredExpression} artwork. Choose a compatible character and apply settings.`;
        dialog.show();
        toggle.setAttribute('aria-expanded', 'true');
    }

    return {
        get current() { return structuredClone(current); },
        // Display name for a character game player slot (0 or 1).
        playerName(slot) {
            if (!isSlot(slot)) throw new Error(`Unknown player slot: ${slot}`);
            return current.players[slot].name || `Player ${slot + 1}`;
        },
    };
})();
