// ================================================================
// Le vrai décor de l'accueil du lac : abri, chalet, passerelle qui
// descend au ponton, chemins. Repris de la maquette du lac.
// Repère : x = est, z = sud, y = altitude, en mètres.
// ================================================================
import { maille, hasard, teinte } from './formes.js';

const PIN = teinte('#c98a4b'), PIN2 = teinte('#b67a40'), CLAIR = teinte('#d8b06a'), BRUN = teinte('#6b4632'), GRIS_BOIS = teinte('#a08f78'), NOIR = teinte('#25272a'), TOLE = teinte('#7f8785'), TOLE_VERTE = teinte('#54705c'),
  BLANC = teinte('#eceae3'), ECORCE = teinte('#978b7b'), ECORCE2 = teinte('#7b6e5f'), COUPE = teinte('#c9ab7c'), LIERRE = teinte('#3f5a2a'), VITRE = teinte('#5b6d72'), ACIER = teinte('#8b9194');
const fonce = (c, k) => c.map(v => v * k);

/** Mur de planches : lames le long de l'axe donné, légèrement différentes les unes des autres. */
function planches(m, x, y, z, l, h, e, col, pas = .16, al = hasard(9)) {
  const surX = l > e, L = surX ? l : e, n = Math.max(1, Math.round(L / pas));
  for (let i = 0; i < n; i++) { const d = -L / 2 + (i + .5) * L / n, c = fonce(col, .86 + al() * .22); m.boite(x + (surX ? d : 0), y, z + (surX ? 0 : d), surX ? L / n - .012 : l, h, surX ? e : L / n - .012, c); }
}
const lisse = (m, A, B, r, col, al) => {      // rondin un peu tordu
  let p = A; for (let i = 1; i <= 3; i++) { const q = A.map((v, j) => v + (B[j] - v) * i / 3 + (i < 3 && j === 1 ? (al() - .5) * .12 : 0)); m.tige(p, q, r, r, col, 5); p = q; }
};
const DRAPEAUX = {
  nl: (u, v) => teinte(v < .33 ? '#b23a3f' : v < .67 ? '#f0efea' : '#34508c'),
  us: (u, v) => (u < .42 && v < .54 ? teinte((Math.floor(u * 26) + Math.floor(v * 20)) % 3 ? '#33446f' : '#e8e8ec') : teinte(Math.floor(v * 13) % 2 ? '#f0efea' : '#b5383f')),
  uk: (u, v) => { const x = Math.abs(u - .5), y = Math.abs(v - .5), d = Math.abs(x - y); return teinte(x < .06 || y < .09 ? '#b5383f' : x < .11 || y < .16 || d < .07 ? '#f0efea' : '#2f4278'); },
};

