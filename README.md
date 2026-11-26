# Loup-Garou de poche

Le jeu du **Loup-Garou** (Les Loups-Garous de Thiercelieux) sur **un seul téléphone** : chaque joueur se prend en photo, découvre son rôle en secret, puis le téléphone guide la nuit, le débat et les votes. Pas de cartes, pas de compte, pas de serveur.

**Version en ligne :** _à venir (adresse Netlify)_

## Comment jouer

1. **Le narrateur prépare la partie** : nombre de joueurs (4 à 24, sans compter le narrateur), déroulement de la nuit, options (voix du narrateur, capitaine choisi par le narrateur ou tiré au sort) et composition. Le jeu propose une composition conseillée ; les villageois complètent automatiquement.
2. **Distribution** : le téléphone fait le tour de la table (toujours dans le même sens, l’ordre compte pour le Montreur d’Ours et le Chevalier). Chacun saisit son prénom, se prend en photo et découvre son rôle tiré au sort.
3. **La nuit**, selon le mode choisi (voir ci-dessous).
4. **Le jour** : le téléphone annonce les morts, gère le chrono du débat, le capitaine (voix double), le vote (à main levée ou secret), les amoureux, le Chasseur, etc.

Le **grimoire** (bouton en haut à droite sur les écrans publics) est réservé au narrateur : tous les rôles, l’état des potions et le journal de la partie.

### Deux modes de nuit

- **Le narrateur désigne** (classique) : le narrateur lit le script affiché (ou le téléphone le lit à voix haute), les joueurs réveillés montrent leur choix du doigt et le narrateur touche le joueur désigné sur l’écran. Pour que les amoureux, les sœurs, les frères et les charmés se reconnaissent, le narrateur choisit à chaque fois : se déplacer pour tapoter les épaules, ou faire tourner le téléphone pour que chacun vérifie en secret s’il est concerné.
- **Le téléphone tourne** (pensé pour les obstacles) : grande table, canapé, joueurs éloignés, narrateur qui ne peut pas se déplacer… La nuit, le téléphone passe de main en main dans un ordre tiré au hasard. L’écran affiche la photo du prochain joueur, qui agit en secret puis le passe. **Tout le monde** le tient, même sans pouvoir (il désigne alors un suspect pour la forme), donc personne ne devine qui a agi. La première nuit, s’il y a des rôles d’installation (Voleur, Cupidon, Enfant sauvage, Chien-Loup), le téléphone fait deux tours. Le vote du jour peut aussi être secret.

### Rôles (29)

| Camp         | Rôles                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loups-Garous | Loup-Garou, Infect Père des Loups, Grand Méchant Loup                                                                                                                                                                                                            |
| Village      | Villageois, Voyante, Sorcière, Chasseur, Cupidon, Salvateur, Petite Fille, Ancien, Idiot du village, Bouc émissaire, Renard, Montreur d’Ours, Chevalier à l’épée rouillée, Corbeau, Juge bègue, Servante dévouée, Sœurs (×2), Frères (×3), Villageois-Villageois |
| Ambigus      | Enfant sauvage, Chien-Loup, Voleur                                                                                                                                                                                                                               |
| Solitaires   | Loup Blanc, Joueur de flûte, Ange, Abominable Sectaire                                                                                                                                                                                                           |

La description de chaque rôle est dans l’écran « Règles » de l’application.

**Ordre d’une nuit** : Voleur, Cupidon et amoureux, Sœurs et Frères, Enfant sauvage, Chien-Loup (première nuit) · Salvateur · Voyante · Renard · Juge bègue · Loups-Garous · Infect Père des Loups · Grand Méchant Loup · Loup Blanc (une nuit sur deux) · Sorcière · Corbeau · Joueur de flûte et charmés.

## Données

Tout reste **dans le navigateur**, dans le `localStorage` (clé `loupgarou-poche-v2`) : la partie en cours (pour la reprendre après une fermeture d’onglet) et les prénoms/photos de la dernière partie. Aucune donnée n’est envoyée à un serveur. Seules les polices sont chargées depuis Google Fonts.

## Développement

Prérequis : Node.js 20+.

```bash
npm install          # installe les dépendances
npm run dev          # serveur de développement (http://localhost:5173)
npm run build        # build de production dans dist/
npm run preview      # sert dist/ localement
npm test             # tests (vitest + jsdom)
npm run lint         # ESLint
npm run format       # Prettier (format:check pour vérifier seulement)
```

La simulation joue 60 parties complètes au hasard par mode de nuit. Pour en jouer plus :

```bash
LG_SIM_GAMES=300 LG_SIM_SEED=42 npm test
```

## Structure

```
index.html              page unique (charge src/main.js)
src/
  main.js               délégation d’événements, hook de test window.__LG, démarrage
  styles.css            tout le style (thème sombre unique)
  roles.js              rôles, groupes, composition conseillée
  state.js              état unique S, remise à zéro, sauvegarde localStorage
  rules.js              logique de jeu pure : camps, morts, victoire, résolution de la nuit
  actions.js            actions des boutons (data-a) et enchaînement des phases
  speech.js             voix du narrateur, vibration
  timer.js              chrono du débat
  util.js               hasard, échappement HTML
  ui/
    render.js           rendu de l’écran courant
    helpers.js          avatars, grilles de joueurs, cartes de rôle, script du narrateur
    screens/            un fichier par écran (accueil, règles, préparation, distribution,
                        nuit, jour/vote/verdict, fin, grimoire)
tests/
  sim.test.js           parties complètes simulées + invariants de règles
  directed.test.js      scénarios ciblés (Voleur/Cupidon, GML, Chevalier, Servante…)
  rules.test.js         tests unitaires des règles
```

Chaque bouton porte un attribut `data-a` (nom de l’action dans `A`) et éventuellement `data-v` (valeur). Les écrans sont des fonctions qui renvoient du HTML à partir de l’état `S`.

## Déploiement

Le site est déployé par **Netlify connecté au dépôt GitHub** :

- les réglages de build viennent de `netlify.toml` (commande `npm run build`, dossier publié `dist`, Node 20) ;
- chaque push sur `main` redéploie le site ;
- chaque pull request obtient une _deploy preview_.

La CI GitHub Actions (`.github/workflows/ci.yml`) lance lint, tests et build sur chaque push et pull request vers `main`.
