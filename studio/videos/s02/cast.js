// Distribution de « doro » : Sacha, Léa, le banquier, trois couples, objets
export function makeCast(S) {
  S.person('sacha', { skin: '#efc7a1', shirt: '#3f6fd1', pants: '#3a3f55', hair: '#3a2418', collar: '#e8e1d2' });
  S.person('lea', { skin: '#f0c8a8', shirt: '#d6455d', pants: '#2f3548', hair: '#b5532a', longHair: true, collar: '#f4f1ea' });
  S.person('banquier', { skin: '#e7b78d', shirt: '#2f3a52', pants: '#2a2d3a', hair: '#bdbdbd', glasses: true, tie: '#d6a232', collar: '#f4f1ea', mustache: '#9a9a9a' });
  const cp = [['marc', { skin: '#d9a77a', shirt: '#2e8b72', pants: '#34456b', hair: '#2a1a10' }], ['julie', { skin: '#f4cfa8', shirt: '#8a5aa0', pants: '#3a3f55', hair: '#e0b04a', longHair: true }],
    ['omar', { skin: '#b9835a', shirt: '#e8a23a', pants: '#2f3548', hair: '#1a1210' }], ['nina', { skin: '#c68b5c', shirt: '#2f9fd1', pants: '#4a4a52', hair: '#1a1210', longHair: true, bun: true }],
    ['paul', { skin: '#f2c9a0', shirt: '#c93b32', pants: '#3a3f55', hair: '#6a4a2a', hat: 'cap', hatColor: '#2a6ad0' }], ['zoe', { skin: '#efc7a1', shirt: '#f2c230', pants: '#35405a', hair: '#8a3a20', longHair: true }]];
  cp.forEach(([n, o]) => S.person(n, o));
  // objets : pièces (vols), billets, balance, carte, cartons
  for (let i = 0; i < 40; i++) S.thing('c' + i, 'coin', 1);
  for (let i = 0; i < 6; i++) S.thing('n' + i, 'note', 2);
  S.thing('big', 'coin', 2.2); S.thing('scale', 'scale'); S.thing('card', 'card');
  for (let i = 0; i < 5; i++) S.thing('k' + i, 'coin', 1.4);
}