export const LIEU = {
  /** Grand abri : quatre travées, tôle ondulée, tables d'accueil. x = longueur, +z = côté pelouse. */
  abri() {
    const m = maille(), X = [-5.1, -2.6, 0, 2.6, 5.1];
    X.forEach((x, i) => {
      const c = i % 4 ? BRUN : CLAIR;
      for (const [z, h] of [[2, 2.55], [-2, 2.3]]) { m.boite(x, 0, z, .14, h, .14, c); for (const s of [-1, 1]) if (X[i + s] !== undefined) m.tige([x, h - .65, z], [x + s * .6, h - .08, z], .045, .045, c, 4); }
      m.tige([x, 2.5, 2.2], [x, 2.26, -2.2], .07, .07, c, 4);
    });
    for (let i = 0; i < 4; i++) { const c = i % 3 ? BRUN : CLAIR; for (const [z, h] of [[2, 2.55], [0, 2.44], [-2, 2.3]]) m.boite((X[i] + X[i + 1]) / 2, h, z, 2.6, .13, .07, c); }
    for (let i = 0; i < 60; i++) { const x = -5.4 + i * .18; m.boite(x + .09, 0, 0, 0, 0, 0, TOLE); m.plan([[x, 2.72, 2.4], [x + .09, 2.76, 2.4], [x + .09, 2.48, -2.4], [x, 2.44, -2.4]], TOLE, [-.4, .9, -.1]); m.plan([[x + .09, 2.76, 2.4], [x + .18, 2.72, 2.4], [x + .18, 2.44, -2.4], [x + .09, 2.48, -2.4]], fonce(TOLE, .82), [.4, .9, -.1]); }
    for (const x of [-2.9, -.95, 1]) {      // tables pliantes et bancs blancs
      m.boite(x, .72, -.2, 1.8, .05, .75, BLANC); for (const s of [-1, 1]) { m.boite(x, .43, -.2 + s * .72, 1.8, .04, .28, BLANC); for (const e of [-.7, .7]) { m.tige([x + e, 0, -.2 + s * .3], [x + e, .72, -.2 + s * .3], .016, .016, ACIER, 4); m.tige([x + e, 0, -.2 + s * .72], [x + e, .43, -.2 + s * .72], .016, .016, ACIER, 4); } }
    }
    return m.finir();
  },
  drapeau(pays) {
    const m = maille(), N = 14, M = 13, pli = (u, v) => [.1 + u * 1.05 * (1 - .12 * v), 1.7 - v * .85 - u * u * .34, Math.sin(u * 9 + v * 2) * .07 * u];
    m.tige([0, 0, 0], [0, 1.8, 0], .02, .016, GRIS_BOIS, 5);
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i / N, b = (i + 1) / N, c = j / M, d = (j + 1) / M; m.plan([pli(a, c), pli(b, c), pli(b, d), pli(a, d)], DRAPEAUX[pays]((a + b) / 2, (c + d) / 2)); }
    return m.finir();
  },
  /** Brasero-plancha en acier noir. */
  brasero() {
    const m = maille(); m.boite(0, 0, 0, .85, .05, .85, COUPE);
    for (const x of [-.32, .32]) for (const z of [-.32, .32]) m.boite(x, .05, z, .07, .72, .07, NOIR); m.boite(0, .05, -.32, .64, .7, .02, NOIR); m.boite(-.32, .05, 0, .02, .7, .64, NOIR); m.boite(0, .72, 0, .74, .06, .74, NOIR);
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) m.plan([[a[0] * .3, .78, a[1] * .3], [b[0] * .3, .78, b[1] * .3], [b[0] * .62, 1.08, b[1] * .62], [a[0] * .62, 1.08, a[1] * .62]], fonce(NOIR, 1.25), [a[0] + b[0], -.5, a[1] + b[1]].map(v => v / 2));
    m.boite(0, 1.08, 0, 1.26, .03, 1.26, fonce(NOIR, 1.5)); for (let i = 0; i < 16; i++) { const a = i * .3927, b = a + .3927; for (const [r, y] of [[.27, 1.13], [.27, 1.3], [.18, 1.3], [.09, 1.3]]) m.tige([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r, y, Math.sin(b) * r], .014, .014, NOIR, 4); }
    const al = hasard(12), MORCEAUX = ['#a8622f', '#c2432e', '#d9a02f', '#b0713c', '#6f8a35'].map(teinte);
    for (const z of [-.45, -.36, .36, .45]) for (let i = 0; i < 5; i++) { const x = -.48 + i * .235; m.tige([x - .1, 1.13, z], [x + .13, 1.13, z], .005, .005, CLAIR, 4); for (let j = 0; j < 4; j++) m.boite(x - .06 + j * .045, 1.11, z, .04, .042, .05, fonce(MORCEAUX[al() * 5 | 0], .85 + al() * .3)); }
    for (let i = 0; i < 5; i++) m.tige([-.25, .13 + (i % 2) * .12, -.2 + i * .1], [.28, .13 + (i % 2) * .12, -.2 + i * .1], .055, .055, ECORCE, 6);
    return m.finir();
  },
  /** Desserte en inox à roulettes. */
  desserte() { const m = maille(); for (const y of [.2, .52, .86]) m.boite(0, y, 0, .85, .025, .5, fonce(ACIER, 1.2)); for (const x of [-.42, .42]) { for (const z of [-.24, .24]) { m.tige([x, .1, z], [x, .98, z], .014, .014, ACIER, 5); m.dome(x, 0, z, .04, .09, .025, NOIR, 0, 8, 3); } m.tige([x, .98, -.24], [x, .98, .24], .014, .014, ACIER, 5); } m.boite(-.15, .885, 0, .45, .05, .32, ACIER); return m.finir(); },

  // ── Parking et entrée ──────────────────────────────────────────
  /** Portail ouvert : pilier de béton d'un côté, vantail gris repoussé de l'autre. z = largeur du passage. */
  portail() { const m = maille(), BETON = teinte('#8f8a80'); m.boite(0, -.3, -2.3, .25, 1.9, .25, BETON); m.boite(0, .02, 0, .12, .03, 4.4, ACIER); m.boite(0, -.3, 2.4, .35, .75, .5, teinte('#a5886a')); m.boite(-.12, .15, 4.3, .08, 1.15, 3.6, teinte('#3b4045')); for (const y of [.15, 1.24]) m.boite(-.12, y, 4.3, .12, .07, 3.6, teinte('#4a5056')); m.tige([.3, 0, 2.9], [.3, 2.4, 2.9], .035, .035, ACIER, 5); m.boite(.3, 1.6, 2.9, .06, .5, .4, BLANC); return m.finir(); },
  palissade() { const m = maille(); planches(m, 0, .12, 0, .05, 1.75, 3.6, GRIS_BOIS, .14, hasard(21)); m.boite(-.06, .35, 0, .05, .1, 3.6, fonce(GRIS_BOIS, .7)); m.boite(-.06, 1.5, 0, .05, .1, 3.6, fonce(GRIS_BOIS, .7)); m.boite(.05, 0, 0, .2, .14, 3.6, BRUN); return m.finir(); },
  /** Pilier d'entrée, sa plaque et l'oriflamme vert d'eau. */
  entree() {
    const m = maille(), PIERRE = teinte('#8d877c'), EAU = teinte('#6fa398'), al = hasard(23); m.boite(0, -.3, 0, .45, 2.1, .45, PIERRE); m.dome(0, 1.8, 0, .24, .12, .24, PIERRE, 0, 8, 3); m.boite(.235, 1.15, 0, .02, .45, .32, EAU);
    for (let i = 0; i < 26; i++) m.boite(-.1 + al() * .1, (i % 3) * .28 - .1, .45 + i * .1, .3, .27, .3, fonce(PIERRE, .75 + al() * .4));
    m.tige([-.1, 1.7, 0], [-.1, 4.9, 0], .02, .012, ACIER, 5); for (let i = 0; i < 12; i++) { const y = 2.3 + i * .22, l = k => .5 * Math.sqrt(Math.max(0, 1 - ((k - 6) / 6.6) ** 2)) * (1 - k * .02); m.plan([[-.1, y, 0], [-.1, y, -l(i)], [-.1, y + .22, -l(i + 1)], [-.1, y + .22, 0]], EAU, [1, .2, 0]); }
    return m.finir();
  },
  poubelle(col = '#d8b52b') { const m = maille(), G = teinte('#33363a'); m.boite(0, .08, 0, .5, .9, .55, G); m.boite(0, .98, 0, .58, .07, .62, teinte(col)); for (const z of [-.24, .24]) m.dome(-.25, 0, z, .1, .18, .04, NOIR, 0, 8, 3); return m.finir(); },
  /** Chalet d'accueil en bois, toit de tôle verte. x = longueur, +z = côté chemin. */
  chalet() {
    const m = maille(); planches(m, 0, 0, 1.9, 7, 2.2, .08, PIN); planches(m, 0, 0, -1.9, 7, 2.2, .08, PIN2); for (const s of [-1, 1]) { planches(m, s * 3.5, 0, 0, .08, 2.2, 3.8, PIN); m.plan([[s * 3.5, 2.2, -1.9], [s * 3.5, 2.2, 1.9], [s * 3.5, 3.15, 0]], PIN2, [s, 0, 0]); }
    for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const x = -3.9 + i * .195; m.plan([[x, 2.02, s * 2.35], [x + .195, 2.02, s * 2.35], [x + .195, 3.2, 0], [x, 3.2, 0]], fonce(TOLE_VERTE, i % 2 ? 1 : .8), [0, .9, s * .43]); }
    m.boite(-2.4, .05, 1.96, .95, 2, .04, fonce(PIN, .62)); m.boite(-2.4, 1.2, 1.99, .6, .6, .02, VITRE); m.boite(.6, 1, 1.96, 2.6, .95, .03, NOIR); m.boite(.6, .93, 2.15, 2.8, .06, .45, CLAIR); m.boite(-2.4, 0, 2.5, 1.6, .12, 1, GRIS_BOIS);
    return m.finir();
  },
  /** Petit étal des cartes cadeaux : comptoir de bois, auvent rayé, cartes et paquets. x = longueur, +z = côté client. */
  boutique() {
    const m = maille(), ORANGE = teinte('#e8743b'), CREME = teinte('#fff4e6'), EAU = teinte('#7fc4ac'), SOLEIL = teinte('#f5b841');
    planches(m, 0, 0, .3, 2.6, .92, .06, PIN, .2); for (const s of [-1, 1]) { planches(m, s * 1.27, 0, -.05, .06, .92, .7, PIN2, .2); for (const [z, h] of [[.55, 2.15], [-.75, 2.5]]) m.boite(s * 1.32, 0, z, .08, h, .08, BRUN); } m.boite(0, .92, -.02, 2.75, .05, .85, CLAIR);
    for (let i = 0; i < 12; i++) { const a = -1.56 + i * .26, b = a + .26, c = i % 2 ? CREME : ORANGE; m.plan([[a, 2.6, -.85], [b, 2.6, -.85], [b, 2.18, .95], [a, 2.18, .95]], c, [0, .97, .23]); m.plan([[a, 2.18, .95], [b, 2.18, .95], [b, 1.98, .97], [a, 1.98, .97]], fonce(c, .95), [0, 0, 1]); }
    [ORANGE, EAU, SOLEIL, ORANGE, EAU].forEach((c, i) => { const x = -1.02 + i * .27; m.plan([[x - .11, .98, .24], [x + .11, .98, .24], [x + .11, 1.13, .16], [x - .11, 1.13, .16]], c, [0, .4, .9]); m.plan([[x + .03, .985, .243], [x + .055, .985, .243], [x + .055, 1.13, .163], [x + .03, 1.13, .163]], CREME, [0, .4, .9]); });      // les cartes sur leur présentoir
    for (const [x, z, l, h, c, r] of [[.55, .08, .3, .22, EAU, CREME], [.92, .02, .34, .3, ORANGE, SOLEIL], [.9, .0, .22, .48, CREME, ORANGE]]) { m.boite(x, .97, z, l, h, l, c); m.boite(x, .97, z, .045, h + .005, l + .008, r); m.boite(x, .97, z, l + .008, h + .005, .045, r); for (const s of [-1, 1]) m.boule(x + s * .045, .99 + h, z, .05, .03, .025, r, 8, 6); }
    return m.finir();
  },
  mangeDebout() {
    const m = maille(); m.tige([0, 0, 0], [0, 1.08, 0], .03, .03, ACIER, 6); m.dome(0, 1.08, 0, .36, .04, .36, BLANC, 0, 14, 2); m.dome(0, 0, 0, .25, .04, .25, ACIER, 0, 12, 2);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4, x = Math.cos(a) * .8, z = Math.sin(a) * .8; m.boite(x, .72, z, .36, .04, .36, BLANC); m.boite(x + Math.cos(a) * .17, .76, z + Math.sin(a) * .17, .05, .3, .34, BLANC); for (const e of [-.15, .15]) for (const f of [-.15, .15]) m.tige([x + e * 1.25, 0, z + f * 1.25], [x + e, .72, z + f], .014, .014, ACIER, 4); }
    return m.finir();
  },
  /** Chalet des toilettes et de la douche. Façade vers +x, fenêtre à gauche de la porte. */
  sanitaires() {
    const m = maille(), al = hasard(4), F = 1.9, toit = z => 3.02 - Math.abs(z) * .23;
    for (let i = 0; i < 15; i++) m.boite(F, .22 + i * .135, 0, .09, .13, 4.7, fonce(PIN2, .84 + al() * .2)); m.plan([[F + .04, 2.24, -2.35], [F + .04, 2.24, 2.35], [F + .04, 2.5, 2.3], [F + .04, 3, 0], [F + .04, 2.5, -2.3]], PIN2, [1, 0, 0]);
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = s * (2.45 + i * .25), h = toit(z) - .1; m.boite(F, .05, z, .07, h, .235, fonce(PIN, .9 + al() * .2)); } planches(m, 0, .05, s * 3.85, 3.8, 2.02, .07, PIN); m.boite(F, .25, s * 2.36, .16, 2.15, .1, PIN2); }
    planches(m, -1.9, .05, 0, .07, 2.1, 7.7, PIN2, .3); m.boite(0, .1, 0, 3.6, 2, 7.5, fonce(PIN2, .7));
    for (const s of [-1, 1]) { m.plan([[-2.2, toit(0), 0], [2.35, toit(0), 0], [2.35, toit(4.15), s * 4.15], [-2.2, toit(4.15), s * 4.15]], fonce(TOLE, .72), [0, .97, s * .22]); m.tige([2.3, toit(0) - .09, 0], [2.3, toit(2.5) - .09, s * 2.5], .07, .07, CLAIR, 4); m.tige([2.3, toit(2.5) - .05, s * 2.5], [2.3, toit(4.1) - .05, s * 4.1], .05, .05, TOLE, 4); }
    const cadre = (z, y, l, h) => { m.boite(F + .06, y, z, .05, h, l, PIN); m.boite(F + .09, y + .08, z, .02, h - .16, l - .16, teinte('#c9ccc8')); for (let i = 1; i < 3; i++) m.boite(F + .11, y + h * i / 3 - .02, z, .02, .035, l - .1, PIN); for (let i = 1; i < 3; i++) m.boite(F + .11, y + .05, z - l / 2 + l * i / 3, .02, h - .1, .035, PIN); };
    cadre(1.15, 1.15, 1, 1.15); for (const z of [-.38, -1.27]) { m.boite(F + .05, .24, z, .06, 2.05, .86, PIN); cadre(z, 1.35, .7, .82); } m.boite(F + .13, 1.2, -.83, .04, .2, .04, ACIER); m.boite(F + .07, 2.42, 1.0, .1, .26, .16, NOIR);
    for (let i = 0; i < 9; i++) m.boite(F + .55 + (i - 4) * .11, .02, -.35, .1, .2, 3.4, fonce(GRIS_BOIS, .9 + al() * .2));
    return m.finir();
  },
  /** Cabane sur sa terrasse haute, matériel nautique dessous. +x = côté pelouse. */
  cabaneHaute() {
    const m = maille(), R = teinte('#7a4636'), O = teinte('#e0692f'), J = teinte('#e3a92f'); for (const x of [-2.2, 0, 2.2]) for (const z of [-1.9, 1.9]) m.boite(x, 0, z, .18, 2.7, .18, BRUN);
    for (let i = 0; i < 18; i++) m.boite(0, 2.7, -2.1 + i * .247, 5, .12, .235, fonce(GRIS_BOIS, i % 2 ? 1 : .9)); m.boite(2.5, 2.55, 0, .06, .25, 4.4, BLANC);
    planches(m, -1, 2.82, 0, 2.6, 1.9, 2.8, R, .25); for (const s of [-1, 1]) m.plan([[-2.5, 4.65, s * 1.7], [.6, 4.65, s * 1.7], [.6, 5.35, 0], [-2.5, 5.35, 0]], fonce(BRUN, .8), [0, .9, s * .4]); m.plan([[.31, 4.72, -1.4], [.31, 4.72, 1.4], [.31, 5.3, 0]], R, [1, 0, 0]); m.boite(.32, 3.5, .5, .04, .7, .8, VITRE);
    for (let i = 0; i < 28; i++) m.boite(2.45, 2.82, -2.1 + i * .155, .03, .9, .11, PIN2); m.boite(2.45, 3.7, 0, .07, .07, 4.4, PIN2);
    for (let i = 0; i < 16; i++) { const a = i * .3927, b = a + .3927; m.tige([2.53, 3.25 + Math.cos(a) * .32, 1.2 + Math.sin(a) * .32], [2.53, 3.25 + Math.cos(b) * .32, 1.2 + Math.sin(b) * .32], .08, .08, i % 4 < 2 ? BLANC : teinte('#3565a0'), 6); }
    m.boite(-1.6, 0, -1.2, 1.6, 2.2, 2, teinte('#2c5f9e')); for (let i = 0; i < 6; i++) m.boite(1.9, 1.3, -.9 + i * .3, .16, .55, .26, i % 3 ? O : teinte('#d9482b')); m.tige([1.9, 1.9, -1.2], [1.9, 1.9, 1], .02, .02, ACIER, 4);
    m.dome(.6, .25, 1.4, 1.5, .3, .36, J, 0, 14, 4); m.dome(.6, .62, 1.4, 1.5, .3, .36, O, 0, 14, 4);
    return m.finir();
  },
  /** Passerelle à rambardes : part du haut de la berge (origine) et descend vers +x. */
  passerelle(L, H) {
    const m = maille(), n = Math.round(L / .17), y = x => -H * Math.min(1, Math.max(0, x / (L - 1))), al = hasard(6); for (let i = 0; i < 6; i++) m.boite(-.6, .02, -.62 + i * .248, 1.1, .1, .235, fonce(CLAIR, .92 + al() * .14));
    for (let i = 0; i < n; i++) { const x = (i + .5) * L / n; m.boite(x, y(x), 0, .125, .05, 1.3, fonce(i % 3 ? GRIS_BOIS : CLAIR, .88 + al() * .16)); }
    for (const z of [-.66, .66]) { m.tige([0, -.1, z], [L - 1, -H - .1, z], .08, .08, PIN2, 4); m.tige([-.1, 1.02, z], [L - 1, .98 - H, z], .055, .055, CLAIR, 4); for (let i = 0; i <= 11; i++) { const x = (L - 1) * i / 11; m.boite(x, y(x) - .5, z, .08, 1.5, .08, PIN); } }
    return m.finir();
  },
  eolienne() {
    const m = maille(); m.tige([0, 0, 0], [0, 2.3, 0], .03, .03, ACIER, 6);
    for (let k = 0; k < 5; k++) { const a = k * 1.2566, P = i => { const f = i / 8 * Math.PI, r = .34 * Math.sin(f) + .02, b = a + i * .13; return [Math.cos(b) * r, 2.35 + .3 * (1 - Math.cos(f)), Math.sin(b) * r]; }; for (let i = 0; i < 8; i++) m.tige(P(i), P(i + 1), .035, .035, BLANC, 4); } return m.finir();
  },
  /** Portique métallique et coffre du ponton. */
  portique() { const m = maille(); for (const x of [-.7, .7]) for (const z of [-.5, .5]) m.boite(x, 0, z, .08, 4.2, .08, NOIR); for (const y of [1.2, 2.2, 4.1]) for (const z of [-.5, .5]) m.boite(0, y, z, 1.4, .07, .06, NOIR); for (const z of [-.5, .5]) { m.tige([-.7, 2.2, z], [.7, 3.2, z], .02, .02, NOIR, 4); m.tige([.7, 3.2, z], [-.7, 4.1, z], .02, .02, NOIR, 4); } m.boite(0, 1.28, 0, 1.6, .06, 1.2, GRIS_BOIS); m.boite(-2.4, 0, .3, 1.1, .85, .7, NOIR); return m.finir(); },
  canoe(col = '#e3a92f') { const m = maille(); m.dome(0, .02, 0, 2, .32, .4, teinte(col), 0, 20, 5); m.boite(0, .3, 0, 1.6, .05, .4, fonce(teinte(col), .5)); return m.finir(); },

  // ── Végétation ─────────────────────────────────────────────
  /** Saule pleureur : de vraies retombées de feuilles, hauteur h. */
  saule(h = 8, graine = 1) {
    const m = maille(), al = hasard(graine), V = [teinte('#7d9447'), teinte('#6a853c'), teinte('#93a552'), teinte('#587337')], R = h * .42;
    m.tige([0, -.3, 0], [.12, h * .34, .05], .3, .22, ECORCE2, 9); const tete = [.12, h * .34, .05];
    for (let b = 0; b < 13; b++) {
      const a = b * 2.4 + al() * .5, e = .45 + .55 * Math.sqrt((b + 1) / 13), S = [tete[0] + Math.cos(a) * R * e * .5, h * (.74 + al() * .16), tete[2] + Math.sin(a) * R * e * .5], F = [Math.cos(a) * R * e, h * (.62 + al() * .2), Math.sin(a) * R * e];
      m.tige(tete, S, .11, .045, ECORCE2, 5); m.tige(S, F, .045, .012, ECORCE2, 4);
      for (let s = 0; s < 170; s++) {      // touffes de feuilles le long des branches
        const t = al(), A = s % 3 ? S : tete, B = s % 3 ? F : S, q = al() * 6.28, d = al() * .5, x = A[0] + (B[0] - A[0]) * t + Math.cos(q) * d, y = A[1] + (B[1] - A[1]) * t + (al() - .25) * .6, z = A[2] + (B[2] - A[2]) * t + Math.sin(q) * d, l = .22 + al() * .16, lx = Math.cos(q) * l, lz = Math.sin(q) * l;
        m.plan([[x, y, z], [x + lx * .5 - lz * .14, y + .02, z + lz * .5 + lx * .14], [x + lx, y - l * .6, z + lz], [x + lx * .5 + lz * .14, y - .02, z + lz * .5 - lx * .14]], fonce(V[al() * 4 | 0], .75 + al() * .45), [lx, .8, lz]);
      }
      for (let s = 0; s < 40; s++) {      // rameaux tombants, feuilles fines alternées
        const t = al(), sur = al() < .4 ? tete.map((v, j) => v + (S[j] - v) * (.3 + t * .7)) : S.map((v, j) => v + (F[j] - v) * t), g = al() * 6.28, d = al() * R * .3, x0 = sur[0] + Math.cos(g) * d, z0 = sur[2] + Math.sin(g) * d, y0 = sur[1] + (al() - .1) * .7, bas = Math.max(.7 + al() * 1.7, y0 - h * (.34 + al() * .4)), n = Math.ceil((y0 - bas) / .13), c = V[al() * 4 | 0], o = al() * 6.28;
        for (let i = 0; i < n; i++) { const y = y0 - i * .13, w = Math.min(1, i * .1), x = x0 + Math.cos(o) * .3 * w, z = z0 + Math.sin(o) * .3 * w, q = o + i * 2.2 + al(), lx = Math.cos(q), lz = Math.sin(q), l = .09 + al() * .05, k = fonce(c, .75 + al() * .45); m.plan([[x, y, z], [x + lx * l * .5 - lz * .013, y - l * .55, z + lz * l * .5 + lx * .013], [x + lx * l * .7, y - l * 1.35, z + lz * l * .7], [x + lx * l * .45 + lz * .013, y - l * .7, z + lz * l * .45 - lx * .013]], k, [lx * .5, .75, lz * .5]); }
      }
    }
    return m.finir();
  },
  /** Gros tronc de peuplier, un peu penché, avec lierre au pied. */
  tronc(r = .3, h = 9, penche = .06, lierre = 0) {
    const m = maille(), al = hasard(Math.round(r * 100) + h); let p = [0, -.4, 0]; for (let i = 1; i <= 5; i++) { const t = i / 5, q = [penche * h * t * t + (al() - .5) * .08, h * t, (al() - .5) * .1]; m.tige(p, q, r * (1.18 - .75 * (t - .2)) * (i === 1 ? 1.25 : 1), r * (1.18 - .75 * t), fonce(ECORCE, .9 + al() * .15), 10); p = q; }
    for (let i = 0; i < lierre * 520; i++) { const a = al() * 6.28, y = al() * al() * 2.6, d = r * 1.15 + al() * .22 * (1.6 - y * .4), x = Math.cos(a) * d + penche * y * y / h, z = Math.sin(a) * d, s = .03 + al() * .04; m.plan([[x, y - s, z], [x + Math.sin(a) * s, y, z - Math.cos(a) * s], [x, y + s, z], [x - Math.sin(a) * s, y, z + Math.cos(a) * s]], fonce(LIERRE, .7 + al() * .7), [Math.cos(a) * .8, .5, Math.sin(a) * .8]); }
    return m.finir();
  },
};

