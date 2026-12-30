const playerSettings = (() => {
    const sitePath = new URL('.', document.currentScript.src).pathname;
    const isHttps = location.protocol === 'https:';
    const isLocalServer = location.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    const canSave = isHttps || isLocalServer;
    const cookieName = 'solid-guacamole-settings';
    const cookieScope = `Path=${sitePath}; SameSite=Strict${isHttps ? '; Secure' : ''}`;
    const defaultPiece = 'fork-and-knife';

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

    function savedPreferences() {
        if (!canSave) return null;
        const cookie = readCookie();
        if (cookie === undefined) return null;
        try {
            const saved = JSON.parse(decodeURIComponent(cookie));
            if (isPiece(saved?.piece)) {
                if (isName(saved.forkName) && isName(saved.avocadoName) && isPiece(saved.firstPiece)) {
                    return saved;
                }
                if (isName(saved.name)) {
                    return {
                        forkName: saved.piece === defaultPiece ? saved.name : '',
                        avocadoName: saved.piece === 'avocado' ? saved.name : '',
                        piece: saved.piece,
                        firstPiece: defaultPiece,
                    };
                }
            }
        } catch (error) {
            if (!(error instanceof SyntaxError || error instanceof URIError)) throw error;
        }
        console.warn('Saved player settings could not be read.');
        return null;
    }

    const saved = savedPreferences();
    let current = saved ?? { forkName: '', avocadoName: '', piece: defaultPiece, firstPiece: defaultPiece };
    const panel = document.querySelector('.player-settings');
    panel.insertAdjacentHTML('beforeend', `
        <form>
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
            <label>
                <input id="remember-settings" type="checkbox" aria-describedby="settings-cookie-help">
                Remember my settings
            </label>
            <small id="settings-cookie-help"></small>
            <button type="submit">Apply settings</button>
            <p class="settings-message" aria-live="polite"></p>
        </form>`);

    const form = panel.querySelector('form');
    const forkName = form.querySelector('#fork-name');
    const avocadoName = form.querySelector('#avocado-name');
    const piece = form.querySelector('#player-piece');
    const firstPiece = form.querySelector('#first-piece');
    const remember = form.querySelector('#remember-settings');
    const message = form.querySelector('.settings-message');
    forkName.value = current.forkName;
    avocadoName.value = current.avocadoName;
    piece.value = current.piece;
    firstPiece.value = current.firstPiece;
    remember.checked = Boolean(saved);
    remember.disabled = !canSave;
    form.querySelector('#settings-cookie-help').textContent = canSave
        ? 'Allow a 180-day cookie for player names and bot preferences across this site. Otherwise, changes last until you leave or reload this page.'
        : 'Saving requires HTTPS or a local web server. Changes last until you leave or reload this page.';

    form.addEventListener('submit', event => {
        event.preventDefault();
        current = {
            forkName: forkName.value.trim(),
            avocadoName: avocadoName.value.trim(),
            piece: piece.value,
            firstPiece: firstPiece.value,
        };
        forkName.value = current.forkName;
        avocadoName.value = current.avocadoName;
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
        panel.dispatchEvent(new Event('playersettingschange', { bubbles: true }));
    });

    return { get current() { return current; } };
})();
