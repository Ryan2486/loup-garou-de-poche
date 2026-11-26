// Rôles, groupes de la composition et composition conseillée.

export const ROLES = {
  loup: {
    name: 'Loup-Garou',
    art: 'un',
    camp: 'loups',
    multi: true,
    desc: 'Chaque nuit, avec la meute, tu choisis un villageois à dévorer. Le jour, fais-toi passer pour un innocent.',
    tip: 'Tu découvriras tes complices pendant la nuit.',
  },
  infect: {
    name: 'Infect Père des Loups',
    art: 'l’',
    camp: 'loups',
    desc: 'Tu es un loup. Une fois dans la partie, tu peux infecter la victime de la meute au lieu de la tuer : elle devient loup-garou en secret.',
  },
  gml: {
    name: 'Grand Méchant Loup',
    art: 'le',
    camp: 'loups',
    desc: 'Tu es un loup. Tant qu’aucun loup, enfant sauvage ou chien-loup n’est mort, tu dévores une victime supplémentaire chaque nuit.',
  },
  villageois: {
    name: 'Villageois',
    art: 'un',
    camp: 'village',
    multi: true,
    desc: 'Tu n’as aucun pouvoir, seulement ta voix et ton flair. Démasque les loups pendant les votes.',
    tip: 'La nuit, tu tiens quand même le téléphone quelques secondes pour que personne ne devine ton rôle.',
  },
  villvill: {
    name: 'Villageois-Villageois',
    art: 'le',
    camp: 'village',
    desc: 'Tu es un simple villageois, et tout le monde le sait : ton rôle est affiché publiquement dès le début.',
  },
  voyante: {
    name: 'Voyante',
    art: 'la',
    camp: 'village',
    desc: 'Chaque nuit, tu découvres le vrai rôle d’un joueur de ton choix.',
    tip: 'Partage tes visions avec prudence : les loups te chercheront.',
  },
  sorciere: {
    name: 'Sorcière',
    art: 'la',
    camp: 'village',
    desc: 'Tu as deux potions, une seule fois chacune : la potion de vie sauve la victime des loups, la potion de mort élimine le joueur de ton choix.',
  },
  chasseur: {
    name: 'Chasseur',
    art: 'le',
    camp: 'village',
    desc: 'Quand tu meurs, de nuit comme de jour, tu tires une dernière balle : le joueur que tu désignes meurt avec toi.',
  },
  cupidon: {
    name: 'Cupidon',
    art: 'le',
    camp: 'village',
    desc: 'La première nuit, tu désignes deux amoureux (tu peux te choisir). Si l’un meurt, l’autre meurt de chagrin.',
    tip: 'Deux amoureux de camps opposés forment un camp à part : ils gagnent s’ils sont les deux derniers.',
  },
  salvateur: {
    name: 'Salvateur',
    art: 'le',
    camp: 'village',
    desc: 'Chaque nuit, tu protèges un joueur des loups. Tu peux te protéger toi-même, mais jamais le même joueur deux nuits de suite.',
  },
  petitefille: {
    name: 'Petite Fille',
    art: 'la',
    camp: 'village',
    desc: 'La nuit, tu peux espionner les loups. Tu apercevras peut-être l’un d’eux… mais s’ils te surprennent, c’est toi qu’ils dévorent.',
  },
  ancien: {
    name: 'Ancien',
    art: 'l’',
    camp: 'village',
    desc: 'Tu survis à la première attaque des loups. Mais si le village vote contre toi, tous les villageois perdent leurs pouvoirs.',
  },
  idiot: {
    name: 'Idiot du village',
    art: 'l’',
    camp: 'village',
    desc: 'Si le village vote contre toi, tu es épargné : ton rôle est révélé et tu perds ton droit de vote.',
  },
  bouc: {
    name: 'Bouc émissaire',
    art: 'le',
    camp: 'village',
    desc: 'En cas d’égalité au vote, c’est toi qui es éliminé à la place des ex æquo.',
  },
  renard: {
    name: 'Renard',
    art: 'le',
    camp: 'village',
    desc: 'Chaque nuit, tu flaires trois joueurs : tu sais si au moins un loup se cache parmi eux. Si ton flair ne trouve aucun loup, tu perds ton pouvoir.',
  },
  ours: {
    name: 'Montreur d’Ours',
    art: 'le',
    camp: 'village',
    desc: 'Chaque matin, ton ours grogne si l’un de tes deux voisins directs (vivants) est un loup-garou. Tout le monde l’entend.',
  },
  chevalier: {
    name: 'Chevalier à l’épée rouillée',
    art: 'le',
    camp: 'village',
    desc: 'Si les loups te dévorent, ton épée rouillée infecte le premier loup à ta gauche : il meurt la nuit suivante.',
  },
  corbeau: {
    name: 'Corbeau',
    art: 'le',
    camp: 'village',
    desc: 'Chaque nuit, tu peux désigner un suspect : au vote du lendemain, il commence avec deux voix contre lui.',
  },
  juge: {
    name: 'Juge bègue',
    art: 'le',
    camp: 'village',
    desc: 'Une fois dans la partie, tu peux décider qu’il y aura deux votes successifs le lendemain.',
  },
  servante: {
    name: 'Servante dévouée',
    art: 'la',
    camp: 'village',
    desc: 'Quand le village élimine quelqu’un, tu peux te révéler et prendre son rôle à sa place. Le rôle de l’éliminé reste secret.',
  },
  soeurs: {
    name: 'Sœur',
    art: 'une',
    camp: 'village',
    count: 2,
    desc: 'Vous êtes deux sœurs et vous vous connaissez. Faites-vous confiance.',
  },
  freres: {
    name: 'Frère',
    art: 'un',
    camp: 'village',
    count: 3,
    desc: 'Vous êtes trois frères et vous vous connaissez. Faites-vous confiance.',
  },
  enfant: {
    name: 'Enfant sauvage',
    art: 'l’',
    camp: 'village',
    desc: 'La première nuit, tu choisis un modèle. Tant qu’il vit, tu es villageois. S’il meurt, tu deviens loup-garou.',
  },
  chienloup: {
    name: 'Chien-Loup',
    art: 'le',
    camp: 'village',
    desc: 'La première nuit, tu choisis ton camp : fidèle chien du village ou loup-garou.',
  },
  voleur: {
    name: 'Voleur',
    art: 'le',
    camp: 'village',
    desc: 'La première nuit, tu découvres deux cartes restées hors jeu et tu peux échanger ton rôle contre l’une d’elles. Si les deux sont des loups, tu dois en prendre une.',
  },
  ange: {
    name: 'Ange',
    art: 'l’',
    camp: 'solo',
    desc: 'Tu gagnes seul si tu meurs pendant la première nuit ou au premier vote. Sinon, tu deviens un simple villageois.',
  },
  loupblanc: {
    name: 'Loup Blanc',
    art: 'le',
    camp: 'solo',
    desc: 'Tu chasses avec la meute, mais une nuit sur deux tu peux aussi dévorer un loup. Tu gagnes seulement si tu es le dernier survivant.',
  },
  flutiste: {
    name: 'Joueur de flûte',
    art: 'le',
    camp: 'solo',
    desc: 'Chaque nuit, tu charmes deux joueurs. Tu gagnes seul quand tous les survivants sont charmés.',
  },
  sectaire: {
    name: 'Abominable Sectaire',
    art: 'l’',
    camp: 'solo',
    desc: 'Le village est coupé en deux clans, Soleil et Lune. Tu gagnes seul quand tous les joueurs de l’autre clan sont morts.',
  },
};
export const GROUPS = [
  ['Loups-Garous', ['infect', 'gml']],
  [
    'Village',
    [
      'voyante',
      'sorciere',
      'chasseur',
      'cupidon',
      'salvateur',
      'petitefille',
      'ancien',
      'idiot',
      'bouc',
      'renard',
      'ours',
      'chevalier',
      'corbeau',
      'juge',
      'servante',
      'soeurs',
      'freres',
      'villvill',
    ],
  ],
  ['Ambigus', ['enfant', 'chienloup', 'voleur']],
  ['Solitaires', ['loupblanc', 'flutiste', 'ange', 'sectaire']],
];
export const SPECIALS = GROUPS.flatMap((g) => g[1]);
export const WOLFCARDS = ['loup', 'infect', 'gml', 'loupblanc'];
// Pouvoirs villageois perdus quand le village tue l’Ancien
export const VILPOW = [
  'voyante',
  'sorciere',
  'chasseur',
  'salvateur',
  'petitefille',
  'renard',
  'ours',
  'chevalier',
  'corbeau',
  'juge',
  'servante',
  'idiot',
];

/** Composition conseillée pour n joueurs. */
export function suggest(n) {
  const c = { loup: n <= 5 ? 1 : n <= 8 ? 2 : n <= 11 ? 3 : Math.floor(n / 4) };
  [
    ['voyante', 4],
    ['sorciere', 6],
    ['chasseur', 7],
    ['cupidon', 8],
    ['salvateur', 9],
    ['petitefille', 10],
    ['ancien', 11],
    ['idiot', 12],
    ['corbeau', 13],
    ['renard', 14],
    ['loupblanc', 16],
  ].forEach(([r, m]) => (c[r] = n >= m ? 1 : 0));
  if (n >= 16) c.loup--;
  return c;
}
/** Nombre de cartes d’un rôle dans la composition c. */
export const cardCount = (c, r) => (c[r] ? (ROLES[r].count || 1) * (r === 'loup' ? c[r] : 1) : 0);
/** Cartes qui ne sont pas de simples villageois. */
export const nonVilCards = (c) => ['loup', ...SPECIALS].reduce((s, r) => s + cardCount(c, r), 0);
/** Taille du paquet : n joueurs, +2 cartes hors jeu avec le Voleur. */
export const deckSize = (c, n) => n + (c.voleur ? 2 : 0);
