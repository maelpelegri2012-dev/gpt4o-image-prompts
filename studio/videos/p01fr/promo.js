// Pub de lancement « Kliro » (appli concept, fictive) — version française. Moteur : /js/promo.js
export default {
  name: 'kliro',
  hook: {
    sticker: 'les gens : « Claude sait pas\nfaire de bonnes vidéos »',
    lines: [
      { t: .2, s: '> fais une vidéo de lancement pour Kliro', type: true, cps: 30 },
      { t: 1.65, s: '  blanche, minimaliste, texte animé, 27 s', type: true, cps: 40, c: '#9fa3a8' },
      { t: 2.45, s: '✓ 810 images rendues', c: '#7ee08a' },
    ],
  },
  chips: [['Nouveau message', 'Toujours disponible ?'], ['Commande n° 2841', 'À expédier demain'], ['Demande de retour', 'Taille trop petite'], ['Annonce expirée', 'La republier ?'],
    ['Baisse de prix', 'Article similaire moins cher'], ['3 nouvelles offres', 'La plus basse : 9 €'], ['Étiquette à imprimer', 'Dépôt avant 18 h'], ['Stock faible', 'Plus que 2']],
  s1: 'Vendre en ligne\nne devrait pas vouloir dire\n*tout faire.*',
  words: ['Trouver.', 'Annonces.', 'Prix.', 'Envois.'],
  s3: 'Et si tu\n*n\'avais plus à le faire ?*',
  goal: { h: 'Donne-lui un *objectif.*', ph: 'Que doit faire Kliro ?', prompt: 'Trouve 3 articles à revendre ce week-end à moins de 20 €', cps: 28 },
  tasks: { label: 'Kliro s\'en occupe', items: [['Analyser 1 200 ventes récentes', '2,1 s'], ['Comparer les prix sur 3 plateformes', '1,4 s'], ['Calculer la marge nette après frais', '0,6 s'], ['Rédiger les annonces', '3 brouillons']] },
  cards: [
    { label: 'Recherche.', kicker: 'Opportunité trouvée', badge: 'Forte demande', title: 'Veste en jean vintage', sub: 'Achetée 12 € dans une brocante',
      rows: [['Prix de vente moyen', '38 €'], ['Se vend en', '~4 jours'], ['Ventes sur 30 jours', '64']] },
    { label: 'Annonce.', kicker: 'Annonce rédigée', photo: 'Photo · face + étiquette + détails', title: 'Veste en jean vintage, taille M',
      desc: ['Délavage années 90, souple et bien portée.', 'Ni tache ni accroc. Mesures en photo.'], tags: ['Vintage', 'Jean', 'Taille M', 'Unisexe'] },
    { label: 'Prix.', kicker: 'Prix conseillé', price: { v: 34, suf: ' €' }, comps: [['Similaire · bon état', '32 €'], ['Similaire · taille M', '35 €'], ['Similaire · très bon état', '36 €']],
      margin: ['Marge nette après frais', '17,40 €'] },
  ],
  dash: { hello: 'Bonjour', sub: 'Ta semaine jusqu\'ici', stats: [{ k: 'Vendus cette semaine', v: 7 }, { k: 'Marge nette', v: 146, suf: ' €' }, { k: 'Délai moyen de vente', v: 3.2, dec: 1, comma: true, suf: ' j' }] },
  s9: 'Plus de ventes.\n*Moins de corvées.*',
  s10a: 'Arrête de\n*tout faire.*', s10b: 'Commence à\n*diriger.*',
  end: { tag: 'Une nouvelle façon de vendre en ligne.', pill: 'Application concept' },
  cover: 5.2,
};