// ── Zone d'accueil ───────────────────────────────────────────────
// Repère de l'abri : u = le long de la clôture (vers l'est du site), n = vers le lac.
const O = [-366.5, -64.5], CAP = .735, UX = Math.cos(CAP), UZ = Math.sin(CAP);
export const enAccueil = (u, n) => ({ x: O[0] + u * UX + n * UZ, z: O[1] + u * UZ - n * UX });
const LAC = CAP - Math.PI / 2;
export const ACCUEIL = {
  cap: CAP, lac: LAC, passerelle: { u: 11.3, n: 3.6, longueur: 10.9 }, 
  /** [forme, u, n, cap ajouté, options…] : posés sur le sol */
  objets: [
    ['abri', 0, 0, 0], ['chalet', 18.4, -1, 0], ['brasero', 7.6, 2.3, 0], ['desserte', 9.3, 2.5, 0], ['mangeDebout', 13, -3.6, .3], ['mangeDebout', 9.6, -3.2, 1.1], ['table', -11, -8, .4], ['table', 23.5, 1.4, .1], ['canoe', -8.5, 1.4, .25], ['canoe', -9.2, 2.4, .1, '#d9702c'],
    ['cabaneHaute', -14.5, -5.5, 1.1],
  ],
  drapeaux: [['uk', -2.6], ['nl', 0], ['us', 2.6]],
  boutique: { u: 14.2, n: -4.9, cap: -.25 },
  sanitaires: { x: -388.6, z: -55.5, cap: 1.43 },
  arbre: { x: -383.5, z: -56.5 },
  saules: [[-358.6, -47.4, 7.5, 2], [-354, -43.6, 8.5, 3]],
  /** Chemin de gravier depuis le parking, puis la terrasse de gravier sous l'abri. */
  chemin: [[-397, -34], [-392, -44], [-384, -50], [-374, -52.5], [-364, -54.5], [-357, -58.5]],
};

