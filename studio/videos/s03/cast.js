// Distribution de « War Dogs — the real story » (personnages en blocs, tons choisis pour bien se lire en noir et blanc)
export function makeCast(S) {
  S.person('efraim', { skin: '#e2b48c', hair: '#1c1511', shirt: '#1f2125', collar: '#e8e8ec', pants: '#2e3036', shoes: '#16171a' }, 0, 0, 0);
  S.person('david', { skin: '#f0c9a4', hair: '#6a5238', shirt: '#dcdee3', pants: '#484b55', shoes: '#2a2b30', beard: '#7a6244' }, 0, 0, 0);
  S.person('dealer', { skin: '#e6bd98', hair: '#2a2018', mustache: '#2a2018', hat: 'hat', hatColor: '#2a2b30', shirt: '#3b3c42', pants: '#26272c' }, 0, 0, 0);
  S.person('buyer', { skin: '#efc9a6', hair: '#8b8b90', glasses: true, shirt: '#e6e7ea', tie: '#1f2024', pants: '#24262c', shoes: '#16171a' }, 0, 0, 0);
  for (const n of ['s1', 's2', 's3']) S.person(n, { skin: n === 's2' ? '#d5a47c' : '#e6bd98', hair: '#241c16', hat: 'helmet', hatColor: '#585c4d', shirt: '#6b705d', pants: '#575b4a', shoes: '#1f2022', beard: n === 's1' ? '#241c16' : undefined }, 0, 0, 0);
  for (const n of ['w1', 'w2', 'w3']) S.person(n, { skin: n === 'w2' ? '#d9ad86' : '#ecc39e', hair: '#2d241c', hat: 'cap', hatColor: '#43454c', shirt: n === 'w3' ? '#a9abb1' : '#8e9097', pants: '#33353b', shoes: '#222326' }, 0, 0, 0);
  S.person('judge', { skin: '#efc9a6', hair: '#b9b9be', glasses: true, shirt: '#16171a', collar: '#f1f1f3', pants: '#16171a', shoes: '#111' }, 0, 0, 0);
}
