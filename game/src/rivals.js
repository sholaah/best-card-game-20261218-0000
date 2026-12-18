// rivals.js — the twelve rival dalangs of the campaign.
// Each rival is a person, not a difficulty number: a name, a village, a
// favoured suit, an AI personality the player can learn to read, a deck
// power curve, and lines for the moments that matter. The silhouette numbers
// feed the procedural puppet portrait, so no two rivals share a profile.

export const PERSONALITIES = {
  aggressive: 'leads with the biggest shadow it owns and dares you to answer',
  patient: 'blocks as cheaply as possible and saves its giants for the kill',
  trickster: 'switches suits to break your chains and bluffs with pairs',
  miser: 'hoards Koin, sparks its combo, and wins on accumulated chains',
  healer: 'leans on Melati shadows and outlasts you',
  storm: 'rides Ombak draws, always holding more cards than you',
};

export const RIVALS = [
  {
    id: 'mbok-sari', name: 'Mbok Sari', village: 'Desa Melati', personality: 'healer',
    favoredSuits: ['melati'], power: 0.08, life: 24,
    silhouette: { headdress: 3, nose: 0.42, shoulders: 0.62, armBend: 0.9, hue: 42 },
    intro: 'Sit, child. The lamp is kind to beginners.',
    winLine: 'The flowers remember you kindly.',
    loseLine: 'Again, when your hands stop shaking.',
    taunt: 'My shadow smells of jasmine. Yours?',
  },
  {
    id: 'pak-keris', name: 'Pak Keris', village: 'Kampung Besi', personality: 'aggressive',
    favoredSuits: ['keris'], power: 0.16, life: 26,
    silhouette: { headdress: 2, nose: 0.6, shoulders: 1.05, armBend: 0.3, hue: 8 },
    intro: 'No riddles. My dagger casts the longest shadow here.',
    winLine: 'A clean cut. I respect it.',
    loseLine: 'You brought a flower to a knife fight.',
    taunt: 'Beat the blade AND its shadow, if you can.',
  },
  {
    id: 'juragan-koin', name: 'Juragan Koin', village: 'Pasar Malam', personality: 'miser',
    favoredSuits: ['koin'], power: 0.22, life: 26,
    silhouette: { headdress: 4, nose: 0.55, shoulders: 1.15, armBend: 0.5, hue: 45 },
    intro: 'Every shadow has a price. I collect.',
    winLine: 'Expensive lesson. Well bought.',
    loseLine: 'Interest accrues, little dalang.',
    taunt: 'Count my coins. Then count your chances.',
  },
  {
    id: 'nyi-ombak', name: 'Nyi Ombak', village: 'Pesisir Kidul', personality: 'storm',
    favoredSuits: ['ombak'], power: 0.28, life: 28,
    silhouette: { headdress: 3, nose: 0.48, shoulders: 0.7, armBend: 1.1, hue: 174 },
    intro: 'The sea always draws another card.',
    winLine: 'The tide respects a steady hand.',
    loseLine: 'Drowned in options, were you?',
    taunt: 'My hand is a harbour. Yours is a puddle.',
  },
  {
    id: 'ki-ageng', name: 'Ki Ageng', village: 'Gunung Lawu', personality: 'patient',
    favoredSuits: ['melati', 'ombak'], power: 0.34, life: 30,
    silhouette: { headdress: 5, nose: 0.72, shoulders: 0.78, armBend: 0.65, hue: 36 },
    intro: 'I have blocked a thousand shadows. Show me yours.',
    winLine: 'Patience, answered by patience. Good.',
    loseLine: 'You spent your giants on my pebbles.',
    taunt: 'Cheap blocks. Expensive endings.',
  },
  {
    id: 'sinden-rara', name: 'Sinden Rara', village: 'Kota Gamelan', personality: 'trickster',
    favoredSuits: ['keris', 'melati'], power: 0.4, life: 28,
    silhouette: { headdress: 4, nose: 0.4, shoulders: 0.6, armBend: 1.2, hue: 330 },
    intro: 'Guess my suit. Wrong. Guess again.',
    winLine: 'You heard the song under the song.',
    loseLine: 'The melody was never where you looked.',
    taunt: 'Chains break so prettily, do they not?',
  },
  {
    id: 'raksasa-boma', name: 'Boma Sang Raksasa', village: 'Hutan Larangan', personality: 'aggressive',
    favoredSuits: ['keris', 'koin'], power: 0.46, life: 34,
    silhouette: { headdress: 2, nose: 0.95, shoulders: 1.35, armBend: 0.25, hue: 16 },
    intro: 'SMALL DALANG. BIG SHADOW. CHOOSE.',
    winLine: 'Hm. The small one stands tall.',
    loseLine: 'CRUSHED. AS EXPECTED.',
    taunt: 'MY SHADOW HAS ITS OWN SHADOW.',
  },
  {
    id: 'dewi-sekar', name: 'Dewi Sekar', village: 'Taman Sari', personality: 'healer',
    favoredSuits: ['melati', 'koin'], power: 0.52, life: 30,
    silhouette: { headdress: 6, nose: 0.38, shoulders: 0.62, armBend: 1.0, hue: 50 },
    intro: 'Every wound you deal me blooms shut.',
    winLine: 'Even gardens bow to a true dalang.',
    loseLine: 'You cannot out-cut a garden.',
    taunt: 'Hit me. I will heal. Hit me again.',
  },
  {
    id: 'patih-wira', name: 'Patih Wira', village: 'Keraton Wetan', personality: 'patient',
    favoredSuits: ['koin', 'keris'], power: 0.58, life: 32,
    silhouette: { headdress: 5, nose: 0.58, shoulders: 0.92, armBend: 0.45, hue: 28 },
    intro: 'The court watches. Waste nothing.',
    winLine: 'The court approves of your economy.',
    loseLine: 'The court notes your extravagance.',
    taunt: 'I answer exactly. Never more.',
  },
  {
    id: 'badai-selatan', name: 'Badai Selatan', village: 'Samudra Hindia', personality: 'storm',
    favoredSuits: ['ombak', 'keris'], power: 0.64, life: 32,
    silhouette: { headdress: 3, nose: 0.66, shoulders: 1.0, armBend: 0.85, hue: 196 },
    intro: 'I do not hold cards. I hold weather.',
    winLine: 'You sailed through me. Remarkable.',
    loseLine: 'The storm keeps what it catches.',
    taunt: 'Another draw. Another wave. Another shadow.',
  },
  {
    id: 'sang-penipu', name: 'Sang Penipu', village: 'Tidak Ada di Peta', personality: 'trickster',
    favoredSuits: ['keris', 'ombak', 'melati', 'koin'], power: 0.72, life: 34,
    silhouette: { headdress: 6, nose: 1.0, shoulders: 0.8, armBend: 1.3, hue: 268 },
    intro: 'I am whichever dalang you fear most.',
    winLine: 'Ah. You saw through the screen itself.',
    loseLine: 'You dueled my shadow. I was elsewhere.',
    taunt: 'NEXT is a lie. THEN is a worse one.',
  },
  {
    id: 'dalang-agung', name: 'Dalang Agung', village: 'Di Balik Kelir', personality: 'patient',
    favoredSuits: ['keris', 'melati'], power: 0.82, life: 38,
    silhouette: { headdress: 6, nose: 0.52, shoulders: 1.1, armBend: 0.55, hue: 44 },
    intro: 'Every shadow you cast, I taught the lamp to make.',
    winLine: 'Then the screen is yours. Guard it well.',
    loseLine: 'The lamp still answers to me.',
    taunt: 'Beat the figure. Beat the shadow. Beat the hand.',
  },
];

export const rivalById = (id) => RIVALS.find((r) => r.id === id);

/** The player: a young dalang with a name the campaign can grow into. */
export const PLAYER = {
  id: 'you', name: 'Kamu', title: 'dalang muda', life: 30,
  silhouette: { headdress: 3, nose: 0.5, shoulders: 0.85, armBend: 0.8, hue: 38 },
};
