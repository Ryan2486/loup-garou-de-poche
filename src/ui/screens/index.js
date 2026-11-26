// Table des écrans : S.screen -> fonction qui renvoie le HTML.
import { home } from './home.js';
import { rules } from './rules.js';
import { setup } from './setup.js';
import { deal, dealt } from './deal.js';
import { night } from './night.js';
import { morning, pend, mayor, day, vote, servante, verdict } from './day.js';
import { end } from './end.js';

export { grimoire } from './grimoire.js';

export const V = { home, rules, setup, deal, dealt, night, morning, pend, mayor, day, vote, servante, verdict, end };
