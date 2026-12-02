// Every word the player sees or hears, in each language.
// The first time, the game asks which language to use. The choice is remembered on that
// device and can be changed on the settings screen.
// To add a language, copy one block, translate it, and add it to TEXT and LANGUAGES at the bottom.

import { CONFIG } from './config.js';

const es = {
  play: 'Jugar',
  endless: '♾️ Reto',
  playAgain: 'Jugar otra vez',
  scoresButton: '🏆 Récords',
  scoresTitle: '🏆 Récords del reto',
  home: 'Inicio',
  danceParty: '¡A bailar!',
  myStickers: 'Mis premios',
  myWorld: 'Mi mundo',
  openGift: 'Abrir regalo',
  buildFor: (name) => `Construir para ${name}`,
  giftFor: (name) => `¡Un regalo para ${name}!`,
  visitIsland: 'Ver mi castillo',
  islandReady: '¡Tu castillo está creciendo!',
  newLand: '¡Ganaste un nuevo terreno!', exploreLand: 'Explorar mi terreno', moreSurprises: 'Más sorpresas por descubrir',
  worldMakeRoom: 'Quita algunos bloques para hacer espacio.',
  placeGift: 'Poner aquí',
  giftPlaced: (name) => `En tu castillo: ${name}`,
  worldBack: 'Volver',
  worldStart: '¡Construye! Juega para ganar regalos y más espacio.',
  worldChoose: '¡Elige uno para construir!',
  worldTouch: '¡Toca una creación para levantarla!',
  worldChange: 'Cambiar',
  chooseActivity: 'Elegir juego',
  moreSettings: 'Idioma, sonido y más',
  worldMove: 'Dejar aquí',
  worldPlace: '¡Toca un círculo para ponerla!',
  worldColors: 'Colores', worldColorHint: '¡Elige tu color favorito!', worldOriginal: 'Original',
  worldColorNames: { default: 'Colores originales', pink: 'Castillo rosa', blue: 'Castillo azul', green: 'Castillo verde', purple: 'Castillo morado', orange: 'Castillo naranja' },
  worldMade: ['¡Mira lo que creaste!', '¡Tu mundo está creciendo!', '¡Qué bonito quedó!'],
  worldChanged: ['¡Un nuevo estilo!', '¡Así te gusta!'],
  worldPraise: ['¡Bravo!', '¡Genial!', '¡Excelente!', '¡Muy bien!'],
  worldCreations: 'Tus creaciones',
  worldBlocks: 'Bloques', worldDone: 'Listo', worldUndo: 'Deshacer',
  worldZoomIn: 'Acercar', worldZoomOut: 'Alejar', worldSeeAll: 'Ver todo', worldExplore: 'Desliza para explorar',
  worldCenter: 'Mi castillo', worldNewSpace: 'Más espacio →',
  worldYards: 'Tus patios', worldYardNames: ['Mi castillo', 'Patio del jardín', 'Patio de la torre', 'Patio de aventuras'],
  worldGrow: 'Juega para abrir otro patio',
  worldBlockNames: { stone: 'Bloque azul', rose: 'Bloque rosa', grass: 'Bloque verde', erase: 'Quitar un bloque' },
  worldBuildHint: '¡Toca para construir! Toca un bloque para apilar.',
  worldEraseHint: 'Toca una torre de bloques para quitar el de arriba.',
  playToBuild: 'Jugar y construir',
  newSticker: '¡Un premio para ti!',
  partyJump: '¡A saltar!',
  partyNext: 'Saltar la fiesta',
  chancesLeft: (count) => `${count} ${count === 1 ? 'oportunidad' : 'oportunidades'}`,
  partyFinale: '¡Eres una estrella!',
  partyPop: '¡Revienta las burbujas!',
  partyPopBubble: 'Revienta la burbuja',
  partyPopped: n => `¡Reventaste ${n} ${n === 1 ? 'burbuja' : 'burbujas'}!`,
  finishRun: 'Terminar y bailar',
  roundFinished: '¡Lo lograste!',
  save: 'Guardar',
  paused: 'En pausa',
  resume: 'Seguir',
  hint: 'Toca la puerta correcta',
  labelPlayMode: 'Cómo jugar',
  playModes: { pick: 'Elige puertas', run: 'Corre y elige' },
  playModeNotes: { pick: 'Sin prisa', run: 'Sin fin · 3 oportunidades' },
  noScores: 'Todavía no hay puntajes. ¡Sé el primero!',
  nameLabel: '¡Entraste a los mejores puntajes! Escribe tu nombre:',
  defaultName: 'Jugador',
  scoreBefore: '¡Acertaste ',
  scoreAfter: '!',
  allUnlocked: '¡Todos los personajes desbloqueados!',
  cannotShow: 'Lo sentimos, este dispositivo no puede mostrar el juego.',
  noVoice: 'Este dispositivo no tiene voz en español, así que no habla. Las preguntas salen escritas.',
  labelScore: 'Estrellas',
  labelSettings: 'Ajustes',
  labelRotate: 'Pon el teléfono derecho para jugar',
  settingsTitle: '⚙️ Ajustes',
  privacyButton: 'Privacidad y créditos',
  howToPlay: 'Cómo jugar',
  tutorialTitle: '¡Vamos a practicar!',
  tutorialTap: 'Toca otra puerta para moverte.',
  tutorialSwipe: 'Ahora desliza el dedo hacia un lado.',
  tutorialDone: '¡Ya sabes moverte!',
  tutorialSkip: 'Saltar práctica',
  settingSpeed: 'Velocidad',
  settingSound: 'Sonido',
  settingMusic: 'Música',
  soundControls: 'Volumen',
  settingMaster: 'Volumen general',
  settingVoice: 'Voz',
  settingEffects: 'Efectos',
  labelMasterVolume: 'Volumen general',
  labelVoiceVolume: 'Volumen de la voz',
  labelEffectsVolume: 'Volumen de los efectos',
  settingLanguage: 'Idioma',
  soundOn: '🔊 Con sonido',
  soundOff: '🔇 Sin sonido',
  done: 'Listo',
  labelSound: 'Activar o quitar el sonido',
  labelMusic: 'Poner o quitar la música',
  labelMusicVolume: 'Volumen de la música',
  labelPause: 'Pausa',
  labelRepeat: 'Repetir la pregunta',
  help: 'Ayuda',
  labelHelp: 'Escucha la pregunta o cuenta conmigo',
  paces: { slow: '🐢 Lento', normal: 'Normal', fast: '🐇 Rápido' },
  points: (n) => (n === 1 ? '1 punto' : `${n} puntos`),
  bestRun: (n) => `Récord sin fin: ${n}`,
  toUnlock: (need, name) => `${need === 1 ? 'Falta' : 'Faltan'} ${need} ⭐ para desbloquear: ${name}`,
  lockedLabel: (name, cost) => `${name}, bloqueado. Necesita ${cost} puntos.`,
  unlocked: (name) => `¡Desbloqueaste: ${name}!`,
  overTitle: {
    amazing: '¡Increíble!',
    great: '¡Muy bien!',
    nice: '¡Buen trabajo!',
    zero: '¡Sigue intentando!',
  },

  // The games on the start screen.
  games: {
    numbers: 'Números',
    colors: 'Colores',
    princess: 'Princesa',
    animals: 'Animales',
    fruit: 'Frutas',
    shapes: 'Figuras',
    patterns: 'Patrones',
  },

  // The age buttons on the start screen.
  ages: { 3: '3–4 años', 4: '4–5 años', 5: '5–6 años' },
  labelAge: 'Grupo de edad aproximada',
  ageSettings: 'Edad y ajustes',
  chooseAge: 'Elige su grupo de edad',
  ageHelp: 'Una edad aproximada está bien. El juego se adapta poco a poco.',

  // The ten levels of the chosen game.
  labelLevels: 'Niveles',
  levelLabel: (n) => `Nivel ${n}`,
  levelDone: (n) => `¡Nivel ${n}!`,
  levelCleared: (n) => `⭐ ¡Pasaste el nivel ${n}!`,
  levelAgain: (n, need) => `Nivel ${n}: con ${need} ⭐ pasas al siguiente`,
  allCleared: '🏆 ¡Pasaste los 10 niveles!',
  advancedTitle: 'Para adultos o niños avanzados',

  // The support page, for grown-ups.
  supportButton: '❤️ Apoyar el juego',
  supportTitle: '❤️ Apoya el juego',
  supportText:
    'Este juego es gratis y no tiene anuncios, y así se va a quedar. Si quieres apoyar el juego, puedes dejar una propina opcional de una sola vez. No es una suscripción y no desbloquea contenido.',
  supportThanks: '¡Gracias!',
  tipSmall: 'Propina pequeña',
  tipMedium: 'Propina mediana',
  tipLarge: 'Propina grande',
  tipLoading: 'Cargando opciones de Apple…',
  tipPurchasing: 'Completa la confirmación de Apple. Puedes cancelar.',
  tipRetry: 'Volver a intentar',
  gateAnswer: 'Escribe la respuesta',
  gateContinue: 'Continuar',
  tipMessages: {
    purchased: 'Gracias por apoyar el juego. Tu propina se completó.',
    cancelled: 'Cancelaste la compra. No se envió ninguna propina.',
    pending: 'La compra está pendiente de aprobación de Apple. No necesitas intentarlo otra vez.',
    unavailable: 'No se pueden cargar las propinas ahora. Revisa tu conexión e inténtalo más tarde. Puedes seguir jugando gratis.',
    restricted: 'Las compras no están disponibles con los ajustes de este dispositivo. El juego sigue siendo gratis.',
    auth: 'Para continuar, vuelve a responder la pregunta para adultos.',
    priceChanged: 'La tienda o el precio cambió. Vuelve a entrar para ver los precios actuales.',
    busy: 'Hay una compra en curso. Espera a que termine.',
    unverified: 'No pudimos verificar la compra. Revisa tu historial de compras de Apple antes de volver a intentarlo.',
    failed: 'No se pudo confirmar la propina. Revisa tu historial de compras de Apple antes de volver a intentarlo.',
  },
  gateTitle: 'Solo para adultos',
  gateAsk: (a, b) => `¿Cuánto es ${a} × ${b}?`,
  back: 'Volver',

  // Erasing saved progress, for grown-ups. Each thing that can be erased has the name on
  // its button and the question asked before it is erased.
  eraseButton: 'Borrar progreso',
  eraseTitle: 'Borrar progreso',
  eraseText: '¿Qué quieres borrar? Lo que borres no se puede recuperar.',
  eraseLevelsAge: (age) => `Progreso de ${age}`,
  eraseLevelsAgeAsk: (age) =>
    `¿Borrar el aprendizaje, los premios y los mundos de los personajes para ${age}? Los otros grupos de edad no cambian.`,
  eraseLevelsAll: 'Progreso de todos los grupos de edad',
  eraseLevelsAllAsk: '¿Borrar el aprendizaje, los premios y los mundos de los personajes, para todos los grupos de edad?',
  eraseScores: 'Récords del reto',
  eraseScoresAsk: '¿Borrar todos los récords del reto? El aprendizaje no cambia.',
  eraseAll: 'Todo, para empezar de cero',
  eraseAllAsk:
    '¿Borrar todo? Se borran el aprendizaje, los premios, los mundos de los personajes, los récords y los puntos, con los personajes que esos puntos desbloquearon. La práctica del principio vuelve a salir. Solo se quedan los ajustes (idioma, sonido y velocidad).',
  eraseYes: 'Sí, borrar',
  eraseNo: 'No, volver',
  eraseDone: 'Listo, se borró.',
  wordMore: 'más',
  wordFewer: 'menos',

  colorNames: {
    red: 'rojo',
    blue: 'azul',
    yellow: 'amarillo',
    green: 'verde',
    orange: 'naranja',
    purple: 'morado',
    pink: 'rosa',
    brown: 'café',
    black: 'negro',
    white: 'blanco',
  },

  // The things shown to count: [one, many, 'f' for "una ..." words or 'm' for "un ..." words].
  items: {
    apple: ['manzana', 'manzanas', 'f'],
    star: ['estrella', 'estrellas', 'f'],
    ball: ['pelota', 'pelotas', 'f'],
    flower: ['flor', 'flores', 'f'],
    strawberry: ['fresa', 'fresas', 'f'],
    butterfly: ['mariposa', 'mariposas', 'f'],
    frog: ['rana', 'ranas', 'f'],
    fingers: ['dedo', 'dedos', 'm'],
  },

  // Princess things and shapes, each with its "el" or "la".
  nouns: {
    crown: ['la', 'corona'],
    castle: ['el', 'castillo'],
    unicorn: ['el', 'unicornio'],
    dress: ['el', 'vestido'],
    ring: ['el', 'anillo'],
    wand: ['la', 'varita'],
    shoe: ['el', 'zapato'],
    rose: ['la', 'rosa'],
    frog: ['la', 'rana'],
    gem: ['la', 'joya'],
    fairy: ['el', 'hada'],
    dragon: ['el', 'dragón'],
    key: ['la', 'llave'],
    dog: ['el', 'perro'],
    cat: ['el', 'gato'],
    cow: ['la', 'vaca'],
    duck: ['el', 'pato'],
    pig: ['el', 'cerdo'],
    horse: ['el', 'caballo'],
    chicken: ['la', 'gallina'],
    rabbit: ['el', 'conejo'],
    fish: ['el', 'pez'],
    bird: ['el', 'pájaro'],
    sheep: ['la', 'oveja'],
    lion: ['el', 'león'],
    elephant: ['el', 'elefante'],
    monkey: ['el', 'mono'],
    apple: ['la', 'manzana'],
    banana: ['el', 'plátano'],
    strawberry: ['la', 'fresa'],
    orange: ['la', 'naranja'],
    watermelon: ['la', 'sandía'],
    pineapple: ['la', 'piña'],
    pear: ['la', 'pera'],
    lemon: ['el', 'limón'],
    peach: ['el', 'durazno'],
    mango: ['el', 'mango'],
    coconut: ['el', 'coco'],
    avocado: ['el', 'aguacate'],
    kiwi: ['el', 'kiwi'],
    circle: ['el', 'círculo'],
    square: ['el', 'cuadrado'],
    triangle: ['el', 'triángulo'],
    star: ['la', 'estrella'],
    heart: ['el', 'corazón'],
    rectangle: ['el', 'rectángulo'],
    oval: ['el', 'óvalo'],
    diamond: ['el', 'rombo'],
    hexagon: ['el', 'hexágono'],
  },

  // What the voice says. Numbers are written as digits; the voice reads them as words.
  say: {
    go: '¡Vamos!',
    matchAmount: 'Busca la misma cantidad.',
    isAmount: (n) => `Hay ${n}.`,
    findIt: ([article, noun]) => `Busca ${article} ${noun}`,
    hereIs: ([article, noun]) => `Aquí está ${article} ${noun}`,
    same: (n, [one, many, g]) =>
      n === 1
        ? `${g === 'm' ? 'Un' : 'Una'} ${one}. ¿Dónde hay ${g === 'm' ? 'uno' : 'una'}?`
        : `${n} ${many}. ¿Dónde hay ${n}?`,
    count: ([, many, g]) => `¿${g === 'm' ? 'Cuántos' : 'Cuántas'} ${many} hay?`,
    find: (n) => `¿Dónde hay ${n}?`,
    more: '¿Dónde hay más?',
    fewer: '¿Dónde hay menos?',
    isMore: (n) => `Aquí hay más. Hay ${n}.`,
    isFewer: (n) => `Aquí hay menos. Hay ${n}.`,
    after: (n) => `¿Qué número sigue después del ${n}?`,
    isAfter: (n, next) => `Después del ${n} sigue el ${next}`,
    next: '¿Qué sigue?',
    add: (a, b) => `¿Cuánto es ${a} más ${b}?`,
    color: (name) => `Busca el color ${name}`,
    isCount: (n, [one, many, g]) => (n === 1 ? `Hay ${g === 'm' ? 'un' : 'una'} ${one}` : `Hay ${n} ${many}`),
    isFind: (n) => `Aquí hay ${n}`,
    isAdd: (a, b, sum) => `${a} más ${b} son ${sum}`,
    isColor: (name) => `Este es el ${name}`,
    praise: ['¡Muy bien!', '¡Bravo!', '¡Eso es!', '¡Genial!', '¡Sí!', '¡Excelente!'],
    finish: (n) => (n === 1 ? '¡Ganaste una estrella!' : `¡Ganaste ${n} estrellas!`),
    finishZero: '¡Buen intento! Vamos otra vez.',
  },
};