// ── Chemins, parking et rampe ──
/** Le chemin du tour du lac. Boucle fermée. */
export const CHEMIN = [
  [-395, -37], [-382, -38], [-369, -36], [-356, -35], [-343, -34], [-330, -34], [-317, -28], [-304, -22], [-291, -16], [-278, -9], [-265, -3], [-252, 5], [-239, 12], [-226, 18],
  [-213, 25], [-200, 31], [-187, 35], [-174, 38], [-161, 42], [-148, 47], [-135, 51], [-122, 55], [-109, 58], [-96, 61], [-83, 63], [-70, 66], [-57, 68], [-44, 72],
  [-31, 76], [-18, 79], [-5, 82], [8, 86], [21, 89], [34, 93], [47, 96], [60, 101], [73, 106], [86, 111], [99, 117], [112, 123], [125, 128], [138, 136],
  [151, 143], [164, 150], [177, 157], [190, 163], [203, 167], [216, 172], [229, 177], [242, 182], [255, 188], [268, 193], [281, 199], [294, 204], [307, 209], [320, 213],
  [333, 217], [346, 224], [359, 230], [372, 236], [385, 241], [398, 246], [411, 251], [424, 256], [437, 259], [450, 264], [463, 266], [474, 262], [475, 250], [471, 237],
  [476, 224], [486, 211], [492, 199], [489, 187], [482, 174], [471, 162], [458, 151], [445, 143], [432, 135], [419, 125], [406, 116], [393, 108], [380, 97], [368, 85],
  [355, 77], [342, 67], [329, 58], [316, 48], [303, 41], [290, 31], [277, 20], [264, 10], [251, 1], [238, -7], [225, -15], [213, -22], [200, -29], [187, -38],
  [174, -47], [161, -54], [148, -60], [135, -66], [122, -73], [109, -82], [96, -89], [83, -92], [70, -94], [57, -98], [44, -104], [31, -108], [18, -115], [5, -123],
  [-8, -132], [-21, -140], [-34, -145], [-47, -150], [-60, -156], [-73, -162], [-86, -168], [-99, -172], [-112, -178], [-125, -184], [-138, -188], [-151, -191], [-164, -195], [-177, -200],
  [-190, -204], [-203, -208], [-216, -212], [-229, -216], [-242, -219], [-255, -223], [-268, -226], [-281, -229], [-294, -232], [-307, -234], [-320, -236], [-333, -238], [-346, -241], [-359, -245],
  [-372, -247], [-385, -248], [-398, -249], [-411, -252], [-424, -255], [-437, -257], [-450, -259], [-463, -261], [-476, -263], [-489, -264], [-502, -265], [-515, -261], [-524, -250], [-527, -237],
  [-525, -224], [-519, -211], [-515, -198], [-511, -185], [-503, -173], [-495, -160], [-491, -147], [-480, -136], [-470, -123], [-459, -110], [-450, -97], [-440, -84], [-433, -71], [-430, -58],
  [-423, -47], [-410, -41], [-397, -37],
];
/** Chemin d'accès, de la route au lac. */
export const ACCES = [[-406.6, 117.9], [-401.5, 114.9], [-400.2, 110.6], [-402.0, 105.7], [-404.4, 101.9], [-409.0, 96.1], [-413.1, 92.0], [-416.2, 87.1], [-418.6, 79.7], [-417.9, 68.6], [-415.4, 58.3], [-413.1, 48.3], [-409.8, 36.0], [-408.1, 27.7], [-407.0, 16.3], [-407.0, 4.2], [-406.3, -4.4], [-404.8, -13.6], [-402.4, -22.0], [-400.5, -27.7], [-397.3, -34.2], [-394.9, -37.0]];
export const RAMPE = [[-433.6, -79.5], [-420.5, -87.1], [-399.9, -97.6], [-385.3, -106.5]];
/** De la mise à l'eau au bout ouest du lac. */
export const CHEMIN_9_10 = [[-406.4, -95.9], [-414.6, -101.9], [-422.4, -119.7], [-424.6, -128.1], [-443.0, -143.1], [-466.1, -165.1]];
export const ENTREE = {
  parking: [[-408.5, 1.2], [-405.8, 1.3], [-405.5, -1.9], [-401.7, -1.4], [-400.7, -6.8], [-397.3, -20.0], [-406.8, -22.1], [-418.4, -24.6], [-422.1, -23.2], [-422.8, -11.8], [-420.4, -4.6], [-416.2, 1.1]],
  /** [forme, x, z, cap, options…] */
  objets: [['portail', -407, 2, 1.5708], ['palissade', -423.6, -8, 0], ['palissade', -424, -15, .08], ['entree', -396.8, 111.5, 1.75], ['poubelle', -404.8, 110.6, 1.2], ['poubelle', -405.4, 111.6, 1.2, '#2b2d30']],
};
