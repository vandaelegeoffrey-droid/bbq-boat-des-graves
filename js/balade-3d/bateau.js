// ================================================================
// Un bateau barbecue : coque ronde, banquettes en cercle, table et grill
// au centre, parasol, moteur électrique. Origine au centre, à la surface
// de l'eau. L'ouverture pour monter à bord est du côté +x ; le moteur est
// du côté z = +1 ou -1 (`sens`), et le bateau avance à l'opposé.
// Dimensions d'illustration, d'après les visuels du site.
// ================================================================
import { Mesh, PlaneGeometry, CanvasTexture, InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute } from './three-r188.min.js';
import { maille, hasard, teinte } from './formes.js';

const BLANC = teinte('#f4f2ec'), COUSSIN = teinte('#e9e1d2'), COUSSIN2 = teinte('#ddd3c1'), PONT = teinte('#b9a68b'), INOX = teinte('#b9bdbf'), NOIR = teinte('#26282b'), TOILE = teinte('#f3ead9'), BAGUETTE = teinte('#d99b4e');
const fonce = (c, k) => c.map(v => v * k), polaire = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)];

export const PLANCHER = .15, OUVERTURE = .27;
/** Angle de la place n° i (0 à 9), à partir de l'ouverture. */
export const place = (i, sens) => sens * (25 + 310 / 9 * i) * Math.PI / 180;
export const R_SIEGE = 1.56;

function coque(couleur, sens) {
  const m = maille(), C = teinte(couleur), a0 = OUVERTURE, a1 = Math.PI * 2 - OUVERTURE;
  m.revolution([[1.6, -.3], [1.98, -.2], [2.22, 0], [2.33, .2], [2.33, .36], [2.29, .44]], C);
  m.revolution([[2.29, .44], [2.24, .54], [2.15, .62]], C, a0, a1);
  m.revolution([[2.14, .61], [2.27, .62], [2.31, .67], [2.27, .74], [2.16, .77], [2, .78]], BLANC, a0, a1);                  // plat-bord
  m.revolution([[2.29, .42], [2.31, .445], [2.27, .46], [1.32, .46]], BLANC, -a0, a0, 90); m.revolution([[1.32, .46], [1.32, .3], [1.1, .3], [1.1, PLANCHER]], BLANC, -a0, a0, 90);      // seuil et marche
  m.revolution([[1.34, PLANCHER], [.02, PLANCHER]], PONT);
  m.revolution([[1.34, PLANCHER], [1.34, .53]], BLANC, a0, a1);
  for (let i = 0; i < 6; i++) {      // banquettes et dossiers, en six éléments
    const p = (a1 - a0) / 6, a = a0 + i * p + .012, b = a + p - .024, c = i % 2 ? COUSSIN : fonce(COUSSIN, .97);
    m.revolution([[1.3, .52], [1.29, .57], [1.33, .62], [1.76, .62]], c, a, b); m.revolution([[1.72, .6], [1.78, .98], [1.84, 1.04], [1.95, 1.04], [2.01, .98], [2.03, .76]], c, a, b);
    for (const e of [a, b]) m.plan([[1.72, .6], [1.78, .98], [1.84, 1.04], [1.95, 1.04], [2.01, .98], [2.03, .76]].map(([r, y]) => polaire(r, e, y)), COUSSIN2);
  }
  for (const s of [-1, 1]) m.plan([[1.32, PLANCHER], [1.32, .6], [1.75, .6], [2.15, .77], [2.29, .7], [2.29, .44]].map(([r, y]) => polaire(r, s * a0, y)), BLANC);
  // table ronde et son pied
  m.revolution([[.36, PLANCHER], [.36, .86]], INOX); m.revolution([[.43, .855], [1.0, .855], [1.03, .875], [1.0, .9], [.43, .9]], BLANC);
  for (let i = 0; i < 10; i++) { const [x, , z] = polaire(.92, place(i, sens) + .17, 0); m.dome(x, .8995, z, .05, .003, .05, NOIR, 0, 12, 2); }
  // grill : cuve, braises (couleur > 1 = lumineuse), grille
  m.revolution([[.45, .84], [.45, .97], [.41, .975], [.4, .9]], INOX); m.revolution([[.4, .915], [.02, .915]], [1.5, .34, .06]);
  const al = hasard(5); for (let i = 0; i < 70; i++) { const a = al() * 6.28, r = .06 + al() * .32, q = polaire(r, a, .91); m.boite(q[0], q[1], q[2], .04, .02 + al() * .02, .04, al() < .5 ? fonce(NOIR, 1.2) : [1.3, .25 + al() * .3, .05]); }
  for (let i = -7; i <= 7; i++) { const x = i * .052, l = Math.sqrt(Math.max(0, .4 ** 2 - x * x)); m.tige([x, .955, -l], [x, .955, l], .006, .006, fonce(INOX, .6), 4); }
  // parasol
  m.tige([0, .9, 0], [0, 2.98, 0], .03, .026, INOX, 10); m.revolution([[.07, .95], [.07, 1.06], [.02, 1.07]], INOX);
  const N = 8, B = i => polaire(1.92, i / N * 6.28319 + .2, 2.44), S = [0, 2.94, 0];
  for (let i = 0; i < N; i++) {
    const P = B(i), Q = B(i + 1), M = P.map((v, j) => (v + Q[j]) / 2), mi = k => k.map((v, j) => S[j] + (v - S[j]) * .5 + (j === 1 ? .07 : 0)), n = [M[0] * .24, .95, M[2] * .24], c = fonce(TOILE, i % 2 ? 1 : .965);
    m.plan([S, mi(P), mi(Q)], c, n); m.plan([mi(P), P, Q, mi(Q)], c, n); m.plan([P, Q, [Q[0], Q[1] - .11, Q[2]], [P[0], P[1] - .11, P[2]]], fonce(TOILE, .93), [M[0] / 1.8, .1, M[2] / 1.8]);
    m.tige([0, 2.3, 0], P.map((v, j) => S[j] + (v - S[j]) * .5 + (j === 1 ? .03 : 0)), .009, .009, INOX, 4); m.tige([0, 2.9, 0], [P[0], P[1] - .02, P[2]], .009, .008, INOX, 4);
  }
  m.dome(0, 2.93, 0, .16, .07, .16, fonce(TOILE, .95), 0, 12, 4); m.boule(0, 3.03, 0, .035, .05, .035, INOX);
  // moteur électrique et sa barre
  const z = sens * 2.44; m.boite(0, .3, sens * 2.33, .34, .4, .1, INOX); m.coque([[-.45, .035, .05, 0, z], [.6, .04, .055, 0, z]], NOIR); m.coque([[.6, .1, .13, 0, z], [.66, .13, .17, 0, z], [.86, .13, .17, 0, z], [.94, .08, .1, 0, z]], NOIR);
  m.boite(.0, .74, z + sens * .17, .2, .05, .012, teinte('#5fb27a')); m.tige([0, .86, z], [.22, 1.12, sens * 1.92], .018, .018, NOIR, 6); m.tige([.22, 1.12, sens * 1.92], [.3, 1.14, sens * 1.72], .026, .026, fonce(NOIR, 1.5), 8);
  // glacière sous la main et bouée de sauvetage au dossier
  m.boite(...polaire(.98, Math.PI, PLANCHER), .3, .3, .45, teinte('#3c7f96')); m.boite(...polaire(.98, Math.PI, PLANCHER + .3), .32, .05, .47, BLANC);
  return m.finir();
}

