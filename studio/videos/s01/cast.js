// Distribution de « Qui vole les briques du mur ? » : personnages, animaux, objets
import { hash } from '/js/core.js';
export const cellVar = (c, r) => Math.floor(hash(r * 131 + c * 7.7) * 4);
export const cellPos = (c, r) => [(c - 41) * .24 + (r % 2 ? .12 : 0), r * .12 + .06, -4];
export const HERO = [[41, 6], [42, 6], [41, 7], [42, 7]];     // A B C D : les briques volées du mur (même trou que la boutique finale)

export function makeCast(S) {
  S.person('bastien', { skin: '#efbd94', shirt: '#efe6d2', pants: '#34456b', hat: 'cap', hatColor: '#e0582b', apron: '#7a5232', hair: '#4a2f1d', mustache: '#4a2f1d', collar: '#d9cdb6', s: 1 }, -.9, -2.2, 0);
  S.person('berthe', { skin: '#f6d3b0', shirt: '#fbf7ee', pants: '#6c5a48', hat: 'chef', apron: '#ffffff', hair: '#8a5a2b', shoes: '#4a3424' }, 3.8, 1.2, 0);
  S.person('rose', { skin: '#f2c9a0', shirt: '#2e8b72', pants: '#35405a', hat: 'bonnet', hatColor: '#c93b32', hair: '#a0522d' }, -3.4, 1.6, 0);
  S.person('papy', { skin: '#e7b78d', shirt: '#8a5aa0', pants: '#4a4a52', hat: 'hat', hatColor: '#6b4a2a', beard: '#f0f0f0', hair: '#e8e8e8' }, 5.2, 2.2, 0);
  S.person('tom', { skin: '#c68b5c', shirt: '#f2c230', pants: '#2f6bd0', hat: 'cap', hatColor: '#2a6ad0', hair: '#2a1a10', s: .74 }, -5.4, 2.4, 0);
  S.cat('minou', { fur: '#f2a24c' }, 1.4, -3.6, 0);
  HERO.forEach(([c, r], i) => S.thing('h' + i, 'brick', cellVar(c, r)));
  for (let i = 0; i < 4; i++) S.thing('c' + i, 'brick', (3 + i) % 4);         // 4 briques du bas du tas : volées la nuit 3, deviennent les maisons 3 à 6 du mini-village
  [4, 5, 6].forEach(i => S.thing('q' + i, 'brick', i % 4));                      // briques du haut du tas : servent aux réparations des jours 1 et 2
  S.thing('cap', 'cap'); S.thing('leaf', 'leaf');
  const fur = ['#b9a58f', '#cfc3b5', '#9a8a78', '#c4b29a', '#a89580'];
  for (let i = 0; i < 16; i++) S.mouse('m' + i, { fur: fur[i % 5], s: 1.15 + hash(i * 3.3) * .2 });
  S.mouse('maman', { fur: '#c9bba6', s: 1.3 }); S.mouse('bebe1', { fur: '#d9ccb8', s: .85 }); S.mouse('bebe2', { fur: '#cdbfab', s: .78 });
}