const en = {
  play: 'Play',
  endless: '♾️ Challenge',
  playAgain: 'Play again',
  scoresButton: '🏆 High scores',
  scoresTitle: '🏆 Challenge high scores',
  home: 'Home',
  danceParty: 'Dance party!',
  myStickers: 'My stickers',
  myWorld: 'My world',
  openGift: 'Open gift',
  buildFor: (name) => `Build for ${name}`,
  giftFor: (name) => `A gift for ${name}!`,
  visitIsland: 'Visit castle',
  islandReady: 'Your castle is growing!',
  newLand: 'You earned new land!', exploreLand: 'Explore my new land', moreSurprises: 'More surprises to discover',
  worldMakeRoom: 'Remove a few blocks to make room.',
  placeGift: 'Place it',
  giftPlaced: (name) => `In your castle: ${name}`,
  worldBack: 'Back',
  worldStart: 'Build! Play for gifts and more space.',
  worldChoose: 'Choose one to build!',
  worldTouch: 'Tap a creation to pick it up!',
  worldChange: 'Change',
  chooseActivity: 'Choose game',
  moreSettings: 'Language, sound & more',
  worldMove: 'Leave here',
  worldPlace: 'Tap a circle to put it down!',
  worldColors: 'Colors', worldColorHint: 'Pick your favorite color!', worldOriginal: 'Original',
  worldColorNames: { default: 'Original colors', pink: 'Pink castle', blue: 'Blue castle', green: 'Green castle', purple: 'Purple castle', orange: 'Orange castle' },
  worldMade: ['Look what you made!', 'Your world is growing!', 'What a lovely place!'],
  worldChanged: ['A new look!', 'Just how you like it!'],
  worldPraise: ['Awesome!', 'Super!', 'Well done!', 'Great job!'],
  worldCreations: 'Your creations',
  worldBlocks: 'Blocks', worldDone: 'Done', worldUndo: 'Undo',
  worldZoomIn: 'Zoom in', worldZoomOut: 'Zoom out', worldSeeAll: 'See all', worldExplore: 'Swipe to explore',
  worldCenter: 'My castle', worldNewSpace: 'More space →',
  worldYards: 'Your courtyards', worldYardNames: ['My castle', 'Garden yard', 'Tower yard', 'Adventure yard'],
  worldGrow: 'Play to open another courtyard',
  worldBlockNames: { stone: 'Blue block', rose: 'Pink block', grass: 'Green block', erase: 'Remove a block' },
  worldBuildHint: 'Tap to build! Tap a block to stack.',
  worldEraseHint: 'Tap a stack to take off the top block.',
  playToBuild: 'Play & build',
  newSticker: 'A sticker for you!',
  partyJump: 'Make us jump!',
  partyNext: 'Skip party',
  chancesLeft: (count) => `${count} ${count === 1 ? 'chance' : 'chances'} left`,
  partyFinale: 'You’re a star!',
  partyPop: 'Pop the bubbles!',
  partyPopBubble: 'Pop the bubble',
  partyPopped: n => `You popped ${n} ${n === 1 ? 'bubble' : 'bubbles'}!`,
  finishRun: 'Finish & dance',
  roundFinished: 'You made it!',
  save: 'Save',
  paused: 'Paused',
  resume: 'Keep going',
  hint: 'Tap the right door',
  labelPlayMode: 'How to play',
  playModes: { pick: 'Pick doors', run: 'Run & choose' },
  playModeNotes: { pick: 'Take your time', run: 'Endless · 3 chances' },
  noScores: 'No scores yet. Be the first!',
  nameLabel: 'You made the high scores! Type your name:',
  defaultName: 'Player',
  scoreBefore: 'You got ',
  scoreAfter: ' right!',
  allUnlocked: 'All characters unlocked!',
  cannotShow: 'Sorry, this device cannot show the game.',
  noVoice: 'This device has no English voice, so it will not talk. The questions are shown in writing.',
  labelScore: 'Stars',
  labelSettings: 'Settings',
  labelRotate: 'Turn the phone upright to play',
  settingsTitle: '⚙️ Settings',
  privacyButton: 'Privacy and credits',
  howToPlay: 'How to play',
  tutorialTitle: 'Let’s practice!',
  tutorialTap: 'Tap another door to move.',
  tutorialSwipe: 'Now slide your finger to one side.',
  tutorialDone: 'You’re ready to move!',
  tutorialSkip: 'Skip practice',
  settingSpeed: 'Speed',
  settingSound: 'Sound',
  settingMusic: 'Music',
  soundControls: 'Sound controls',
  settingMaster: 'Overall volume',
  settingVoice: 'Voice',
  settingEffects: 'Sound effects',
  labelMasterVolume: 'Overall volume',
  labelVoiceVolume: 'Voice volume',
  labelEffectsVolume: 'Sound effects volume',
  settingLanguage: 'Language',
  soundOn: '🔊 Sound on',
  soundOff: '🔇 Sound off',
  done: 'Done',
  labelSound: 'Sound on or off',
  labelMusic: 'Music on or off',
  labelMusicVolume: 'Music volume',
  labelPause: 'Pause',
  labelRepeat: 'Say the question again',
  help: 'Help',
  labelHelp: 'Hear the question or count with me',
  paces: { slow: '🐢 Slow', normal: 'Normal', fast: '🐇 Fast' },
  points: (n) => (n === 1 ? '1 point' : `${n} points`),
  bestRun: (n) => `Endless best: ${n}`,
  toUnlock: (need, name) => `${need} more ⭐ to unlock: ${name}`,
  lockedLabel: (name, cost) => `${name}, locked. Needs ${cost} points.`,
  unlocked: (name) => `You unlocked: ${name}!`,
  overTitle: {
    amazing: 'Amazing!',
    great: 'Great job!',
    nice: 'Good work!',
    zero: 'Keep trying!',
  },

  games: {
    numbers: 'Numbers',
    colors: 'Colors',
    princess: 'Princess',
    animals: 'Animals',
    fruit: 'Fruit',
    shapes: 'Shapes',
    patterns: 'Patterns',
  },

  ages: { 3: 'Ages 3–4', 4: 'Ages 4–5', 5: 'Ages 5–6' },
  labelAge: 'Approximate age group',
  ageSettings: 'Age & settings',
  chooseAge: 'Choose their age group',
  ageHelp: 'An approximate age is fine. The game adjusts gradually as they play.',

  labelLevels: 'Levels',
  levelLabel: (n) => `Level ${n}`,
  levelDone: (n) => `Level ${n}!`,
  levelCleared: (n) => `⭐ You cleared level ${n}!`,
  levelAgain: (n, need) => `Level ${n}: get ${need} ⭐ to move on`,
  allCleared: '🏆 You cleared all 10 levels!',
  advancedTitle: 'For grown-ups or advanced kids',

  supportButton: '❤️ Support the game',
  supportTitle: '❤️ Support the game',
  supportText:
    'This game is free and has no ads, and it will stay that way. You can support it with an optional one-time tip. It is not a subscription and does not unlock game content.',
  supportThanks: 'Thank you!',
  tipSmall: 'Small tip',
  tipMedium: 'Medium tip',
  tipLarge: 'Large tip',
  tipLoading: 'Loading options from Apple…',
  tipPurchasing: 'Complete Apple’s confirmation. You can cancel.',
  tipRetry: 'Try again',
  gateAnswer: 'Enter the answer',
  gateContinue: 'Continue',
  tipMessages: {
    purchased: 'Thank you for supporting the game. Your tip is complete.',
    cancelled: 'You cancelled the purchase. No tip was sent.',
    pending: 'The purchase is waiting for Apple approval. You do not need to try again.',
    unavailable: 'Tips cannot load right now. Check your connection and try later. You can keep playing for free.',
    restricted: 'Purchases are unavailable with this device’s settings. The game remains free.',
    auth: 'Please answer the grown-up question again to continue.',
    priceChanged: 'The storefront or price changed. Reopen this page to see current prices.',
    busy: 'A purchase is already in progress. Please wait for it to finish.',
    unverified: 'We could not verify the purchase. Check your Apple purchase history before trying again.',
    failed: 'The tip could not be confirmed. Check your Apple purchase history before trying again.',
  },
  gateTitle: 'Grown-ups only',
  gateAsk: (a, b) => `What is ${a} × ${b}?`,
  back: 'Back',

  eraseButton: 'Erase progress',
  eraseTitle: 'Erase progress',
  eraseText: 'What do you want to erase? Erased things cannot be brought back.',
  eraseLevelsAge: (age) => `Progress for ${age.toLowerCase()}`,
  eraseLevelsAgeAsk: (age) =>
    `Erase the learning progress, stickers and character worlds for ${age.toLowerCase()}? The other age groups do not change.`,
  eraseLevelsAll: 'Progress for every age group',
  eraseLevelsAllAsk: 'Erase the learning progress, stickers and character worlds for every age group?',
  eraseScores: 'Challenge high scores',
  eraseScoresAsk: 'Erase all the challenge high scores? Learning progress does not change.',
  eraseAll: 'Everything, to start over',
  eraseAllAsk:
    'Erase everything? The learning progress, stickers, character worlds, high scores and points are erased, along with any characters those points unlocked. The first-level practice comes back. Only the settings stay (language, sound and speed).',
  eraseYes: 'Yes, erase',
  eraseNo: 'No, go back',
  eraseDone: 'Done. It was erased.',
  wordMore: 'more',
  wordFewer: 'fewer',

  colorNames: {
    red: 'red',
    blue: 'blue',
    yellow: 'yellow',
    green: 'green',
    orange: 'orange',
    purple: 'purple',
    pink: 'pink',
    brown: 'brown',
    black: 'black',
    white: 'white',
  },

  items: {
    apple: ['apple', 'apples'],
    star: ['star', 'stars'],
    ball: ['ball', 'balls'],
    flower: ['flower', 'flowers'],
    strawberry: ['strawberry', 'strawberries'],
    butterfly: ['butterfly', 'butterflies'],
    frog: ['frog', 'frogs'],
    fingers: ['finger', 'fingers'],
  },

  nouns: {
    crown: ['the', 'crown'],
    castle: ['the', 'castle'],
    unicorn: ['the', 'unicorn'],
    dress: ['the', 'dress'],
    ring: ['the', 'ring'],
    wand: ['the', 'wand'],
    shoe: ['the', 'shoe'],
    rose: ['the', 'rose'],
    frog: ['the', 'frog'],
    gem: ['the', 'gem'],
    fairy: ['the', 'fairy'],
    dragon: ['the', 'dragon'],
    key: ['the', 'key'],
    dog: ['the', 'dog'],
    cat: ['the', 'cat'],
    cow: ['the', 'cow'],
    duck: ['the', 'duck'],
    pig: ['the', 'pig'],
    horse: ['the', 'horse'],
    chicken: ['the', 'chicken'],
    rabbit: ['the', 'rabbit'],
    fish: ['the', 'fish'],
    bird: ['the', 'bird'],
    sheep: ['the', 'sheep'],
    lion: ['the', 'lion'],
    elephant: ['the', 'elephant'],
    monkey: ['the', 'monkey'],
    apple: ['the', 'apple'],
    banana: ['the', 'banana'],
    strawberry: ['the', 'strawberry'],
    orange: ['the', 'orange'],
    watermelon: ['the', 'watermelon'],
    pineapple: ['the', 'pineapple'],
    pear: ['the', 'pear'],
    lemon: ['the', 'lemon'],
    peach: ['the', 'peach'],
    mango: ['the', 'mango'],
    coconut: ['the', 'coconut'],
    avocado: ['the', 'avocado'],
    kiwi: ['the', 'kiwi'],
    circle: ['the', 'circle'],
    square: ['the', 'square'],
    triangle: ['the', 'triangle'],
    star: ['the', 'star'],
    heart: ['the', 'heart'],
    rectangle: ['the', 'rectangle'],
    oval: ['the', 'oval'],
    diamond: ['the', 'diamond'],
    hexagon: ['the', 'hexagon'],
  },

  say: {
    go: "Let's go!",
    matchAmount: 'Find the same number.',
    isAmount: (n) => n === 1 ? 'There is 1.' : `There are ${n}.`,
    findIt: ([article, noun]) => `Find ${article} ${noun}`,
    hereIs: ([article, noun]) => `Here is ${article} ${noun}`,
    same: (n, [one, many]) => (n === 1 ? `1 ${one}. Where is 1 dot?` : `${n} ${many}. Where are ${n} dots?`),
    count: ([, many]) => `How many ${many}?`,
    find: (n) => (n === 1 ? 'Where is 1 dot?' : `Where are ${n} dots?`),
    more: 'Which door has more?',
    fewer: 'Which door has fewer?',
    isMore: (n) => `This one has more. It has ${n}.`,
    isFewer: (n) => `This one has fewer. It has ${n}.`,
    after: (n) => `What number comes after ${n}?`,
    isAfter: (n, next) => `After ${n} comes ${next}`,
    next: 'What comes next?',
    add: (a, b) => `What is ${a} plus ${b}?`,
    color: (name) => `Find the color ${name}`,
    isCount: (n, [one, many]) => (n === 1 ? `There is 1 ${one}` : `There are ${n} ${many}`),
    isFind: (n) => (n === 1 ? 'Here is 1 dot' : `Here are ${n} dots`),
    isAdd: (a, b, sum) => `${a} plus ${b} is ${sum}`,
    isColor: (name) => `This one is ${name}`,
    praise: ['Great job!', 'Yes!', 'Well done!', 'Awesome!', 'You got it!', 'Super!'],
    finish: (n) => (n === 1 ? 'You got 1 star!' : `You got ${n} stars!`),
    finishZero: "Good try! Let's go again.",
  },
};

