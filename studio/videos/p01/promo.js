// Pub de lancement « Kliro » (appli concept, fictive) — version anglaise. Moteur : /js/promo.js
export default {
  name: 'kliro',
  hook: {
    sticker: 'people: "claude can\'t\nmake good videos"',
    lines: [
      { t: .2, s: '> make a launch video for my app Kliro', type: true, cps: 30 },
      { t: 1.65, s: '  white, minimal, kinetic type, 27 s', type: true, cps: 40, c: '#9fa3a8' },
      { t: 2.45, s: '✓ 810 frames rendered', c: '#7ee08a' },
    ],
  },
  chips: [['New message', 'Is this still available?'], ['Order #2841', 'Ship by tomorrow'], ['Return request', 'Size too small'], ['Listing expired', 'Relist now?'],
    ['Price drop', 'Similar item sold for less'], ['3 new offers', 'Lowest: €9'], ['Label to print', 'Drop-off by 6 pm'], ['Low stock', '2 left']],
  s1: 'Selling online\nshouldn\'t mean doing\n*everything.*',
  words: ['Sourcing.', 'Listings.', 'Pricing.', 'Shipping.'],
  s3: 'What if you\n*didn\'t have to?*',
  goal: { h: 'Give it a *goal.*', ph: 'What should Kliro do?', prompt: 'Find 3 items to resell this weekend under €20', cps: 24 },
  tasks: { label: 'Kliro is working on it', items: [['Scan 1,200 sold listings', '2.1 s'], ['Compare prices on 3 marketplaces', '1.4 s'], ['Estimate net margin after fees', '0.6 s'], ['Draft the listings', '3 drafts']] },
  cards: [
    { label: 'Research.', kicker: 'Opportunity found', badge: 'High demand', title: 'Vintage denim jacket', sub: 'Buy for €12 at a local flea market',
      rows: [['Average sold price', '€38'], ['Sells in', '~4 days'], ['Sold last 30 days', '64']] },
    { label: 'List.', kicker: 'Listing drafted', photo: 'Photo · front + label + details', title: 'Vintage denim jacket, size M',
      desc: ['Classic 90s wash, soft and broken in.', 'No stains or tears. Measurements in photos.'], tags: ['Vintage', 'Denim', 'Size M', 'Unisex'] },
    { label: 'Price.', kicker: 'Suggested price', price: { v: 34, pre: '€' }, comps: [['Similar · good condition', '€32'], ['Similar · size M', '€35'], ['Similar · very good', '€36']],
      margin: ['Net margin after fees', '€17.40'] },
  ],
  dash: { hello: 'Good morning', sub: 'Here\'s your week so far', stats: [{ k: 'Sold this week', v: 7 }, { k: 'Net margin', v: 146, pre: '€' }, { k: 'Avg. time to sell', v: 3.2, dec: 1, suf: ' days' }] },
  s9: 'More sales.\n*Less busywork.*',
  s10a: 'Stop doing\n*everything.*', s10b: 'Start\n*directing.*',
  end: { tag: 'A new way to sell online.', pill: 'Concept app' },
  cover: 5.2,
};
