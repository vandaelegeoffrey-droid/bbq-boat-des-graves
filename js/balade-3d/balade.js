// ================================================================
// Balade en 3D (balade-3d.html) : du ciel jusqu'au coin sauvage du lac,
// en passant par l'accueil, la passerelle et le ponton.
//
// Tout le scénario dépend d'un seul nombre, `t` (secondes) : positions des
// bateaux, des convives et de la caméra se calculent à partir de lui. On peut
// donc mettre en pause, revenir en arrière ou sauter à une étape.
// ================================================================
import { WebGLRenderer, PerspectiveCamera, Vector3 } from './three-r188.min.js';
import { creerMonde, GLSL } from './monde.js';
import { ACCUEIL, enAccueil } from './lieu.js';
import { hasard } from './formes.js';
import { creerBateau, place, R_SIEGE, PLANCHER } from './bateau.js';
import { creerConvives, OBJET } from './convives.js';

const $ = id => document.getElementById(id);
const { sin, cos, PI, hypot, min, max, atan2, floor } = Math;
const borne = (v, a, b) => min(b, max(a, v)), pente = (a, b, v) => { const t = borne((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mele = (a, b, k) => a + (b - a) * k;
const tourne = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;      // d'un angle à l'autre par le plus court
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, tactile = matchMedia('(pointer: coarse)').matches;

// ── Scénario ─────────────────────────────────────────────────────
const MARCHE = 11.5, VITESSE = 1.55, DEPART = 41, LARGE = 54, COIN = 82, FIN = 98;
const ETAPES = [
  { t: 0, pose: 0, court: 'Le lac', titre: 'Un lac privé, vu du ciel', texte: 'À 30 km au sud de Bordeaux, un lac entouré d\'arbres, au calme. Votre sortie commence ici.' },
  { t: 7.5, pose: 11, court: 'L\'accueil', titre: 'On se retrouve à l\'accueil', texte: 'Vous arrivez avec vos grillades, ou vous avez commandé nos plateaux. L\'équipe vous explique tout.' },
  { t: 14.5, pose: 19, court: 'La rampe', titre: 'On descend par la rampe', texte: 'Glacière, brochettes et panier sous le bras : quelques pas sur la passerelle et vous êtes au bord de l\'eau.' },
  { t: 25, pose: 28.5, court: 'Le ponton', titre: 'Vos bateaux vous attendent', texte: 'Le Martin-Pêcheur, orange, et Le Pic Vert, vert d\'eau. Jusqu\'à 10 personnes sur chacun.' },
  { t: 32, pose: 38.5, court: 'À bord', titre: 'Tout le monde embarque', texte: 'Chacun sa place autour de la table. Gilets, gaz et ustensiles sont fournis, et il n\'y a pas besoin de permis.' },
  { t: LARGE, pose: 60, court: 'Les grillades', titre: 'Les grillades, au milieu du lac', texte: 'Le barbecue est au centre de la table : on cuisine, on trinque, on discute, tout en avançant.' },
  { t: 69, pose: 74, court: 'La balade', titre: 'Un petit tour sur l\'eau', texte: 'Moteur électrique, presque aucun bruit. Vous allez où vous voulez dans la zone de navigation, à votre rythme.' },
  { t: COIN, pose: FIN, court: 'Le coin sauvage', titre: 'Le coin sauvage du lac', texte: 'Tout au bout, plus rien que les arbres, l\'eau et la lumière du soir.' },
];
const COUPES = [32, LARGE, 69, COIN];      // changements de plan cachés par un fondu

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
  /** Où est le bateau i à l'instant t : position, cap de marche, vitesse. */
  function bateau(i, t) {
    const B = i ? 1 : 0; let c, d, v, h;
    if (t < LARGE) { const a = max(0, t - DEPART - B * 1.1), k = 2.4; c = sorties[i]; d = a < 5 ? k * a * a / 10 : k * (a - 2.5); v = min(k, k * a / 5); h = a ? c.cap(d) : AVANT; h = tourne(AVANT, h, pente(0, 5, a)); }
    else if (t < COIN) { c = larges[i]; v = 1.75; d = (t - LARGE) * v + B * 1.5; h = c.cap(d); }
    else { const a = t - COIN, D = 12; c = coins[i]; d = (c.total - 1.5) * (1 - (1 - min(1, a / D)) ** 1.9); v = a < D ? 1.9 * (c.total - 1.5) / D * (1 - a / D) ** .9 : 0; h = c.cap(d) + (i ? -.05 : .04) * max(0, a - D) * .5; }
    const [x, z] = c.a(d); return { x, z, h, v, cap: h - bateaux[i].sens * -PI / 2, y: LAC + .012 * sin(t * 1.3 + i * 2) };
  }
  const surBateau = (e, lx, ly, lz) => new Vector3(e.x + cos(e.cap) * lx - sin(e.cap) * lz, e.y + ly, e.z + sin(e.cap) * lx + cos(e.cap) * lz);

  // ── Les convives : 20 personnes, en petits groupes face au lac ─
  const HAUTS = ['#f3efe6', '#e8743b', '#2f5d73', '#f5b841', '#c9563c', '#7fa58f', '#e9c9b5', '#3f4f6b', '#b4501e', '#f1d9a8', '#8fb3c4', '#d98d7a'], BAS = ['#3d4a5c', '#c9b48f', '#5f6b52', '#e6ddcb', '#6b4632', '#8c9bab'], CHEVEUX = ['#3a2a20', '#6b4329', '#c79a56', '#1f1c1b', '#a2502a', '#8a8178', '#4d3526'], PEAUX = ['#f0c6a4', '#e3ad86', '#c98d63', '#f4d2b8', '#8d5a3b', '#dba27a'];
  const COIFFURES = [1, 2, 4, 3, 1, 5, 2, 1, 4, 2, 1, 3, 5, 1, 2, 4, 1, 2, 3, 1], PORTE = { 0: 'glaciere', 1: 'plateau', 3: 'panier', 4: 'bouteille', 6: 'plateau', 7: 'glaciere', 10: 'panier', 13: 'bouteille', 15: 'plateau', 18: 'glaciere' };
  const al = hasard(77), N = 20, VISITEUR = 8, REMPLIR = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9];      // les places du fond d'abord
  const gens = Array.from({ length: N }, (_, i) => ({ haut: HAUTS[(i * 5 + 1) % 12], bas: BAS[(i * 7) % 6], cheveux: CHEVEUX[(i * 3) % 7], peau: PEAUX[(i * 5 + 2) % 6], coiffure: COIFFURES[i], taille: .93 + al() * .12, porte: OBJET[PORTE[i]] || 0, phase: al() * 6.28 }));
  const convives = creerConvives({ monde, GLSL, gens });
  let choix = 0;      // bateau du visiteur : 0 orange, 1 vert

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
      const d = distance(i, t), part = pente(-.35, .45, t - trajets[i].depart), { p, cap } = aPied(i, d, cote), face = AVANT + attente[i].vers, porte = g.porte;
      const seul = !porte || porte === OBJET.bouteille, m = part, plateau = porte === OBJET.plateau || porte === OBJET.panier, bal = sin(d * 4.1 + g.phase) * .45 * m;
      return convives.regler(i, { x: p.x, y: p.y, z: p.z, cap: tourne(face, cap, part), phase: d * 4.1 + g.phase, marche: m, taille, objet: porte, tete: sin(ph * .5) * .15 + borne(attente[i].vers * 1.6, -.7, .7) * (1 - part) * pente(-.1, .6, sin(ph * .43)), penche: .03 * m,
        bras: plateau ? [.35, 1.05, .35, 1.05] : porte === OBJET.glaciere ? [-bal, .2, 0, .02] : [-bal, .25, seul ? bal : 0, .25] });
    }
    // monter à bord : du ponton au seuil, puis le long de la table jusqu'à sa place
    const e = bateau(b, t), k = (t - quai) / MONTEE, s = bateaux[b].sens, A = ANGLE(i); let r, a = 0, h = PLANCHER, assis = 0, lacet;
    if (k < 1) {
      const depart = aPied(i, trajets[i].total, cote).p, dx = depart.x - e.x, dz = depart.z - e.z, lx = cos(e.cap) * dx + sin(e.cap) * dz, lz = -sin(e.cap) * dx + cos(e.cap) * dz;
      const q = pente(0, .38, k), f = pente(.34, .8, k); assis = pente(.74, 1, k); r = mele(mele(lx, 1.2, q), R_SIEGE, pente(.7, 1, k)); a = A * f; h = mele(PONTON - LAC, mele(.46, PLANCHER, pente(.24, .36, k)), pente(.05, .16, k)); h = mele(h, .13, assis);
      const zz = lz * (1 - q), x = r * cos(a) - zz * sin(a), z = r * sin(a) + zz * cos(a), P = surBateau(e, x, h, z); lacet = f > 0 && k < .8 ? a + s * PI / 2 * Math.sign(A * s) : a + PI; if (k < .34) lacet = PI; lacet = tourne(lacet, A + PI, pente(.7, .92, k));
      return convives.regler(i, { x: P.x, y: P.y, z: P.z, cap: e.cap + lacet, phase: k * 15, marche: (1 - assis) * .8, assis, taille, objet: k < .75 ? g.porte : 0, bras: g.porte ? [.35, .9, .35, .9] : [.1, .3, .1, .3] });
    }
    // à table : la plupart mangent et bavardent, un cuisinier retourne les grillades, quelques-uns lèvent leur verre
    const P = surBateau(e, R_SIEGE * cos(A), .13, R_SIEGE * sin(A)), place10 = saPlace(i), chef = place10 === 6, boit = i % 5 === 1 || i % 7 === 3 || place10 === 1, sante = pente(.55, .95, sin(ambiance * .55 + (boit ? i * .2 : 0))), barreur = place10 === 2 && t > DEPART - 2 && t < COIN + 12;
    let bras = [.62 + .07 * sin(ph * .9), .95 + .1 * sin(ph * .7), .62 + .07 * sin(ph * 1.1), .95 + .1 * sin(ph * .8)], objet = 0, penche = .07 + .03 * sin(ph * .4);
    if (chef) { objet = OBJET.pince; bras = [.6, .9, 1.02 + .09 * sin(ambiance * 2.2), .52 + .12 * sin(ambiance * 2.2 + 1)]; penche = .2; } else if (boit) { objet = OBJET.verre; bras = [.6, .95, mele(.55, 1.25, sante), mele(1.05, .75, sante)]; }
    if (barreur) { bras[0] = -.35; bras[1] = .35; }
    convives.regler(i, { x: P.x, y: P.y, z: P.z, cap: e.cap + A + PI, assis: 1, taille, objet, bras, penche, tete: .6 * sin(ph * .31) * pente(.1, .6, Math.abs(sin(ph * .23))) });
  }

  // ── Les plans de caméra ──────────────────────────────────────
  // Chacun renvoie l'œil et le point regardé ; tour = on tourne autour du sujet, sinon on tourne la tête.
  const haut = () => cam.aspect < .8, V3 = (x, y, z) => new Vector3(x, y, z), yeux = (t) => { const { p } = aPied(VISITEUR, distance(VISITEUR, t), .1); p.y += 1.68; return p; };
  const milieu = t => { const a = bateau(0, t), b = bateau(1, t); return V3((a.x + b.x) / 2, LAC + .9, (a.z + b.z) / 2); };
  const autour = (c, r, angle, y) => V3(c.x + cos(angle) * r, LAC + y, c.z + sin(angle) * r);
  const PLANS = [
    { de: 0, a: 7.5, cam: t => { const k = pente(0, 7.5, t), c = en(11, 14, LAC); const de = haut() ? V3(-720, 470, -330) : V3(-800, 330, -330), vers = haut() ? V3(-130, 0, -60) : V3(-240, 0, -60); return { oeil: de.lerp(V3(c.x - 38, 58, c.z + 66), k), cible: vers.lerp(c, pente(0, 5.5, t)), fov: haut() ? 54 : 44, tour: 1 }; } },
    { de: 7.5, a: 14.5, lien: 3, cam: t => { const k = pente(8, 14.5, t); return { oeil: en(mele(6.2, 7.6, k), mele(-14.5, -11.5, k), sol(...enPlat(7, -12)) + mele(5, 3.9, k)), cible: en(10.3, mele(-1.5, 2, k), sol(...enPlat(11, -3)) + 1), fov: haut() ? 62 : 50 }; } },
    { de: 14.5, a: 25, lien: 1.8, cam: t => { const o = yeux(t), s = distance(VISITEUR, t), d = aPied(VISITEUR, max(4.5, s) + 5.5).p, b = en(12.7, 22, LAC + .6), k = pente(17, 21, t); return { oeil: o, cible: V3(mele(d.x, b.x, k), mele(d.y + 1.15, b.y, k), mele(d.z, b.z, k)), fov: haut() ? 68 : 60, marche: 1 }; } },
    { de: 25, a: 32, lien: 1.6, cam: t => { const o = en(mele(12.6, 14.7, pente(25, 27.5, t)), mele(14.6, 15.3, pente(25, 28, t)), PONTON + 1.95), k = haut() ? pente(26.5, 30.5, t) : .5, q = en(mele(15.8, 9.8, k), 21, LAC + .75); return { oeil: o, cible: q, fov: haut() ? 72 : 74 }; } },
    { de: 32, a: LARGE, cam: t => { const f = haut() ? 1.75 : 1, s = pente(DEPART - 2, LARGE, t), m = milieu(t); return { oeil: autour(m, mele(12.5, 15, s) * f, AVANT - .3 + .35 * pente(32, 40, t) + 2.2 * s, mele(4.6, 4.2, s) * f), cible: V3(m.x, LAC + 1, m.z), fov: 50, tour: 1 }; } },
    { de: LARGE, a: 69, cam: t => { const e = bateau(choix, t), s = bateaux[choix].sens, k = pente(LARGE, 69, t), A = place(REMPLIR[floor(VISITEUR / 2)], s) + s * mele(.16, -.12, k), o = surBateau(e, 1.72 * cos(A), mele(1.62, 1.72, k), 1.72 * sin(A)), v = surBateau(e, -.75 * cos(A), mele(.92, 1.0, k), -.75 * sin(A)); return { oeil: o, cible: v, fov: haut() ? 80 : 68 }; } },
    { de: 69, a: COIN, cam: t => { const m = milieu(t), k = (t - 69) / (COIN - 69), e = bateau(0, t), f = haut() ? 1.7 : 1.05; return { oeil: autour(m, mele(15, 12, k) * f, e.h + 2.5 - k * 1.5, mele(3.1, 2.3, k) * f), cible: m, fov: 46, tour: 1 }; } },
    { de: COIN, a: 1e9, cam: t => { const m = milieu(t), k = pente(COIN, FIN, t), f = haut() ? 2 : 1; return { oeil: autour(m, mele(20, 17, k) * f, mele(-.42, -2.55, k), mele(4.6, 2.3, k) * mele(1, f, .6)), cible: V3(m.x, m.y + mele(0, .55, k), m.z), fov: 46, tour: 1 }; } },
  ];
  function cadrer(t) {
    const i = max(0, PLANS.findIndex(p => t < p.a)), p = PLANS[i], v = p.cam(t); if (!p.lien || t > p.de + p.lien) return v;
    const a = PLANS[i - 1].cam(t), k = pente(p.de, p.de + p.lien, t); return { ...v, oeil: a.oeil.lerp(v.oeil, k), cible: a.cible.lerp(v.cible, k), fov: mele(a.fov, v.fov, k), tour: k < .5 ? a.tour : v.tour };
  }

  // ── Interface ────────────────────────────────────────────────
  let t = 0, joue = false, fini = false, etape = -1, lacet = 0, tangage = 0, zoom = 1, dernierGeste = -1e9, ambiance = 0, saut = 0;
  const etapes = ETAPES.map((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = e.court; b.setAttribute('aria-label', `Étape ${i + 1} : ${e.court}`); b.onclick = () => aller(i); $('etapes').append(b); return b; });
  function afficher(i) {
    etape = i; $('titre').textContent = ETAPES[i].titre; $('texte').textContent = ETAPES[i].texte; etapes.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'step' : 'false'));
    const r = $('etapes'), b = etapes[i]; r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: calme ? 'auto' : 'smooth' });
  }
  const etat = () => { document.body.dataset.etat = fini ? 'fin' : t === 0 && !joue ? 'debut' : 'balade'; $('b-jouer').setAttribute('aria-label', joue ? 'Mettre en pause' : 'Reprendre'); $('b-jouer').textContent = joue ? '❚❚' : '▶'; $('b-suivant').disabled = etape === ETAPES.length - 1; $('b-avant').disabled = etape === 0; };
  const recentrer = () => { lacet = tangage = 0; zoom = 1; };
  function aller(i, lancer = !calme) { i = borne(i, 0, ETAPES.length - 1); t = calme || !lancer ? ETAPES[i].pose : ETAPES[i].t; joue = lancer && !calme; fini = calme && i === ETAPES.length - 1; saut = 1; recentrer(); afficher(i); etat(); }
  function choisir(b) { choix = b; for (const [k, id] of ['b-orange', 'b-vert'].entries()) $(id).setAttribute('aria-pressed', String(k === b)); saut = .6; try { sessionStorage.setItem('balade-bateau', b); } catch { /* navigation privée */ } }
  $('b-orange').onclick = () => choisir(0); $('b-vert').onclick = () => choisir(1);
  $('b-debut').onclick = () => { if (calme) aller(1); else { joue = true; recentrer(); etat(); } $('b-jouer').focus({ preventScroll: true }); if (window.bfTrack) window.bfTrack('debut_balade_3d'); };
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
  const JOUR = V3(-.5, .68, .53).normalize(), SOIR = V3(-.80, .30, -.42).normalize();
  function image3d(dt) {
    if (!calme) { ambiance += dt; U.uT.value += dt; } if (joue) { t += dt; if (t >= FIN) { fini = true; joue = false; etat(); } }
    let i = 0; while (i < ETAPES.length - 1 && t >= ETAPES[i + 1].t) i++; if (i !== etape) { afficher(i); etat(); if (COUPES.includes(ETAPES[i].t)) recentrer(); }
    const soir = pente(62, 92, t) * .45 + pente(COIN - 1, FIN - 4, t) * .55; U.uSoir.value = soir; U.uSoleil.value.lerpVectors(JOUR, SOIR, soir).normalize();
    // sans geste, le regard revient doucement vers la scène pendant la balade
    if (joue && !doigts.size && performance.now() - dernierGeste > 2500) { const k = Math.exp(-dt * 1.1); lacet *= k; tangage *= k; zoom = 1 + (zoom - 1) * k; }

    const v = cadrer(t), o = v.oeil, c = v.cible, d = c.clone().sub(o); let r = d.length(), a = atan2(d.z, d.x), h = Math.asin(d.y / r);
    if (v.tour) { a += lacet; h = borne(h - tangage, -1.45, -.03); r /= zoom; o.set(c.x - cos(h) * cos(a) * r, c.y - sin(h) * r, c.z - cos(h) * sin(a) * r); o.y = max(o.y, LAC + .7, sol(o.x, o.z) + (r > 60 ? 14 : 1)); } else { a -= lacet; h = borne(h + tangage, -1.2, 1); }
    if (v.marche) o.y += .022 * sin(distance(VISITEUR, t) * 8.2);
    cam.position.copy(o); if (v.tour) cam.lookAt(c); else cam.lookAt(o.x + cos(h) * cos(a), o.y + sin(h), o.z + cos(h) * sin(a));
    cam.fov = v.tour ? v.fov : borne(v.fov / zoom, 22, 88); cam.near = o.y > 30 ? 2 : .15; { const l = innerWidth, q = innerHeight; if (l > 900) cam.setViewOffset(l, q, -l * .12, q * .04, l, q); else if (l < q) cam.setViewOffset(l, q, 0, q * .07, l, q); else cam.setViewOffset(l, q, -l * .12, 0, l, q); }      // le sujet reste à côté de la carte de texte
    cam.updateProjectionMatrix(); monde.uGene.value = o.y < 16 ? 4.6 : 0;

    const aPremiere = (t > 13.5 && t < 32) || (t >= LARGE && t < 69);
    bateaux.forEach((b, k) => { const e = bateau(k, t); b.objet.position.set(e.x, e.y, e.z); b.objet.rotation.set(.006 * sin(ambiance * 1.1 + k), -e.cap, .007 * sin(ambiance * .9 + k * 2)); b.uFeu.value = pente(DEPART + 1, DEPART + 6, t); b.bouffees.visible = t > DEPART; b.table.visible = t > 37; U.uBateau.value[k].set(e.x, e.z, e.h, e.v); });
    for (let k = 0; k < N; k++) placer(k, t, ambiance, k === VISITEUR && aPremiere); convives.envoyer();
    // les fondus : autour d'un changement de plan, ou après un saut d'une étape à l'autre
    saut = max(0, saut - dt * 2.2); $('fondu').style.opacity = String(max(saut, ...COUPES.map(q => joue ? 1 - pente(.05, .5, Math.abs(t - q)) : 0)).toFixed(3));
    etapes.forEach((b, k) => { const f = ETAPES[k + 1] ? ETAPES[k + 1].t : FIN; b.firstChild.style.setProperty('--fait', borne((t - ETAPES[k].t) / (f - ETAPES[k].t), 0, 1).toFixed(3)); });
    monde.trierArbres(); monde.reflet(!calme); rendu.render(scene, cam);
  }
  function dimensionner() { const l = innerWidth, h = innerHeight; rendu.setSize(l, h, false); cam.aspect = l / h; monde.dimensionner(); }
  addEventListener('resize', dimensionner); dimensionner();

  let garde = 0; try { garde = sessionStorage.getItem('balade-bateau') === '1' ? 1 : 0; } catch { /* navigation privée */ } if (/[?&]bateau=vert/.test(location.search)) garde = 1;
  choisir(garde); saut = 0; afficher(0); etat();
  if (new URLSearchParams(location.search).has('test')) window.balade = { a(s, l = 0, h = 0) { t = s; joue = false; fini = s >= FIN; lacet = l; tangage = h; zoom = 1; saut = 0; ambiance = s; U.uT.value = s; image3d(0); etat(); }, choisir, rendu, cam, bateau, sol, T };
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