const TEXT = { es, en };

// The languages to choose from, each named in its own language, with the flag of the
// country its voice comes from (the pictures a child can pick by).
export const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'es', label: 'Español', flag: '🇲🇽' },
];

let current = TEXT[CONFIG.language] ? CONFIG.language : 'en';

// The words in use right now. setLanguage() swaps them in place,
// so every file that imported "t" sees the new language at once.
export const t = { ...TEXT[current] };

export function getLanguage() {
  return current;
}

export function setLanguage(code) {
  if (!TEXT[code]) return current;
  current = code;
  Object.assign(t, TEXT[code]);
  return current;
}

// A character's name can be one word for every language ('Apple')
// or one per language ({ es: 'Manzana', en: 'Apple' }).
export function nameOf(def) {
  if (typeof def.name === 'string') return def.name;
  return def.name?.[current] ?? Object.values(def.name ?? {})[0] ?? def.id;
}

// What the voice asks for a question, and what it says to show the right answer.
export function askText(question) {
  const { say } = t;
  if (question.doors === 'objects') return say.matchAmount;
  if (question.kind === 'same') return say.same(question.answer, t.items[question.item]);
  if (question.kind === 'count') return say.count(t.items[question.item]);
  if (question.kind === 'find') return say.find(question.answer);
  if (question.kind === 'more') return say.more;
  if (question.kind === 'fewer') return say.fewer;
  if (question.kind === 'after') return say.after(question.n);
  if (question.kind === 'pattern') return say.next;
  if (question.kind === 'color') return say.color(t.colorNames[question.answer]);
  if (question.kind === 'thing' || question.kind === 'shape') return say.findIt(t.nouns[question.answer]);
  return say.add(question.a, question.b);
}

