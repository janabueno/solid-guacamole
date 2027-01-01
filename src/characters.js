// Characters players can choose in the tomato and avocado games.
// `image` is the normal artwork and `explosionImage` is shown when the character is hit.
const gameCharacters = (() => {
    const base = document.currentScript.src;
    const characters = {
        tomato: { label: 'Tomato', image: 'characters/tomato.png', explosionImage: 'characters/tomato-hit.png' },
        avocado: { label: 'Avocado', image: 'characters/avocado.png', explosionImage: 'characters/avocado-hit.png' },
    };
    for (const character of Object.values(characters)) {
        character.image = new URL(character.image, base).href;
        character.explosionImage = new URL(character.explosionImage, base).href;
        Object.freeze(character);
    }
    return Object.freeze(characters);
})();

// Returns an <img> for a character. The alt text is empty by default because
// the surrounding control usually names the character already.
function renderCharacter(characterId, { alt = '', exploded = false } = {}) {
    const character = gameCharacters[characterId];
    if (!Object.hasOwn(gameCharacters, characterId)) {
        throw new Error(`Unknown character: ${characterId}`);
    }
    const image = document.createElement('img');
    image.src = exploded ? character.explosionImage : character.image;
    image.alt = alt;
    image.className = exploded ? 'character exploded' : 'character';
    image.dataset.character = characterId;
    return image;
}
