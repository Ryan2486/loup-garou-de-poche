// Règles et liste des rôles.
import { ROLES, SPECIALS } from '../../roles.js';

export const rules = () => `
<div class="top"><button class="mini" data-a="go" data-v="home">← Retour</button></div>
<div class="rules stack">
<h2>Règles</h2>
<section class="panel"><h3>Le but</h3><p class="muted">Le village doit éliminer tous les loups-garous. Les loups gagnent quand ils sont aussi nombreux que les autres. Les rôles solitaires ont leur propre victoire. Deux amoureux de camps opposés gagnent s’ils restent seuls en vie.</p></section>
<section class="panel"><h3>Quand le narrateur ne peut pas bouger</h3>
<p class="muted">Grande table, canapé, obstacle entre les joueurs : choisissez <b>Le téléphone tourne</b>. La nuit, le téléphone passe de main en main dans un ordre tiré au hasard. L’écran affiche la photo du prochain joueur, qui le prend, agit en secret et le passe. Tout le monde le tient, même sans pouvoir, donc personne ne devine qui a agi. Le narrateur reste assis.</p>
<p class="muted">En mode « Le narrateur désigne », pour que les amoureux, les sœurs, les frères et les charmés se reconnaissent, le narrateur choisit à chaque fois : se déplacer pour tapoter les épaules, ou faire tourner le téléphone pour que chacun vérifie en secret s’il est concerné.</p>
<p class="muted">Le vote du jour peut aussi être secret. Et avec la voix activée, le téléphone lit le texte du narrateur.</p></section>
<section class="panel"><h3>Ordre d’une nuit</h3><p class="muted">Voleur, Cupidon et amoureux, Sœurs et Frères, Enfant sauvage, Chien-Loup (première nuit) · Salvateur · Voyante · Renard · Juge bègue · Loups-Garous · Infect Père des Loups · Grand Méchant Loup · Loup Blanc (une nuit sur deux) · Sorcière · Corbeau · Joueur de flûte et charmés.</p>
<p class="muted">Le matin : morts révélés, grognement de l’ours, marque du corbeau. Le premier jour, un capitaine est désigné, au choix du narrateur ou par tirage au sort ; sa voix compte double. À sa mort, il désigne son successeur (ou le sort le fait).</p></section>
<section class="panel"><h3>Les rôles</h3><dl>${['loup', 'villageois', ...SPECIALS].map((r) => `<div><dt>${ROLES[r].name} <span class="camp ${ROLES[r].camp}">${{ loups: 'Loups', village: 'Village', solo: 'Solitaire' }[ROLES[r].camp]}</span></dt><dd>${ROLES[r].desc}</dd></div>`).join('')}</dl></section>
<button class="btn primary" data-a="new">Préparer une partie</button>
</div>`;