/** Le repas dressé sur la table et sur le grill, selon le menu choisi (voir offre.js). */
function couvert(sens, menu) {
  const m = maille(), al = hasard(sens > 0 ? 8 : 9), VERRE = teinte('#dfe9ea'), BOISSON = teinte(menu.tasse ? '#f2a53a' : '#ef9a86'), V = ['#6f9a3c', '#86b04a', '#c8412f', '#e9c84a', '#4f7d31'].map(teinte), BOIS = teinte('#a9763e'), SAUCISSE = teinte('#b9713c'), MERGUEZ = teinte('#9b3a22'), PAIN = teinte('#d08a3f'), STEAK = teinte('#6b3a24'), FROMAGE = teinte('#f0c04a');
  const VIANDE = ['#a14b2a', '#8b3f24', '#c8412f', '#e2a53a', '#6f8f35', '#b86a3a'].map(teinte), autour = (r, a) => { const [x, , z] = polaire(r, a * sens, 0); return [x, z]; };
  const verdure = (x, z, r) => { for (let k = 0; k < 5; k++) m.boule(x + (al() - .5) * r, .918, z + (al() - .5) * r, .014, .009, .014, V[al() * 5 | 0], 6, 4); };
  const brochette = (x, y, z, l) => { m.tige([x, y, z - l - .03], [x, y, z + l + .03], .004, .004, BAGUETTE, 4); for (let q = -l; q < l; q += .047) m.boite(x + (al() - .5) * .006, y - .016, z + q, .036, .034, .038, fonce(VIANDE[al() * 6 | 0], .85 + al() * .3)); };
  const burger = (x, y, z, r) => { m.dome(x, y, z, r, r * .3, r, PAIN, 0, 14, 3); m.dome(x, y + r * .28, z, r * 1.08, r * .1, r * 1.08, V[1], 0, 9, 2); m.dome(x, y + r * .36, z, r * 1.02, r * .3, r * 1.02, STEAK, 0, 14, 3); m.dome(x, y + r * .62, z, r * 1.05, r * .08, r * 1.05, FROMAGE, 0, 5, 2); m.dome(x, y + r * .68, z, r, r * .75, r, PAIN, 0, 16, 5); for (let k = 0; k < 7; k++) { const a = al() * 6.28, q = al() * r * .6; m.boule(x + Math.cos(a) * q, y + r * .68 + r * .75 * Math.sqrt(1 - (q / r) ** 2), z + Math.sin(a) * q, .004, .003, .004, teinte('#f7e6bd'), 5, 3); } };
  const pizza = (x, y, z, r) => { m.dome(x, y, z, r, .022, r, PAIN, 0, 20, 3); m.dome(x, y + .012, z, r * .84, .014, r * .84, teinte('#c8412f'), 0, 18, 2); for (let k = 0; k < 9; k++) { const a = al() * 6.28, q = Math.sqrt(al()) * r * .66; m.dome(x + Math.cos(a) * q, y + .021, z + Math.sin(a) * q, r * .2, .008, r * .17, k % 3 ? teinte('#fbeecb') : V[al() < .5 ? 0 : 4], 0, 8, 2); } };
  const oeuf = (x, y, z, r) => { m.dome(x, y, z, r, .006, r * .9, teinte('#fdfaf2'), 0, 14, 2); m.dome(x + r * .1, y + .004, z, r * .4, r * .3, r * .4, teinte('#f2a82c'), 0, 12, 3); };
  const croissant = (x, y, z, cap, k = 1) => { for (let i = -3; i <= 3; i++) { const a = i * .42, r = .055 * k; m.boule(x + Math.cos(cap + a) * r, y + .018 * k, z + Math.sin(cap + a) * r, (.027 - Math.abs(i) * .005) * k, (.024 - Math.abs(i) * .0045) * k, (.027 - Math.abs(i) * .005) * k, fonce(teinte('#c9843a'), i % 2 ? 1.06 : .92), 8, 6); } };
  const planche = (a, l = .34, r = .62) => { const [x, z] = autour(r, a); m.boite(x, .9, z, l, .025, .22, BOIS); return [x, .925, z]; };
  const bol = (a, coul, contenu, r = 1) => { const [x, z] = autour(.62, a); m.coque([[.9, .06 * r, .06 * r, x, z], [.93, .11 * r, .11 * r, x, z], [.975, .135 * r, .135 * r, x, z]], teinte(coul), 16); if (typeof contenu === 'string') m.dome(x, .955, z, .125 * r, .018, .125 * r, teinte(contenu), 0, 14, 2); else for (let k = 0; k < 46; k++) { const b = al() * 6.28, q = Math.sqrt(al()) * .11; m.boule(x + Math.cos(b) * q, .965 + (.11 - q) * .35, z + Math.sin(b) * q, .024, .014, .02, fonce(contenu[al() * contenu.length | 0], .8 + al() * .4), 6, 4); } };
  const bouteille = (a, coul) => { const [x, z] = autour(.62, a); m.coque([[.9, .045, .045, x, z], [1.06, .045, .045, x, z], [1.13, .016, .016, x, z], [1.2, .016, .016, x, z]], teinte(coul), 12); };
  const pain = a => { const [x, , z] = planche(a); for (let k = 0; k < 4; k++) m.boule(x - .1 + k * .066, .955, z + (al() - .5) * .04, .032, .03, .1, fonce(BAGUETTE, .9 + al() * .2)); };

  const magret = (x, y, z, k = 1) => { m.boule(x, y + .012 * k, z, .036 * k, .016 * k, .07 * k, teinte('#7a3a2a'), 12, 6); m.boule(x, y + .02 * k, z, .032 * k, .014 * k, .064 * k, teinte('#c98a4a'), 12, 5); };
  const tranche = (x, y, z, k = 1) => { m.boite(x, y, z, .08 * k, .022 * k, .07 * k, fonce(teinte('#c98a3e'), .9 + al() * .2)); m.boite(x, y + .021 * k, z, .066 * k, .003, .056 * k, teinte('#e0ab5c')); };
  const crevette = (x, y, z, cap, k = 1) => { for (let i = 0; i < 6; i++) { const a = cap + i * .5; m.boule(x + Math.cos(a) * .026 * k, y + .008, z + Math.sin(a) * .026 * k, (.012 - i * .0012) * k, .009 * k, (.012 - i * .0012) * k, teinte(i % 2 ? '#ee8a63' : '#f3a27e'), 6, 4); } };
  const huitre = (x, y, z, k = 1) => { m.dome(x, y, z, .034 * k, .01, .026 * k, teinte('#8d8778'), 0, 9, 2); m.dome(x, y + .008, z, .025 * k, .005, .018 * k, teinte('#e9e4d6'), 0, 9, 2); };

  // une assiette et un verre par personne
  const ASSIETTE = {
    grillades: (x, z, s) => { m.boule(s[0], s[1], s[2], .045, .014, .02, teinte('#a5532c')); verdure(x, z, .09); },
    viande: (x, z) => { m.boule(x - .03, .93, z, .013, .013, .055, SAUCISSE, 8, 6); m.boule(x, .928, z + .005, .010, .010, .055, MERGUEZ, 8, 6); brochette(x + .035, .93, z, .05); verdure(x, z, .11); },
    apero: (x, z) => { for (let k = 0; k < 3; k++) m.dome(x - .035 + k * .03, .915, z - .03, .026, .005, .026, teinte('#b8493f'), 0, 10, 2); m.boite(x, .915, z + .035, .05, .022, .03, FROMAGE); m.boule(x + .045, .925, z + .02, .022, .014, .034, BAGUETTE, 8, 5); },
    'petit-dej': (x, z) => croissant(x, .915, z, al() * 6.28, 1.05),
    burger: (x, z) => { burger(x - .015, .915, z, .058); for (let k = 0; k < 7; k++) m.boite(x + .055 + (al() - .5) * .04, .915 + k * .004, z + (al() - .5) * .07, .01, .01, .05, teinte('#e9b949')); },
    pizza: (x, z) => pizza(x, .915, z, .085),
    brunch: (x, z) => { oeuf(x - .03, .916, z + .02, .036); for (const s of [0, .022]) m.boite(x + .035 + s, .916, z - .01, .014, .008, .085, teinte(s ? '#a8432f' : '#c9684a')); m.boule(x - .03, .924, z - .045, .02, .015, .03, V[1], 8, 6); m.boule(x - .03, .933, z - .045, .009, .009, .012, teinte('#7a4a2a'), 6, 5); },
    pancakes: (x, z) => { for (let k = 0; k < 2; k++) m.dome(x + k * .012, .915 + k * .013, z, .055, .013, .055, fonce(teinte('#dba052'), 1 - k * .06), 0, 16, 2); m.boite(x + .008, .94, z, .02, .01, .02, teinte('#f8e07a')); m.boule(x - .055, .922, z + .045, .012, .011, .012, teinte('#c8303a'), 6, 5); },
    'pain-perdu': (x, z) => { tranche(x - .02, .915, z - .015); tranche(x + .015, .937, z + .01); m.boule(x + .05, .925, z + .045, .018, .016, .018, teinte('#fffaf0'), 8, 5); },
    'sud-ouest': (x, z) => { for (let k = 0; k < 5; k++) { m.boule(x - .04 + k * .02, .924, z - .015, .008, .015, .03, teinte('#b5524a'), 8, 5); } for (let k = 0; k < 4; k++) m.boule(x - .035 + k * .024, .922, z + .045, .012, .01, .012, teinte('#e3b14e'), 6, 4); verdure(x + .05, z + .02, .05); },
    mer: (x, z) => { huitre(x - .035, .915, z - .02); huitre(x + .03, .915, z - .035); crevette(x - .02, .915, z + .035, 1); crevette(x + .035, .915, z + .03, 3); },
  }[menu.id];
  for (let i = 0; i < 10; i++) {
    const a = place(i, sens), [x, , z] = polaire(.86, a, 0); m.dome(x, .9, z, .115, .014, .115, teinte('#fbfaf6'), 0, 18, 2); m.dome(x, .912, z, .08, .005, .08, teinte('#efece4'), 0, 16, 2); ASSIETTE(x, z, polaire(.86, a + sens * .06, .918));
    const [vx, , vz] = polaire(.76, a + .17 * sens, 0);
    if (menu.tasse) { m.coque([[.9, .03, .03, vx, vz], [.985, .034, .034, vx, vz]], BOISSON, 10); m.dome(vx, .984, vz, .034, .002, .034, BOISSON, 0, 10, 2); const [tx, , tz] = polaire(.7, a - .16 * sens, 0); m.coque([[.9, .028, .028, tx, tz], [.97, .037, .037, tx, tz]], teinte(i % 2 ? '#e8743b' : '#7fc4ac'), 10); m.dome(tx, .962, tz, .035, .002, .035, teinte('#4a2c1b'), 0, 10, 2); }
    else { m.tige([vx, .9, vz], [vx, .985, vz], .005, .005, VERRE, 5); m.dome(vx, .9, vz, .03, .006, .03, VERRE, 0, 10, 2); m.coque([[.985, .012, .012, vx, vz], [1.0, .034, .034, vx, vz], [1.03, .038, .038, vx, vz]], BOISSON, 10); m.coque([[1.03, .038, .038, vx, vz], [1.075, .031, .031, vx, vz]], VERRE, 10); }
  }

  // au milieu de la table, à partager
  if (['petit-dej', 'pancakes', 'pain-perdu'].includes(menu.id)) {
    if (menu.feu) { bol(2.75, '#fbfaf6', menu.id === 'pancakes' ? '#f3dca4' : '#f0cf7a', .7); bol(4.05, '#fbfaf6', [teinte('#c8303a'), teinte('#d8434a'), teinte('#4a4f8a')], .6); }
    for (const a of [.8, 3.4]) { const [x, y, z] = planche(a); for (let k = 0; k < 5; k++) croissant(x - .12 + k * .06, y + (k % 2) * .02, z + (k % 2 - .5) * .07, al() * 6.28); }
    { const [x, y, z] = planche(2.1); for (let k = 0; k < 6; k++) m.boite(x - .11 + (k % 3) * .1, y, z - .045 + (k > 2) * .09, .075, .035, .055, fonce(teinte('#b9742f'), .92 + al() * .16)); }
    bouteille(4.5, '#f2a53a'); bouteille(4.75, '#c8412f'); { const [x, z] = autour(.6, 5.5); m.coque([[.9, .06, .06, x, z], [1.12, .06, .06, x, z], [1.15, .035, .035, x, z]], fonce(INOX, .8), 14); m.dome(x, 1.15, z, .04, .03, .04, NOIR, 0, 12, 3); }
  } else if (menu.id === 'apero') {
    for (const a of [.8, 3.4]) { const [x, y, z] = planche(a, .4); for (let k = 0; k < 12; k++) m.dome(x - .16 + (k % 6) * .034, y + (k % 3) * .004, z - .055 + (k > 5) * .05, .032, .006, .032, fonce(teinte(k > 5 ? '#d98a7a' : '#a8382f'), .9 + al() * .2), 0, 10, 2); m.dome(x + .1, y, z + .03, .06, .035, .06, teinte('#f6ecd2'), 0, 16, 3); m.boite(x + .1, y, z - .06, .1, .04, .05, FROMAGE); m.boite(x - .08, y, z + .065, .12, .035, .035, teinte('#e8a83c')); for (let k = 0; k < 9; k++) m.boule(x + .16 + (al() - .5) * .04, y + .012 + al() * .02, z + (al() - .5) * .07, .012, .012, .012, teinte('#6d3b57'), 6, 5); }
    pain(2.1); pain(4.7); bol(1.45, '#f0e6d2', '#3f3a2a', .55); bol(2.75, '#f0e6d2', '#7f8a3a', .55); bol(4.05, '#f0e6d2', '#b8402c', .55); bouteille(5.5, '#e8a38f');
  } else if (menu.id === 'burger') {
    { const [x, y, z] = planche(.75, .38); for (let k = 0; k < 6; k++) { const q = [x - .12 + (k % 3) * .12, z - .05 + (k > 2) * .1]; m.dome(q[0], y, q[1], .052, .045, .052, PAIN, 0, 14, 4); } }
    { const [x, y, z] = planche(3.5, .38); for (let k = 0; k < 5; k++) { m.dome(x - .14 + k * .03, y + k * .003, z - .05, .035, .008, .035, teinte('#cf3f2c'), 0, 12, 2); m.boite(x - .14 + k * .035, y + k * .004, z + .05, .06, .006, .06, FROMAGE); } for (let k = 0; k < 14; k++) m.boule(x + .1 + (al() - .5) * .12, y + .02 + al() * .02, z + (al() - .5) * .14, .035, .012, .03, V[al() * 2 | 0], 6, 4); }
    bol(2.1, '#8a6a45', [teinte('#e9b949'), teinte('#f0c75c')]); bol(4.3, '#f0e6d2', '#c8301f', .5); bol(4.7, '#f0e6d2', '#e3b12e', .5); bouteille(5.4, '#e8a38f');
  } else if (menu.id === 'brunch') {
    { const [x, y, z] = planche(.75, .38); for (const s of [-.1, .08]) { for (let k = 0; k < 5; k++) m.tige([x + s, y + k * .016, z], [x + s + (al() - .5) * .006, y + .014 + k * .016, z], .062, .062, fonce(teinte('#dba052'), .9 + al() * .18), 16); m.dome(x + s, y + .078, z, .06, .004, .06, teinte('#e3a957'), 0, 16, 2); m.boite(x + s, y + .08, z, .026, .014, .026, teinte('#f8e07a')); } }
    { const [x, , z] = planche(2.05, .3); m.tige([x, .925, z], [x, .99, z], .1, .1, teinte('#a8622d'), 20); m.dome(x, .99, z, .105, .02, .105, teinte('#fbf4e6'), 0, 20, 3); for (let k = 0; k < 8; k++) m.boule(x + Math.cos(k * .785) * .075, 1.008, z + Math.sin(k * .785) * .075, .011, .009, .011, teinte('#e8843a'), 6, 5); }      // gâteau
    { const [x, y, z] = planche(3.5, .38); for (let k = 0; k < 6; k++) m.boule(x - .13 + k * .036, y + .04, z, .014, .045, .055, fonce(teinte('#c9803a'), .92 + al() * .16), 8, 6); for (let k = 0; k < 3; k++) { m.boule(x + .12, y + .012, z - .06 + k * .06, .035, .02, .024, V[1], 10, 6); m.boule(x + .125, y + .026, z - .06 + k * .06, .012, .01, .012, teinte('#7a4a2a'), 6, 5); } }
    bol(4.3, '#fbfaf6', [teinte('#c8412f'), teinte('#f2a53a'), teinte('#4a4f8a')], .8); bouteille(4.9, '#f2a53a'); { const [x, z] = autour(.6, 5.5); m.coque([[.9, .06, .06, x, z], [1.12, .06, .06, x, z], [1.15, .035, .035, x, z]], fonce(INOX, .8), 14); m.dome(x, 1.15, z, .04, .03, .04, NOIR, 0, 12, 3); }
  } else if (menu.id === 'sud-ouest') {
    { const [x, y, z] = planche(.75, .38); for (let k = 0; k < 9; k++) m.boule(x - .14 + k * .034, y + .022, z, .011, .024, .055, teinte(k % 2 ? '#a8433c' : '#bd5a50'), 8, 5); }
    { const [x, y, z] = planche(3.5, .38); m.boite(x - .08, y, z, .14, .055, .09, teinte('#e3b98a')); m.boite(x - .08, y + .055, z, .14, .006, .09, teinte('#f0d27a')); for (let k = 0; k < 4; k++) m.dome(x + .06 + (k % 2) * .075, y, z - .04 + (k > 1) * .08, .03, .02, .03, teinte('#f7efdc'), 0, 14, 3); }
    pain(2.1); bol(2.75, '#f0e6d2', '#6d2f3a', .5); bol(4.3, '#8a6a45', V, .9); bouteille(5.4, '#6d1f2c');
  } else if (menu.id === 'mer') {
    pain(2.1); bol(.9, '#fbfaf6', '#f1e6c4', .45); bol(1.3, '#fbfaf6', '#b0486a', .4); bol(4.1, '#fbfaf6', [teinte('#f0d53c'), teinte('#f7e36a')], .6); pain(4.75); bouteille(5.5, '#dfe9b8');
  } else if (menu.id === 'pizza') {
    { const [x, y, z] = planche(.75, .4); pizza(x - .1, y, z, .085); pizza(x + .1, y, z, .085); } { const [x, y, z] = planche(3.5, .4); for (let k = 0; k < 6; k++) m.boule(x - .12 + (k % 3) * .07, y + .024, z - .035 + (k > 2) * .07, .032, .024, .032, teinte('#f3e3c4'), 10, 6); m.dome(x + .13, y, z, .06, .03, .06, teinte('#fbf6ea'), 0, 12, 3); }
    bol(2.1, '#f0e6d2', V); bol(4.3, '#f0e6d2', '#c8301f', .6); bol(4.8, '#8a6a45', [teinte('#fbeecb'), teinte('#f3e0b0')], .7); bouteille(5.5, '#e8a38f');
  } else {
    bol(.75, '#8a6a45', V); bol(3.5, '#f0e6d2', menu.id === 'viande' ? [teinte('#ecd9a0'), teinte('#e4cb86'), V[2], V[0]] : V); pain(2.1); bouteille(5.1, '#e8a38f');
    if (menu.id === 'viande') { bol(4.2, '#fbfaf6', '#c8301f', .45); bol(4.5, '#fbfaf6', '#e3b12e', .45); bol(2.75, '#fbfaf6', '#f1e6c4', .45); }
  }

  // sur le grill
  if (menu.id === 'mer') {      // grill fermé sous un grand plateau de glace, l'araignée de mer au milieu
    m.dome(0, .955, 0, .46, .03, .46, fonce(INOX, .9), 0, 32, 2); m.dome(0, .975, 0, .42, .05, .42, teinte('#e8f3f6'), 0, 28, 4); for (let k = 0; k < 60; k++) { const a = al() * 6.28, q = .12 + al() * .28; m.boite(Math.cos(a) * q, 1.0 + (.4 - q) * .06, Math.sin(a) * q, .03, .02, .03, teinte(k % 3 ? '#f4fbfd' : '#d5e8ee')); }
    const CRABE = teinte('#d2502e'); m.boule(0, 1.075, 0, .105, .055, .12, CRABE, 16, 10); for (let k = 0; k < 14; k++) { const a = al() * 6.28, q = al() * .08; m.boule(Math.cos(a) * q, 1.125 - q * .25, Math.sin(a) * q, .009, .012, .009, fonce(CRABE, 1.15), 5, 4); }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a = (k - 2) * .42, h = [s * .09 * Math.cos(a), 1.07, .1 * Math.sin(a)], g = [s * .22 * Math.cos(a), 1.16, .24 * Math.sin(a)], b = [s * .33 * Math.cos(a * 1.1), 1.03, .36 * Math.sin(a * 1.1)], e = k === 4 ? .017 : .011; m.tige(h, g, e, e, CRABE, 6); m.tige(g, b, e, e * .5, fonce(CRABE, .9), 6); }
    for (let k = 0; k < 20; k++) { const [x, z] = autour(.385, k * .314); if (k % 4 === 0) huitre(x, 1.012, z, 1.2); else if (k % 4 === 2) { m.dome(x, 1.012, z, .026, .02, .026, teinte('#f0d53c'), 0, 10, 3); } else crevette(x, 1.014, z, k * 1.7, 1.25); }
  } else if (!menu.feu) { m.dome(0, .955, 0, .44, .25, .44, fonce(INOX, .62), 0, 32, 8); m.revolution([[.45, .95], [.455, .965], [.44, .985]], fonce(INOX, .9)); m.tige([.2, 1.16, -.07], [.2, 1.16, .07], .014, .014, NOIR, 8); }      // couvercle fermé
  else if (menu.id === 'pancakes' || menu.id === 'pain-perdu') {
    m.dome(0, .955, 0, .4, .016, .4, teinte('#35373b'), 0, 32, 2);
    for (let k = 0; k < 7; k++) { const [x, z] = k ? autour(.24, k * 1.047) : [0, 0]; if (menu.id === 'pancakes') { m.dome(x, .968, z, .085, .016, .085, fonce(teinte('#dba052'), .9 + al() * .2), 0, 20, 2); m.dome(x, .98, z, .07, .006, .07, fonce(teinte('#c98a3e'), .9 + al() * .2), 0, 18, 2); } else tranche(x, .968, z, 1.5); }
  } else if (menu.id === 'sud-ouest') {
    for (let k = 0; k < 5; k++) { const [x, z] = autour(.2, k * 1.257 + .3); magret(x, .965, z, 1.45); } for (let k = 0; k < 10; k++) { const [x, z] = autour(.35, k * .628); m.boule(x, .978, z, .024, .018, .024, fonce(teinte('#e3b14e'), .85 + al() * .25), 8, 5); }
  }
  else if (menu.id === 'burger') for (let k = 0; k < 9; k++) { const [x, z] = k < 3 ? autour(.16, k * 2.09 + .5) : autour(.31, k * 1.047); m.dome(x, .962, z, .055, .024, .055, fonce(STEAK, .85 + al() * .3), 0, 14, 3); if (k % 2) m.dome(x, .984, z, .05, .008, .05, FROMAGE, 0, 5, 2); }
  else if (menu.id === 'brunch') {      // sur la plancha : œufs, bacon, pain perdu, pommes de terre
    m.dome(0, .955, 0, .4, .016, .4, teinte('#35373b'), 0, 32, 2); for (let k = 0; k < 4; k++) oeuf(.13 + (k % 2) * .125, .969, -.17 + (k > 1) * .125, .055);
    for (let k = 0; k < 4; k++) m.boite(-.28 + k * .058, .968, -.13, .034, .01, .2, teinte(k % 2 ? '#a8432f' : '#c9684a')); for (let k = 0; k < 3; k++) m.boite(-.24 + k * .11, .968, .12, .09, .026, .12, fonce(teinte('#c98a3e'), .9 + al() * .2));
    for (let k = 0; k < 14; k++) m.boule(.18 + (al() - .5) * .19, .98, .14 + (al() - .5) * .2, .022, .016, .022, fonce(teinte('#e3b14e'), .85 + al() * .25), 8, 5);
  } else if (menu.id === 'pizza') { m.dome(0, .955, 0, .37, .02, .37, teinte('#cbb89a'), 0, 32, 2); for (let k = 0; k < 3; k++) pizza(...(([x, z]) => [x, .97, z])(autour(.215, k * 2.09 + .4)), .115); }
  else for (let i = 0; i < 9; i++) {
    const x = -.3 + i * .075, l = Math.sqrt(.36 ** 2 - x * x) * .82; if (Math.abs(x) < .09) continue;
    if (i % 3 === 2) for (const s of [-1, 1]) m.boule(x, .982, s * l * .5, .021, .021, l * .4, i > 4 ? MERGUEZ : SAUCISSE, 10, 8);
    else brochette(x, .982, 0, l);
  }
  return m.finir();
}