export function answerText(question) {
  const { say } = t;
  if (question.doors === 'objects') return t.items[question.doorItem]
    ? say.isCount(question.answer, t.items[question.doorItem]) : say.isAmount(question.answer);
  if (question.kind === 'same' || question.kind === 'count') return say.isCount(question.answer, t.items[question.item]);
  if (question.kind === 'find') return say.isFind(question.answer);
  if (question.kind === 'more') return say.isMore(question.answer);
  if (question.kind === 'fewer') return say.isFewer(question.answer);
  if (question.kind === 'after') return say.isAfter(question.n, question.answer);
  if (question.kind === 'pattern') {
    return question.of === 'colors' ? say.isColor(t.colorNames[question.answer]) : say.hereIs(t.nouns[question.answer]);
  }
  if (question.kind === 'color') return say.isColor(t.colorNames[question.answer]);
  if (question.kind === 'thing' || question.kind === 'shape') return say.hereIs(t.nouns[question.answer]);
  return say.isAdd(question.a, question.b, question.answer);
}

// Count the pictures in the banner, which may be different fruit from the matching doors.
export function countingAnswerText(question) {
  return answerText({ ...question, doors: undefined });
}

// What the voice says after a wrong answer. For small amounts it counts them out first
// ("1, 2, 3. Hay 3 flores."), the way a teacher would, so the last number is heard as the total.
export function spokenAnswer(question) {
  const counted = question.kind === 'same' || question.kind === 'count';
  if (counted && question.answer >= 2 && question.answer <= 5) {
    const counting = Array.from({ length: question.answer }, (_, i) => i + 1).join(', ');
    return `${counting}. ${answerText(question)}`;
  }
  return answerText(question);
}
