// Characters players can choose. Each expression is optional so games can declare
// which artwork they require.
const gameCharacters = (() => {
    const base = document.currentScript.src;
    const characters = {
        tomato: { label: 'Tomato', image: 'characters/tomato.png', explosionImage: 'characters/tomato-hit.png' },
        avocado: { label: 'Avocado', image: 'characters/avocado.png', explosionImage: 'characters/avocado-hit.png' },
        parsley: { label: 'Parsley', image: 'characters/parsley.png', explosionImage: 'characters/parsley-hit.png' },
        'chili-pepper': {
            label: 'Chili Pepper',
            image: 'characters/chili-pepper.png',
            explosionImage: 'characters/chili-pepper-hit.png',
        },
        lime: { label: 'Lime', image: 'characters/lime.png', explosionImage: 'characters/lime-hit.png' },
        'red-onion': {
            label: 'Red Onion',
            image: 'characters/red-onion.png',
            explosionImage: 'characters/red-onion-hit.png',
        },
        'fork-and-knife': {
            label: 'Fork and Knife',
            image: 'characters/fork-and-knife.png',
            explosionImage: 'characters/fork-and-knife-hit.png',
        },
    };
    for (const character of Object.values(characters)) {
        character.image = new URL(character.image, base).href;
        if (character.explosionImage) character.explosionImage = new URL(character.explosionImage, base).href;
        Object.freeze(character);
    }
    return Object.freeze(characters);
})();

function characterSupports(characterId, expression) {
    const character = gameCharacters[characterId];
    if (!character) return false;
    return expression === 'normal' ? Boolean(character.image)
        : expression === 'exploded' ? Boolean(character.explosionImage)
        : false;
}

// Returns an <img> for a character. The alt text is empty by default because
// the surrounding control usually names the character already.
function renderCharacter(characterId, { alt = '', exploded = false } = {}) {
    if (!Object.hasOwn(gameCharacters, characterId)) {
        throw new Error(`Unknown character: ${characterId}`);
    }
    const character = gameCharacters[characterId];
    const expression = exploded ? 'exploded' : 'normal';
    if (!characterSupports(characterId, expression)) {
        throw new Error(`${character.label} does not support the ${expression} expression.`);
    }
    const image = document.createElement('img');
    image.src = exploded ? character.explosionImage : character.image;
    image.alt = alt;
    image.className = exploded ? 'character exploded' : 'character';
    image.dataset.character = characterId;
    return image;
}