/** Fumée du grill : quelques bouffées transparentes qui montent et partent avec la brise. */
function fumee(n = 18) {
  const g = new InstancedBufferGeometry(), q = new PlaneGeometry(1, 1); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setIndex(q.index);
  g.setAttribute('graine', new InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => i / n)), 1)); g.instanceCount = n; return g;
}

function plaqueNom(nom, sens) {      // le nom, peint sur la coque, deux fois
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff8ee'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 92px Fraunces, Georgia, serif'; x.fillText(nom, 512, 66, 1000);
  const t = new CanvasTexture(c); t.anisotropy = 8; const plaques = [];
  for (const milieu of [Math.PI, sens * -Math.PI / 2, sens * Math.PI / 4]) {
    const f = new PlaneGeometry(1, 1, 24, 1), p = f.attributes.position, demi = .42;
    for (let i = 0; i < p.count; i++) { const a = milieu - p.getX(i) * 2 * demi, haut = p.getY(i) > 0; p.setXYZ(i, 2.345 * Math.cos(a), haut ? .39 : .15, 2.345 * Math.sin(a)); }
    plaques.push(f);
  }
  return { t, plaques };
}

export function creerBateau({ monde, GLSL, nom, couleur, sens }) {
  const { mat, ajouter } = monde, vide = new Mesh(new PlaneGeometry(.001, .001), monde.matObjet);
  vide.frustumCulled = false; monde.scene.add(vide);
  const SOMMET = 'attribute vec3 color; varying vec3 vP,vN,vC; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=mat3(modelMatrix)*normal; vC=color; gl_Position=projectionMatrix*viewMatrix*p; }';
  // gelcoat brillant : reflet du ciel sur les bords ; les braises (couleur > 1) brillent d'elles-mêmes
  const verni = mat({ vertexShader: SOMMET, fragmentShader: `${GLSL} varying vec3 vP,vN,vC; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n; if(uMiroir>.5&&vP.y<uLac) discard;
    if(vC.r>1.02){ gl_FragColor=vec4(vC*(.75+.35*bruit(vP.xz*22.+uT*1.6)),1.); return; }
    float d=max(0.,dot(n,uSoleil)), l=.60+.44*d+.10*n.y, f=pow(1.-max(0.,dot(n,v)),4.), s=pow(max(0.,dot(n,normalize(v+uSoleil))),70.);
    vec3 c=vC*l+(HORIZON*.55)*f*.55+vec3(1.,.94,.82)*s*.30; c*=mix(.62,1.,smoothstep(-.12,.22,vP.y-uLac)); gl_FragColor=vec4(voile(c,vP),1.); }` });
  const enfant = (g, m, ordre = 0) => { const o = new Mesh(g, m); o.frustumCulled = false; o.renderOrder = ordre; vide.add(o); return o; };
  enfant(coque(couleur, sens), verni); const table = new Mesh(new PlaneGeometry(.001, .001), monde.matObjet), dresses = {}; table.frustumCulled = false; vide.add(table);
  /** Dresse la table avec ce menu (chaque repas n'est modelé qu'une fois, quand on le demande). */
  const servir = menu => { if (!dresses[menu.id]) { const o = dresses[menu.id] = new Mesh(couvert(sens, menu), verni); o.frustumCulled = false; table.add(o); } for (const [id, o] of Object.entries(dresses)) o.visible = id === menu.id; };
  const { t, plaques } = plaqueNom(nom, sens), matNom = mat({ transparent: true, depthWrite: false, uniforms: { uNom: { value: t } }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: `${GLSL} uniform sampler2D uNom; varying vec2 vU; varying vec3 vP; void main(){ float a=texture2D(uNom,vU).a; if(a<.02) discard; gl_FragColor=vec4(voile(vec3(1.,.97,.92),vP),a); }` });
  for (const f of plaques) enfant(f, matNom, 2);
  const uFeu = { value: 0 }, bouffees = enfant(fumee(), mat({
    transparent: true, depthWrite: false, uniforms: { uFeu },
    vertexShader: `uniform float uT; attribute float graine; varying vec2 vU; varying float vV; varying vec3 vP; void main(){ float v=fract(uT*.13+graine), k=graine*37.; vec3 c=(modelMatrix*vec4(sin(k)*.2,.98,cos(k*1.7)*.2,1.)).xyz;
      c+=vec3(-.55,0.,.35)*pow(v,1.4)*2.6+vec3(sin(v*6.+k)*.09,v*1.35,cos(v*5.+k)*.09); vec4 p=viewMatrix*vec4(c,1.); p.xy+=position.xy*(.16+v*.95); vU=uv; vV=v; vP=c; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `${GLSL} uniform float uFeu; varying vec2 vU; varying float vV; varying vec3 vP; void main(){ if(uMiroir>.5) discard; float d=length(vU-.5)*2., n=fbm(vU*3.+vV*2.); float a=smoothstep(1.,.1,d+n*.5-.2)*smoothstep(0.,.12,vV)*pow(1.-vV,1.5)*.30*uFeu; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.93),vec3(1.,.86,.74),uSoir),a); }`,
  }), 5);
  return { objet: vide, table, servir, bouffees, uFeu, sens, nom };
}
