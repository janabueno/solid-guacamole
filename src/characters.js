// Characters players can choose in the tomato and avocado games.
// To replace placeholder artwork, swap the files in characters/ or point `image` at new files.
const gameCharacters = (() => {
    const base = document.currentScript.src;
    const characters = {
        tomato: { label: 'Tomato', image: 'characters/tomato.svg' },
        avocado: { label: 'Avocado', image: 'characters/avocado.svg' },
    };
    for (const character of Object.values(characters)) {
        character.image = new URL(character.image, base).href;
        Object.freeze(character);
    }
    return Object.freeze(characters);
})();

// Returns an <img> for a character. The alt text is empty by default because
// the surrounding control usually names the character already.
function renderCharacter(characterId, { alt = '' } = {}) {
    const character = gameCharacters[characterId];
    if (!Object.hasOwn(gameCharacters, characterId)) {
        throw new Error(`Unknown character: ${characterId}`);
    }
    const image = document.createElement('img');
    image.src = character.image;
    image.alt = alt;
    image.className = 'character';
    image.dataset.character = characterId;
    return image;
}
