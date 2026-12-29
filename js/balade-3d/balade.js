// ================================================================
// Balade en 3D (balade-3d.html) : du ciel jusqu'au coin sauvage du lac,
// en passant par l'accueil, la passerelle et le ponton.
//
// Tout le scénario dépend d'un seul nombre, `t` (secondes) : positions des
// bateaux, des convives et de la caméra se calculent à partir de lui. On peut
// donc mettre en pause, revenir en arrière ou sauter à une étape.
// ================================================================
import { WebGLRenderer, PerspectiveCamera, Vector3 } from './three-r188.min.js';
import { creerMonde, GLSL } from './monde.js?v=20261226f';
import { ACCUEIL, enAccueil } from './lieu.js?v=20261226f';
import { hasard } from './formes.js';
import { FORMULES, MENUS, CUISSON, propose, heureEcrite } from './offre.js?v=20261229a';
import { creerBateau, place, R_SIEGE, PLANCHER } from './bateau.js?v=20261229a';
import { creerConvives, OBJET } from './convives.js?v=20261226c';

import { creerNature } from './nature.js?v=20261226f';
import { creerMusique } from './musique.js?v=20261226d';

const $ = id => document.getElementById(id);
const { sin, cos, PI, hypot, min, max, atan2, floor } = Math;
const borne = (v, a, b) => min(b, max(a, v)), pente = (a, b, v) => { const t = borne((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mele = (a, b, k) => a + (b - a) * k;
const tourne = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;      // d'un angle à l'autre par le plus court
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, tactile = matchMedia('(pointer: coarse)').matches;

// ── Scénario ─────────────────────────────────────────────────────
// Le film complet va de 0 à FIN. On n'en montre que des morceaux (voir montage), enchaînés par un fondu.
const BRIEFING = 11.5, MARCHE = 17.5, VITESSE = 1.55, RAMPE = 20.5, QUAI_VU = 31, ABORD = 38, DEPART = 47, LARGE = 60, TOUR = 75, OISEAUX = 88, POISSONS = 95, COIN = 102, FIN = 118;
const ETAPES = [
  { pose: 0, court: 'Le lac', titre: 'Un lac privé, vu du ciel', texte: 'À 30 km au sud de Bordeaux, un lac entouré d\'arbres, au calme. Votre sortie commence ici.' },
  { pose: 10.8, court: 'L\'accueil', titre: 'On se retrouve à l\'accueil', texte: (f, m) => `Vous arrivez 15 minutes avant l'heure de départ, ${m.id === 'grillades' ? 'avec vos grillades' : 'les mains dans les poches'}.` },
  { pose: 14.5, court: 'Le briefing', titre: 'Un petit briefing, et c\'est parti', texte: (f, m) => `Conduite du bateau, gilets, ${m.feu ? 'barbecue, ' : ''}zone de navigation : l'équipe vous montre tout. C\'est inclus, et votre temps sur l'eau n'est pas entamé.` },
  { pose: 25.4, court: 'La rampe', titre: 'On descend par la rampe', texte: 'Quelques pas sur la passerelle et vous êtes au bord de l\'eau.' },
  { pose: 34.5, court: 'Le ponton', titre: 'Vos bateaux vous attendent', texte: 'Le Martin-Pêcheur, orange, et Le Pic Vert, vert d\'eau. Jusqu\'à 10 personnes sur chacun.' },
  { pose: 44.5, court: 'À bord', titre: 'Tout le monde embarque', texte: (f, m) => `Chacun sa place autour de la table. Gilets${m.feu ? ', gaz' : ''} et ustensiles sont fournis, et il n'y a pas besoin de permis.` },
  { pose: 66, court: 'À table', titre: (f, m) => m.titre, texte: (f, m) => m.texte },
  { pose: 80, court: 'La balade', titre: 'Un petit tour sur l\'eau', texte: f => `Moteur électrique, presque aucun bruit. Vous avez ${f.duree} pour naviguer à votre rythme dans la zone autorisée.` },
  { pose: OISEAUX + 2.6, court: 'Les oiseaux', titre: 'Chut, on observe', texte: 'Un martin-pêcheur et un pic vert, comme nos deux bateaux. Un peu plus loin, un héron et une famille de canards.' },
  { pose: POISSONS + 2, court: 'Les poissons', titre: 'Et sous la surface…', texte: 'Penchez-vous un peu : les poissons passent tout près du bateau.' },
  { pose: FIN, court: 'Le coin sauvage', titre: 'Le coin sauvage du lac', texte: f => f.final },
];
/** Les morceaux joués : [étape, de, à, vitesse]. Le temps passé sur l'eau suit la durée de la formule. */
const montage = ({ film: [table, tour] }) => [[0, 0, 7.5, 1.6], [1, 7.5, BRIEFING, 1.15], [2, BRIEFING, 16.8, 1.05], [3, 22.8, 28.6, 1.2], [4, 32.6, 36.6, 1], [5, 41.2, 44.8, 1.2], [5, 47.4, 52.2, 1.3], [6, LARGE, LARGE + table, 1], [7, TOUR, TOUR + tour, 1], [8, OISEAUX + .9, OISEAUX + 5.2, 1.05], [9, POISSONS, POISSONS + 3.8, 1], [10, COIN + 7.6, FIN, 1.25]];

demarrer().catch(err => {
  console.error(err); const p = $('attente').querySelector('p'); p.textContent = 'La balade en 3D ne peut pas s\'afficher sur cet appareil. ';
  const a = document.createElement('a'); a.href = './#bateaux'; a.textContent = 'Voir les bateaux en images'; p.append(a);
});

/** Courbe douce passant par des points [x, z], parcourue à la distance d. */
function chemin(P) {
  const q = i => P[borne(i, 0, P.length - 1)], pts = [];
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 24; j++) { const t = j / 24, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; pts.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  pts.push(P.at(-1)); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = L.at(-1), a = d => { d = borne(d, 0, total); let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / (L[i] - L[i - 1]); return [mele(pts[i - 1][0], pts[i][0], k), mele(pts[i - 1][1], pts[i][1], k)]; };
  return { total, a, cap: d => { const u = a(max(0, d - .8)), v = a(min(total, d + .8)); return atan2(v[1] - u[1], v[0] - u[0]); } };
}

async function demarrer() {
  const toile = $('scene'), rendu = new WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' }), cam = new PerspectiveCamera(50, 1, .15, 6000);
  let pixels = min(devicePixelRatio || 1, tactile ? 1.5 : 1.75); rendu.setPixelRatio(pixels);
  const [monde] = await Promise.all([creerMonde({ rendu, cam, tactile }), document.fonts ? document.fonts.load('700 92px Fraunces').catch(() => {}) : 0]);
  const { T, U, scene, sol } = monde, LAC = T.lac, PONTON = LAC + .39;
  const en = (u, n, y = 0) => { const q = enAccueil(u, n); return new Vector3(q.x, y, q.z); }, enPlat = (u, n) => { const q = enAccueil(u, n); return [q.x, q.z]; }, AVANT = ACCUEIL.cap - PI / 2;

  // ── Les bateaux ──────────────────────────────────────────────
  const orange = creerBateau({ monde, GLSL, nom: 'Le Martin-Pêcheur', couleur: '#e8743b', sens: -1 }), vert = creerBateau({ monde, GLSL, nom: 'Le Pic Vert', couleur: '#7fc4ac', sens: 1 });
  const bateaux = [orange, vert], QUAI = [[16.35, 21], [9.05, 21]];
  const sorties = QUAI.map(([u, n], i) => chemin([enPlat(u, n), enPlat(u, n + 6), enPlat(u + (i ? -1 : .6), n + 14), enPlat(u + (i ? -4 : -1), n + 26), enPlat(u - (i ? 10 : 7), n + 44)]));
  const larges = [[0, 0], [1, 9]].map(([, d]) => chemin([[-296, -128], [-314, -139], [-334, -150], [-356, -164], [-380, -178]].map(([x, z]) => [x + d * .5, z - d * .87])));
  const coins = [[0, 0], [1, 9.5]].map(([, d]) => chemin([[-410, -190], [-424, -196], [-440, -202], [-452, -206]].map(([x, z]) => [x + d * .35, z - d * .93])));
  const nature = creerNature({ monde, GLSL }), postes = [[14.2, 3.1, 1.6], [18.5, -4.6, -2.6]].map(([f, r, e]) => chemin([[0, 0], [2, e * .3], [6, e]].map(([a, b]) => { const p = nature.pt(f - a * .15, r + a * .8 * Math.sign(-e) + b * .2); return [p[0], p[2]]; })));
  /** Où est le bateau i à l'instant t : position, cap de marche, vitesse. */
  function bateau(i, t) {
    const B = i ? 1 : 0; let c, d, v, h;
    if (t < LARGE) { const a = max(0, t - DEPART - B * 1.1), k = 2.4; c = sorties[i]; d = a < 5 ? k * a * a / 10 : k * (a - 2.5); v = min(k, k * a / 5); h = a ? c.cap(d) : AVANT; h = tourne(AVANT, h, pente(0, 5, a)); }
    else if (t < OISEAUX) { c = larges[i]; v = 1.75; d = (t - LARGE) * v + B * 1.5; h = c.cap(d); }
    else if (t < COIN) { const a = t - OISEAUX; [c, d, v] = [postes[i], a * .3, .3]; h = c.cap(d); }
    else { const a = t - COIN, D = 12; c = coins[i]; d = (c.total - 1.5) * (1 - (1 - min(1, a / D)) ** 1.9); v = a < D ? 1.9 * (c.total - 1.5) / D * (1 - a / D) ** .9 : 0; h = c.cap(d) + (i ? -.05 : .04) * max(0, a - D) * .5; }
    const [x, z] = c.a(d); return { x, z, h, v, cap: h - bateaux[i].sens * -PI / 2, y: LAC + .012 * sin(t * 1.3 + i * 2) };
  }
  const surBateau = (e, lx, ly, lz) => new Vector3(e.x + cos(e.cap) * lx - sin(e.cap) * lz, e.y + ly, e.z + sin(e.cap) * lx + cos(e.cap) * lz);

  /** Où passent les poissons : le long du bateau choisi, du côté opposé à l'autre bateau. */
  const COTE = 3.5, versBanc = () => { const a = bateau(choix, POISSONS), b = bateau(1 - choix, POISSONS); return atan2(a.z - b.z, a.x - b.x) + (choix ? .5 : -.5); }, banc = t => { const e = bateau(choix, t), q = versBanc(); return [e.x + cos(q) * COTE, e.z + sin(q) * COTE]; };

  // ── Les convives : 20 personnes, en petits groupes face au lac ─
  const HAUTS = ['#f3efe6', '#e8743b', '#2f5d73', '#f5b841', '#c9563c', '#7fa58f', '#e9c9b5', '#3f4f6b', '#b4501e', '#f1d9a8', '#8fb3c4', '#d98d7a'], BAS = ['#3d4a5c', '#c9b48f', '#5f6b52', '#e6ddcb', '#6b4632', '#8c9bab'], CHEVEUX = ['#3a2a20', '#6b4329', '#c79a56', '#1f1c1b', '#a2502a', '#8a8178', '#4d3526'], PEAUX = ['#f0c6a4', '#e3ad86', '#c98d63', '#f4d2b8', '#8d5a3b', '#dba27a'];
  const COIFFURES = [1, 2, 4, 3, 1, 5, 2, 1, 4, 2, 1, 3, 5, 1, 2, 4, 1, 2, 3, 1], PORTE = { 0: 'glaciere', 1: 'plateau', 3: 'panier', 4: 'bouteille', 6: 'plateau', 7: 'glaciere', 10: 'panier', 13: 'bouteille', 15: 'plateau', 18: 'glaciere' };
  const HOTE = [11.35, .75], HOTE_APRES = [10.3, 1.95];      // la personne de l'équipe qui fait le briefing, puis se range près de la rampe
  const al = hasard(77), N = 20, VISITEUR = 8, REMPLIR = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9];      // les places du fond d'abord
  const gens = Array.from({ length: N }, (_, i) => ({ haut: HAUTS[(i * 5 + 1) % 12], bas: BAS[(i * 7) % 6], cheveux: CHEVEUX[(i * 3) % 7], peau: PEAUX[(i * 5 + 2) % 6], coiffure: COIFFURES[i], taille: .93 + al() * .12, porte: OBJET[PORTE[i]] || 0, phase: al() * 6.28 }));
  gens.push({ haut: '#1f4e5f', bas: '#3d4a5c', cheveux: '#6b4329', peau: '#f0c6a4', coiffure: 3, taille: 1.0, porte: 0, phase: 1 });
  const convives = creerConvives({ monde, GLSL, gens });
  let choix = 0, formule = FORMULES[3], menu = MENUS[0], suite = montage(formule);      // choix du visiteur : bateau (0 orange, 1 vert), créneau, repas
  /** Ce que porte ou lève une personne, selon le repas choisi. */
  const objetPour = o => menu.feu && !menu.tasse ? o : o === OBJET.plateau ? OBJET.panier : o === OBJET.bouteille && menu.tasse ? OBJET.rien : o === OBJET.verre && menu.tasse ? OBJET.tasse : o;

  const w = ACCUEIL.passerelle, HAUT = sol(...enPlat(w.u, w.n)), ENTREE_RAMPE = [11.3, 1.8], SUITE = [ENTREE_RAMPE, [11.3, 14.5], [12.7, 16.4], [12.7, 21]], ECART = .92, MONTEE = 2.6;
  // Où chacun attend, par groupes, dans le repère de l'accueil (u = le long de la clôture, n = vers le lac)
  const GROUPES = [
    [[12.75, 2.5], [13.6, 2.35], [12.9, 1.35], [14.1, 1.5]],            // contre la barrière, près de la rampe
    [[9.9, 1.2], [9.0, .75], [9.7, .1], [8.5, -.2]],                    // près du brasero
    [[10.85, -1.7], [11.8, -1.5], [11.45, -2.6]],                       // entre les tables hautes (le visiteur est le premier)
    [[6.7, -.9], [7.55, -.6], [6.1, -1.8], [7.4, -1.75]],               // au bord de l'abri
    [[10.3, -6.1], [11.25, -5.7], [12.2, -6.2], [10.8, -7.1], [11.9, -7.2]],      // sur l'herbe
  ];
  const attente = GROUPES.flatMap(g => { const c = [0, 1].map(k => g.reduce((q, p) => q + p[k], 0) / g.length); return g.map(p => ({ p, vers: borne((c[0] - p[0]) * .75, -.6, .6) })); });      // vers : léger quart de tour vers les autres
  const versHote = attente.map(({ p }) => { const a = en(...p), b = en(...HOTE); return atan2(b.z - a.z, b.x - a.x); });
  const trajets = attente.map(({ p }, i) => {
    const pts = [p, ...SUITE], L = pts.map((q, k) => k ? hypot(q[0] - pts[k - 1][0], q[1] - pts[k - 1][1]) : 0), rampe = MARCHE + .85 + (i * ECART - (i < VISITEUR ? 1.5 : 0) + 1.5) / VITESSE;      // l'un après l'autre à l'entrée de la rampe
    return { pts, L, total: L.reduce((a, b) => a + b), depart: rampe - L[1] / VITESSE };
  });
  /** Point du trajet de la personne i, à s mètres de l'endroit où elle attendait, décalé de c mètres sur la droite. */
  function aPied(i, s, c = 0) {
    const { pts, L, total } = trajets[i], brut = q => { let k = 1; q = borne(q, 0, total); while (k < pts.length - 1 && q > L[k]) q -= L[k++]; const f = min(1, q / L[k]); return [0, 1].map(j => mele(pts[k - 1][j], pts[k][j], f)); };
    const e = min(.55, s, total - s) || 0, a = brut(s - max(e, .02)), b = brut(s + max(e, .02)), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, du = (b[0] - a[0]) / l, dn = (b[1] - a[1]) / l, cote = c * pente(0, 2, s), u = (a[0] + b[0]) / 2 + dn * cote, n = (a[1] + b[1]) / 2 - du * cote, p = en(u, n);      // les virages sont arrondis
    p.y = n < w.n - .1 ? sol(p.x, p.z) + .02 : n < w.n + w.longueur ? HAUT + .06 - (HAUT - LAC - .42) * borne((n - w.n) / (w.longueur - 1), 0, 1) : PONTON; return { p, cap: atan2(-dn * cos(ACCUEIL.cap) + du * sin(ACCUEIL.cap), du * cos(ACCUEIL.cap) + dn * sin(ACCUEIL.cap)) };
  }
  const distance = (i, t) => max(0, t - trajets[i].depart) * VITESSE, arrivee = i => trajets[i].depart + trajets[i].total / VITESSE;
  const sonBateau = i => (i + VISITEUR + choix) % 2, saPlace = i => REMPLIR[floor(i / 2)], ANGLE = i => place(saPlace(i), bateaux[sonBateau(i)].sens);

  function placer(i, t, ambiance, cache) {
    const g = gens[i], b = sonBateau(i), quai = arrivee(i), taille = cache ? 0 : g.taille, ph = ambiance + g.phase, cote = (i % 2 ? .27 : -.27);
    if (t < quai) {
      const d = distance(i, t), part = pente(-.35, .45, t - trajets[i].depart), { p, cap } = aPied(i, d, cote), ecoute = pente(BRIEFING - .5, BRIEFING + 1, t), face = tourne(AVANT + attente[i].vers, versHote[i], ecoute), porte = objetPour(g.porte);
      const seul = !porte || porte === OBJET.bouteille, m = part, plateau = porte === OBJET.plateau || porte === OBJET.panier, bal = sin(d * 4.1 + g.phase) * .45 * m;
      return convives.regler(i, { x: p.x, y: p.y, z: p.z, cap: tourne(face, cap, part), phase: d * 4.1 + g.phase, marche: m, taille, objet: porte, tete: sin(ph * .5) * .15 + borne(attente[i].vers * 1.6, -.7, .7) * (1 - part) * (1 - ecoute) * pente(-.1, .6, sin(ph * .43)), penche: .03 * m,
        bras: plateau ? [.35, 1.05, .35, 1.05] : porte === OBJET.glaciere ? [-bal, .2, 0, .02] : [-bal, .25, seul ? bal : 0, .25] });
    }
    // monter à bord : du ponton au seuil, puis le long de la table jusqu'à sa place
    const e = bateau(b, t), k = (t - quai) / MONTEE, s = bateaux[b].sens, A = ANGLE(i); let r, a = 0, h = PLANCHER, assis = 0, lacet;
    if (k < 1) {
      const depart = aPied(i, trajets[i].total, cote).p, dx = depart.x - e.x, dz = depart.z - e.z, lx = cos(e.cap) * dx + sin(e.cap) * dz, lz = -sin(e.cap) * dx + cos(e.cap) * dz;
      const q = pente(0, .38, k), f = pente(.34, .8, k); assis = pente(.74, 1, k); r = mele(mele(lx, 1.2, q), R_SIEGE, pente(.7, 1, k)); a = A * f; h = mele(PONTON - LAC, mele(.46, PLANCHER, pente(.24, .36, k)), pente(.05, .16, k)); h = mele(h, .13, assis);
      const zz = lz * (1 - q), x = r * cos(a) - zz * sin(a), z = r * sin(a) + zz * cos(a), P = surBateau(e, x, h, z); lacet = f > 0 && k < .8 ? a + s * PI / 2 * Math.sign(A * s) : a + PI; if (k < .34) lacet = PI; lacet = tourne(lacet, A + PI, pente(.7, .92, k));
      return convives.regler(i, { x: P.x, y: P.y, z: P.z, cap: e.cap + lacet, phase: k * 15, marche: (1 - assis) * .8, assis, taille, objet: k < .75 ? objetPour(g.porte) : 0, bras: objetPour(g.porte) ? [.35, .9, .35, .9] : [.1, .3, .1, .3] });
    }
    // à table : la plupart mangent et bavardent, un cuisinier retourne les grillades, quelques-uns lèvent leur verre
    const P = surBateau(e, R_SIEGE * cos(A), .13, R_SIEGE * sin(A)), place10 = saPlace(i), chef = menu.feu && place10 === 6, boit = i % 5 === 1 || i % 7 === 3 || place10 === 1, sante = pente(.55, .95, sin(ambiance * .55 + (boit ? i * .2 : 0))), barreur = place10 === 2 && t > DEPART - 2 && t < COIN + 12;
    let bras = [.62 + .07 * sin(ph * .9), .95 + .1 * sin(ph * .7), .62 + .07 * sin(ph * 1.1), .95 + .1 * sin(ph * .8)], objet = 0, penche = .07 + .03 * sin(ph * .4);
    if (chef) { objet = OBJET.pince; bras = [.6, .9, 1.02 + .09 * sin(ambiance * 2.2), .52 + .12 * sin(ambiance * 2.2 + 1)]; penche = .2; } else if (boit) { objet = objetPour(OBJET.verre); bras = [.6, .95, mele(.55, 1.25, sante), mele(1.05, .75, sante)]; }
    if (barreur) { bras[0] = -.35; bras[1] = .35; }
    let tete = .6 * sin(ph * .31) * pente(.1, .6, Math.abs(sin(ph * .23)));
    if (t >= OISEAUX && t < COIN) {      // tout le monde regarde les oiseaux, puis les poissons ; quelques-uns les montrent du doigt
      const [vx, vz] = t < POISSONS ? [nature.PERCHE[0], nature.PERCHE[2]] : banc(t), d = atan2(vz - P.z, vx - P.x) - e.cap - A - PI, q = atan2(sin(d), cos(d)); tete = borne(q, -1.15, 1.15) + .06 * sin(ph);
      if (Math.abs(q) < 1.2 && i % 3 === 0) { bras[2] = 1.35 + .05 * sin(ph * 2); bras[3] = .08; objet = 0; }
    }
    convives.regler(i, { x: P.x, y: P.y, z: P.z, cap: e.cap + A + PI, assis: 1, taille, objet, bras, penche, tete });
  }

  /** La personne de l'équipe : elle montre un gilet, puis laisse passer tout le monde. */
  function placerHote(t, ambiance) {
    const parle = t < RAMPE, [u, n] = parle ? HOTE : HOTE_APRES, p = en(u, n), g = gens[N], geste = pente(-.2, .7, sin(ambiance * 1.7)), montre = pente(BRIEFING - 1, BRIEFING + .6, t);
    convives.regler(N, { x: p.x, y: sol(p.x, p.z) + .02, z: p.z, cap: parle ? AVANT + PI + .25 + .3 * sin(ambiance * .7) : AVANT + PI / 2, phase: 0, taille: t < ABORD ? g.taille : 0, objet: OBJET.gilet, tete: .25 * sin(ambiance * .9), penche: .02,
      bras: [.35, 1.05, mele(.35, .75 + .55 * geste, montre), mele(1.05, .9 + .3 * geste, montre)] });
  }

  // ── Les plans de caméra ──────────────────────────────────────
  // Chacun renvoie l'œil et le point regardé ; tour = on tourne autour du sujet, sinon on tourne la tête.
  const haut = () => cam.aspect < .8, V3 = (x, y, z) => new Vector3(x, y, z), yeux = (t) => { const { p } = aPied(VISITEUR, distance(VISITEUR, t), .1); p.y += 1.68; return p; };
  const milieu = t => { const a = bateau(0, t), b = bateau(1, t); return V3((a.x + b.x) / 2, LAC + .9, (a.z + b.z) / 2); };
  const autour = (c, r, angle, y) => V3(c.x + cos(angle) * r, LAC + y, c.z + sin(angle) * r);
  const PLANS = [
    { de: 0, a: 7.5, cam: t => { const k = pente(0, 7.5, t), c = en(11, 14, LAC); const de = haut() ? V3(-720, 470, -330) : V3(-800, 330, -330), vers = haut() ? V3(-130, 0, -60) : V3(-240, 0, -60); return { oeil: de.lerp(V3(c.x - 38, 58, c.z + 66), k), cible: vers.lerp(c, pente(0, 5.5, t)), fov: haut() ? 54 : 44, tour: 1 }; } },
    { de: 7.5, a: BRIEFING, lien: 3, cam: t => { const k = pente(7.5, 13, t); return { oeil: en(mele(6.2, 7.6, k), mele(-14.5, -11.5, k), sol(...enPlat(7, -12)) + mele(5, 3.9, k)), cible: en(10.3, mele(-1.5, 2, k), sol(...enPlat(11, -3)) + 1), fov: haut() ? 62 : 50 }; } },
    { de: BRIEFING, a: RAMPE, lien: 1.7, cam: t => { const k = pente(BRIEFING, 17, t), h = sol(...enPlat(...HOTE)); return { oeil: en(mele(9.0, 9.5, k), mele(-5.2, -4.3, k), h + mele(2.5, 2.15, k)), cible: en(HOTE[0], HOTE[1], h + 1.25), fov: haut() ? 58 : 46 }; } },
    { de: RAMPE, a: QUAI_VU, lien: 1.8, cam: t => { const o = yeux(t), s = distance(VISITEUR, t), d = aPied(VISITEUR, max(4.5, s) + 5.5).p, b = en(12.7, 22, LAC + .6), k = pente(23, 27, t); return { oeil: o, cible: V3(mele(d.x, b.x, k), mele(d.y + 1.15, b.y, k), mele(d.z, b.z, k)), fov: haut() ? 68 : 60, marche: 1 }; } },
    { de: QUAI_VU, a: ABORD, lien: 1.6, cam: t => { const o = en(mele(12.6, 14.7, pente(31, 33.5, t)), mele(14.6, 15.3, pente(31, 34, t)), PONTON + 1.95), k = haut() ? pente(33, 36.2, t) : .5, q = en(mele(15.8, 9.8, k), 21, LAC + .75); return { oeil: o, cible: q, fov: haut() ? 72 : 74 }; } },
    { de: ABORD, a: LARGE, cam: t => { const f = haut() ? 1.75 : 1, s = pente(DEPART - 2, LARGE, t), m = milieu(t); return { oeil: autour(m, mele(12.5, 15, s) * f, AVANT - .3 + .35 * pente(ABORD, 46, t) + 2.2 * s, mele(4.6, 4.2, s) * f), cible: V3(m.x, LAC + 1, m.z), fov: 50, tour: 1 }; } },
    { de: LARGE, a: TOUR, cam: t => { const e = bateau(choix, t), s = bateaux[choix].sens, k = pente(LARGE, TOUR, t), A = place(REMPLIR[floor(VISITEUR / 2)], s) + s * mele(.16, -.12, k), o = surBateau(e, 1.72 * cos(A), mele(1.62, 1.72, k), 1.72 * sin(A)), v = surBateau(e, -.75 * cos(A), mele(.92, 1.0, k), -.75 * sin(A)); return { oeil: o, cible: v, fov: haut() ? 80 : 68 }; } },
    { de: TOUR, a: OISEAUX, cam: t => { const m = milieu(t), k = (t - TOUR) / (OISEAUX - TOUR), e = bateau(0, t), f = haut() ? 1.7 : 1.05; return { oeil: autour(m, mele(15, 12, k) * f, e.h + 2.5 - k * 1.5, mele(3.1, 2.3, k) * f), cible: m, fov: 46, tour: 1 }; } },
    { de: OISEAUX, a: POISSONS, cam: t => { const k = pente(OISEAUX, POISSONS, t), h = haut(), [x, y, z] = nature.pt(mele(-.12, .12, k) - (h ? .35 : 0), mele(.1, .02, k) - (h ? .02 : 0), 1.72), v = nature.pt(6, h ? .02 : -.3, h ? .95 : 1.12); return { oeil: V3(x, y, z), cible: V3(...v), fov: h ? 60 : 46 }; } },
    { de: POISSONS, a: COIN, cam: t => { const e = bateau(choix, t), q = versBanc(), k = pente(POISSONS, POISSONS + 4, t), f = haut() ? 1.12 : 1, r = mele(7.1, 6.6, k) * f, a = q + mele(.16, -.1, k); return { oeil: V3(e.x + cos(a) * r, LAC + 3.5 * f, e.z + sin(a) * r), cible: V3(e.x + cos(q) * 3.1, LAC, e.z + sin(q) * 3.1), fov: haut() ? 58 : 46 }; } },
    { de: COIN, a: 1e9, cam: t => { const m = milieu(t), k = pente(COIN, FIN, t), f = haut() ? 2 : 1; return { oeil: autour(m, mele(20, 17, k) * f, mele(-.42, -2.55, k), mele(4.6, 2.3, k) * mele(1, f, .6)), cible: V3(m.x, m.y + mele(0, .55, k), m.z), fov: 46, tour: 1 }; } },
  ];
  function cadrer(t) {
    const i = max(0, PLANS.findIndex(p => t < p.a)), p = PLANS[i], v = p.cam(t); if (!p.lien || t > p.de + p.lien) return v;
    const a = PLANS[i - 1].cam(t), k = pente(p.de, p.de + p.lien, t); return { ...v, oeil: a.oeil.lerp(v.oeil, k), cible: a.cible.lerp(v.cible, k), fov: mele(a.fov, v.fov, k), tour: k < .5 ? a.tour : v.tour };
  }

  // ── Interface ────────────────────────────────────────────────
  let t = 0, joue = false, commence = false, fini = false, etape = -1, lacet = 0, tangage = 0, zoom = 1, dernierGeste = -1e9, ambiance = 0, saut = 0, reglages = true;      // reglages : le panneau des choix est ouvert
  const etapes = ETAPES.map((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = e.court; b.setAttribute('aria-label', `Étape ${i + 1} : ${e.court}`); b.onclick = () => aller(i); $('etapes').append(b); return b; });
  const dit = v => (typeof v === 'function' ? v(formule, menu) : v).replace(/(\d) (h|km|min|personnes)\b/g, '$1\u00a0$2');
  function afficher(i) {
    etape = i; $('titre').textContent = dit(ETAPES[i].titre); $('texte').textContent = dit(ETAPES[i].texte); etapes.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'step' : 'false'));
    const r = $('etapes'), b = etapes[i]; r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: calme ? 'auto' : 'smooth' });
  }
  const etat = () => { document.body.dataset.etat = reglages ? 'debut' : fini ? 'fin' : 'balade'; $('b-jouer').setAttribute('aria-label', joue ? 'Mettre en pause' : 'Reprendre'); $('b-jouer').textContent = joue ? '❚❚' : '▶'; $('b-suivant').disabled = etape === ETAPES.length - 1; $('b-avant').disabled = etape === 0; ecouter(); };
  // La musique accompagne la balade ; elle s'arrête en pause, dans le panneau des choix ou quand la page est cachée
  const musique = creerMusique(); let son = true; try { son = localStorage.getItem('balade-son') !== 'non'; } catch { /* navigation privée */ }
  const ecouter = () => { if (musique) musique.regler(son && commence && !reglages && !document.hidden && (joue || fini || calme)); };
  const montrerSon = () => { $('b-son').setAttribute('aria-pressed', String(son)); $('b-son').title = son ? 'Couper la musique' : 'Remettre la musique'; }; montrerSon(); $('b-son').hidden = !musique;
  $('b-son').onclick = () => { son = !son; try { localStorage.setItem('balade-son', son ? 'oui' : 'non'); } catch { /* navigation privée */ } montrerSon(); ecouter(); };
  document.addEventListener('visibilitychange', ecouter);
  const recentrer = () => { lacet = tangage = 0; zoom = 1; };
  function aller(i, lancer = !calme) { i = borne(i, 0, ETAPES.length - 1); t = calme || !lancer ? ETAPES[i].pose : suite.find(q => q[0] === i)[1]; reglages = false; commence = true; joue = lancer && !calme; fini = calme && i === ETAPES.length - 1; saut = 1; recentrer(); afficher(i); etat(); }
  function choisir(b) { choix = b; for (const [k, id] of ['b-orange', 'b-vert'].entries()) $(id).setAttribute('aria-pressed', String(k === b)); saut = .6; try { sessionStorage.setItem('balade-bateau', b); } catch { /* navigation privée */ } }
  // Le créneau et le repas : une pastille par choix. Changer de créneau propose le repas qui va avec.
  const pastilles = (id, liste, clic) => liste.map(o => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span aria-hidden="true"></span> <b></b><small></small>'; b.children[0].textContent = o.icone; b.children[1].textContent = o.nom; b.children[2].textContent = o.duree || ''; b.onclick = () => clic(o); $(id).append(b); return b; });
  const marquer = (boutons, liste, o) => boutons.forEach((b, k) => b.setAttribute('aria-pressed', String(liste[k] === o)));
  function choisirMenu(m) {
    menu = m; marquer(bMenus, MENUS, m); bateaux.forEach(b => b.servir(m)); $('l-reserver').href = `./?formule=${formule.id}${m.option ? '&option=' + m.option : ''}#reservation`; if (etape >= 0) afficher(etape); if (commence) saut = .6;
    try { sessionStorage.setItem('balade-menu', m.id); } catch { /* navigation privée */ }
  }
  function choisirFormule(f, m) {
    if (!m || !propose(m, f)) m = MENUS.find(q => q.id === f.menu); bMenus.forEach((b, k) => { b.hidden = !propose(MENUS[k], f); });
    const q = suite.findLastIndex(b => b[1] <= t); formule = f; suite = montage(f); $('note-repas').textContent = CUISSON.includes(f.id) ? 'Cuisson possible sur ce créneau.' : f.id === 'petit-dej' ? 'Créneau court : seuls les pancakes et le pain perdu se cuisent à bord.' : 'Créneau trop court pour cuisiner : repas sans cuisson.'; if (!fini) t = min(t, suite[q][2] - .1); marquer(bFormules, FORMULES, f); choisirMenu(m);
    try { sessionStorage.setItem('balade-formule', f.id); } catch { /* navigation privée */ }
  }
  const bFormules = pastilles('formules', FORMULES, f => choisirFormule(f)), bMenus = pastilles('menus', MENUS, m => choisirMenu(m));
  $('b-regler').onclick = () => { reglages = true; joue = false; $('b-debut').textContent = fini ? 'Revoir la balade' : 'Reprendre la balade'; etat(); $('b-debut').focus({ preventScroll: true }); };
  $('b-orange').onclick = () => choisir(0); $('b-vert').onclick = () => choisir(1);
  $('b-debut').onclick = () => { if (!commence && window.bfTrack) window.bfTrack('debut_balade_3d'); const reprise = commence; commence = true; if (calme) aller(reprise ? etape : 1); else if (fini) aller(0); else { joue = true; reglages = false; recentrer(); etat(); } $('b-jouer').focus({ preventScroll: true }); };
  $('b-revoir').onclick = () => aller(0); $('b-jouer').onclick = () => { if (calme) return aller(etape + 1); if (fini) return aller(0); joue = !joue; etat(); };
  $('b-suivant').onclick = () => aller(etape + 1); $('b-avant').onclick = () => aller(etape - 1);
  addEventListener('keydown', e => { if (e.target.closest('button,a') && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; if (e.key === ' ') { e.preventDefault(); (document.body.dataset.etat === 'debut' ? $('b-debut') : $('b-jouer')).click(); } if (e.key === 'ArrowRight') aller(etape + 1); if (e.key === 'ArrowLeft') aller(etape - 1); });

  // Glisser pour regarder autour de soi (ou tourner autour des bateaux), pincer ou molette pour zoomer
  const doigts = new Map(); let pince = 0; const zoomer = k => { zoom = borne(zoom * k, .6, 2.6); dernierGeste = performance.now(); };
  toile.addEventListener('pointerdown', e => { doigts.set(e.pointerId, [e.clientX, e.clientY]); pince = 0; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener('pointermove', e => {
    const d = doigts.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; d[0] = e.clientX; d[1] = e.clientY; dernierGeste = performance.now();
    if (doigts.size === 2) { const [a, b] = [...doigts.values()], l = hypot(a[0] - b[0], a[1] - b[1]); if (pince) zoomer(l / pince); pince = l; return; }
    lacet += dx * .0045; tangage = borne(tangage + dy * .0035, -1, 1);
  });
  for (const n of ['pointerup', 'pointercancel']) toile.addEventListener(n, e => { doigts.delete(e.pointerId); pince = 0; });
  toile.addEventListener('wheel', e => { e.preventDefault(); zoomer(Math.exp(-e.deltaY * .0011)); }, { passive: false });

  // ── Une image ────────────────────────────────────────────────
  const HEURES = [[0, -.25, 0], [ABORD, -.05, 0], [DEPART, 0, 0], [LARGE, 0, .12], [TOUR, 0, .55], [OISEAUX, 0, .7], [COIN, 0, .85], [FIN, 0, 1]];      // instant, heures avant le départ, part de la sortie écoulée
  const avancee = () => { let i = 1; while (i < HEURES.length - 1 && t > HEURES[i][0]) i++; const [a, b] = [HEURES[i - 1], HEURES[i]], k = borne((t - a[0]) / (b[0] - a[0]), 0, 1); return [mele(a[1], b[1], k), mele(a[2], b[2], k)]; };
  const soleils = FORMULES.map(f => f.lumiere.map(([x, y, z]) => V3(x, y, z).normalize()));
  function image3d(dt) {
    if (!calme) { ambiance += dt; U.uT.value += dt; }
    let q = max(0, suite.findLastIndex(b => b[1] <= t));
    if (joue) { t += dt * suite[q][3]; if (t >= suite[q][2]) { if (q === suite.length - 1) { t = FIN; fini = true; joue = false; etat(); } else { const coupe = suite[q + 1][1] !== suite[q][2]; t = suite[++q][1]; if (coupe) recentrer(); } } }
    if (suite[q][0] !== etape) { afficher(suite[q][0]); etat(); }
    const [avant, part] = avancee(), k = FORMULES.indexOf(formule); U.uSoir.value = mele(...formule.soir, part * part); U.uSoleil.value.lerpVectors(...soleils[k], part).normalize();
    const heure = heureEcrite(formule.debut + avant + part * (formule.fin - formule.debut)); if ($('heure').textContent !== heure) $('heure').textContent = heure;
    // sans geste, le regard revient doucement vers la scène pendant la balade
    if (joue && !doigts.size && performance.now() - dernierGeste > 2500) { const k = Math.exp(-dt * 1.1); lacet *= k; tangage *= k; zoom = 1 + (zoom - 1) * k; }

    const v = cadrer(t), o = v.oeil, c = v.cible, d = c.clone().sub(o); let r = d.length(), a = atan2(d.z, d.x), h = Math.asin(d.y / r);
    if (v.tour) { a += lacet; h = borne(h - tangage, -1.45, -.03); r /= zoom; o.set(c.x - cos(h) * cos(a) * r, c.y - sin(h) * r, c.z - cos(h) * sin(a) * r); o.y = max(o.y, LAC + .7, sol(o.x, o.z) + (r > 60 ? 14 : 1)); } else { a -= lacet; h = borne(h + tangage, -1.2, 1); }
    if (v.marche) o.y += .022 * sin(distance(VISITEUR, t) * 8.2);
    cam.position.copy(o); if (v.tour) cam.lookAt(c); else cam.lookAt(o.x + cos(h) * cos(a), o.y + sin(h), o.z + cos(h) * sin(a));
    cam.fov = v.tour ? v.fov : borne(v.fov / zoom, 22, 88); cam.near = o.y > 30 ? 2 : .15; { const l = innerWidth, q = innerHeight; if (l > 900) cam.setViewOffset(l, q, -l * .12, q * .04, l, q); else if (l < q) cam.setViewOffset(l, q, 0, q * .07, l, q); else cam.setViewOffset(l, q, -l * .12, 0, l, q); }      // le sujet reste à côté de la carte de texte
    cam.updateProjectionMatrix(); monde.uGene.value = o.y < 16 ? 4.6 : 0;

    const aPremiere = (t > 19.5 && t < ABORD) || (t >= LARGE && t < TOUR);
    bateaux.forEach((b, i) => { const k = i, e = bateau(k, t); b.objet.position.set(e.x, e.y, e.z); b.objet.rotation.set(.006 * sin(ambiance * 1.1 + k), -e.cap, .007 * sin(ambiance * .9 + k * 2)); b.uFeu.value = menu.feu ? pente(DEPART + 1, DEPART + 6, t) : 0; b.bouffees.visible = t > DEPART; b.table.visible = t > 41; U.uBateau.value[k].set(e.x, e.z, e.h, e.v); });
    for (let k = 0; k < N; k++) placer(k, t, ambiance, k === VISITEUR && aPremiere); placerHote(t, ambiance); convives.envoyer();
    { const m = (t >= TOUR && t < OISEAUX) || t >= COIN ? milieu(t) : null; nature.regler({ s: t >= OISEAUX && t < POISSONS ? t - OISEAUX : null, banc: t >= POISSONS && t < COIN ? banc(t) : null, ciel: m && [m.x, m.z], a: ambiance }); }
    // les fondus : autour d'un changement de plan, ou après un saut d'une étape à l'autre
    saut = max(0, saut - dt * 2.2); $('fondu').style.opacity = String(max(saut, joue && q < suite.length - 1 && suite[q + 1][1] !== suite[q][2] ? 1 - pente(.05, .4, (suite[q][2] - t) / suite[q][3]) : 0, joue && q && suite[q - 1][2] !== suite[q][1] ? 1 - pente(.05, .4, (t - suite[q][1]) / suite[q][3]) : 0).toFixed(3));
    etapes.forEach((b, k) => { let fait = 0, total = 0; for (const [e, de, a, v] of suite) if (e === k) { total += (a - de) / v; fait += (borne(t, de, a) - de) / v; } b.firstChild.style.setProperty('--fait', (fait / total).toFixed(3)); });
    monde.trierArbres(); monde.reflet(!calme); rendu.render(scene, cam);
  }
  function dimensionner() { const l = innerWidth, h = innerHeight; rendu.setSize(l, h, false); cam.aspect = l / h; monde.dimensionner(); }
  addEventListener('resize', dimensionner); dimensionner();

  let garde = 0; try { garde = sessionStorage.getItem('balade-bateau') === '1' ? 1 : 0; } catch { /* navigation privée */ } if (/[?&]bateau=vert/.test(location.search)) garde = 1;
  const lu = (cle, liste) => { let v = new URLSearchParams(location.search).get(cle); try { v = v || sessionStorage.getItem('balade-' + cle); } catch { /* navigation privée */ } return liste.find(o => o.id === v); };
  choisir(garde); const fLue = lu('formule', FORMULES) || formule, mLu = lu('menu', MENUS); choisirFormule(fLue, mLu); saut = 0; afficher(0); etat();
  if (new URLSearchParams(location.search).has('test')) window.balade = { a(s, l = 0, h = 0) { t = s; joue = false; fini = s >= FIN; reglages = false; lacet = l; tangage = h; zoom = 1; saut = 0; ambiance = s; U.uT.value = s; image3d(0); etat(); }, reglages() { reglages = true; etat(); }, choisir, musique, duree: () => suite.reduce((n, [, a, b, v]) => n + (b - a) / v, 0), rendu, cam, bateau, sol, T };
  else {
    let avant = 0, dernier = 0, lent = 0, suivies = 0, allege = 0;
    // Appareil qui peine : image moins fine et arbres détaillés moins loin, trois fois au plus
    const surveiller = ms => { if (allege > 2 || ms > 1500) return; suivies++; lent += ms; if (suivies < 25) return; if (lent / suivies > 38) { allege++; pixels *= .76; rendu.setPixelRatio(pixels); monde.alleger(); dimensionner(); } suivies = lent = 0; };
    const boucle = q => {
      requestAnimationFrame(boucle); if (document.hidden) { avant = 0; return; }
      const repos = !joue && !doigts.size && !saut; if (repos && q - dernier < 40) return;      // en pause, une vingtaine d'images par seconde suffit
      if (repos) suivies = lent = 0; else if (avant) surveiller(q - avant); const dt = avant ? min(.06, (q - avant) / 1000) : 0; avant = dernier = q; image3d(dt);
    };
    requestAnimationFrame(boucle);
  }
  $('attente').classList.add('fini'); setTimeout(() => $('attente').remove(), 900);
}
