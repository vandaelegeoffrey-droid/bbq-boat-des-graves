// ================================================================
// Formes de la balade en 3D : arbres, village, ponton, et le petit
// constructeur de volumes. Repris de la maquette du lac. 1 unité = 1 mètre.
// ================================================================
import { BufferGeometry, BufferAttribute, CanvasTexture, ShapeUtils, Vector2 } from './three-r188.min.js';

export function hasard(graine) {      // tirage reproductible : la maquette est la même à chaque visite
  let s = graine >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Petit constructeur de formes : position, normale, couleur par sommet. */
export function maille() {
  const p = [], n = [], c = [], ix = [];
  const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unite = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const moins = (a, b) => a.map((x, i) => x - b[i]);
  const m = {
    point(pos, nor, col) { p.push(...pos); n.push(...nor); c.push(...col); return p.length / 3 - 1; },
    face(...i) { ix.push(...i); },
    /** Polygone plan, sommets dans l'ordre. */
    plan(pts, col, nor) { const N = nor || unite(croix(moins(pts[1], pts[0]), moins(pts[2], pts[0]))), k = pts.map(q => m.point(q, N, col)); for (let i = 2; i < k.length; i++) ix.push(k[0], k[i - 1], k[i]); },
    /** Boîte posée en (x, y, z) : y = dessous, l selon x, h en hauteur, e selon z. */
    boite(x, y, z, l, h, e, col) {
      const a = x - l / 2, b = x + l / 2, d = y + h, f = z - e / 2, g = z + e / 2;
      m.plan([[a, d, f], [a, d, g], [b, d, g], [b, d, f]], col, [0, 1, 0]); m.plan([[a, y, f], [b, y, f], [b, y, g], [a, y, g]], col, [0, -1, 0]);
      m.plan([[a, y, g], [b, y, g], [b, d, g], [a, d, g]], col, [0, 0, 1]); m.plan([[a, y, f], [a, d, f], [b, d, f], [b, y, f]], col, [0, 0, -1]);
      m.plan([[b, y, f], [b, d, f], [b, d, g], [b, y, g]], col, [1, 0, 0]); m.plan([[a, y, f], [a, y, g], [a, d, g], [a, d, f]], col, [-1, 0, 0]);
    },
    /** Tige de A à B, rayons ra et rb. */
    tige(A, B, ra, rb, col, cotes = 6) {
      const d = unite(moins(B, A)), u = unite(croix(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = croix(d, u), k = p.length / 3;
      for (let i = 0; i <= cotes; i++) { const t = i / cotes * 6.28319, N = u.map((x, j) => x * Math.cos(t) + v[j] * Math.sin(t)); m.point(A.map((x, j) => x + N[j] * ra), N, col); m.point(B.map((x, j) => x + N[j] * rb), N, col); }
      for (let i = 0; i < cotes; i++) { const q = k + 2 * i; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    },
    /** Demi-ellipsoïde posé au sol, éventuellement ouvert vers +x. */
    dome(x, y, z, a, b, e, col, ouvert = 0, nu = 18, nv = 7) {
      const k = p.length / 3, t0 = ouvert / 2, dt = 6.28319 - ouvert;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = t0 + dt * i / nu, f = j / nv * 1.5708, N = unite([Math.cos(t) * Math.cos(f) / a, Math.sin(f) / b, Math.sin(t) * Math.cos(f) / e]); m.point([x + a * Math.cos(t) * Math.cos(f), y + b * Math.sin(f), z + e * Math.sin(t) * Math.cos(f)], N, col); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = k + j * (nu + 1) + i; ix.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); }
    },
    /** Volume lisse passant par des sections elliptiques [y, demi-épaisseur en x, demi-largeur en z, centre x, centre z]. */
    coque(sections, col, cotes = 14) {
      const k = sections.map(([y, rx, rz, x = 0, z = 0]) => Array.from({ length: cotes + 1 }, (_, i) => { const t = 6.28319 * i / cotes, a = Math.cos(t), b = Math.sin(t); return m.point([x + rx * a, y, z + rz * b], unite([a / rx, 0, b / rz]), col); }));
      for (let j = 1; j < k.length; j++) for (let i = 0; i < cotes; i++) m.face(k[j - 1][i], k[j][i], k[j - 1][i + 1], k[j - 1][i + 1], k[j][i], k[j][i + 1]);
    },
    boule(x, y, z, a, b, e, col, nu = 14, nv = 9) {
      const k = p.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = 6.28319 * i / nu, f = 3.14159 * j / nv, X = Math.sin(f) * Math.cos(t), Y = Math.cos(f), Z = Math.sin(f) * Math.sin(t); m.point([x + a * X, y + b * Y, z + e * Z], unite([X / a, Y / b, Z / e]), col); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = k + j * (nu + 1) + i; ix.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
    },
    /** Volume de révolution autour de y : profil [[rayon, hauteur], …], entre les angles a0 et a1. */
    revolution(profil, col, a0 = 0, a1 = 6.28319, nu = 64) {
      const N = profil.map((_, j) => { const a = profil[Math.max(0, j - 1)], b = profil[Math.min(profil.length - 1, j + 1)]; return unite([b[1] - a[1], a[0] - b[0]]); }), n = Math.max(1, Math.round(nu * (a1 - a0) / 6.28319)), k = p.length / 3;
      profil.forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, c = Math.cos(t), s = Math.sin(t); m.point([r * c, y, r * s], [N[j][0] * c, N[j][1], N[j][0] * s], col); } });
      for (let j = 0; j < profil.length - 1; j++) for (let i = 0; i < n; i++) { const q = k + j * (n + 1) + i; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    },
    nombre: () => p.length / 3,
    finir() {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3));
      g.setIndex(ix); return g;
    },
  };
  return m;
}
export const teinte = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// ── Arbres ───────────────────────────────────────────────────────
/** Bouquet de feuilles sur fond transparent, dessiné une fois au chargement. */
export function textureFeuillage() {
  const T = 512, c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'), al = hasard(7);
  for (let i = 0; i < 900; i++) {
    const a = al() * 6.28, r = Math.sqrt(al()) * T * .43, x = T / 2 + Math.cos(a) * r, y = T / 2 + Math.sin(a) * r, l = T * (.014 + al() * .017), v = 120 + al() * 135 | 0;
    g.save(); g.translate(x, y); g.rotate(al() * 6.28); g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .75, l, 0); g.quadraticCurveTo(0, l * .75, -l, 0); g.fill(); g.restore();
  }
  const t = new CanvasTexture(c); t.generateMipmaps = true; return t;
}
/** Arbre de hauteur 1 et de rayon 1 ; le houppier va de 0,28 à 1. type : 0 tronc, 1 feuillage. */
export function arbreFeuillu(nb, taille, branches) {
  const p = [], n = [], uv = [], ty = [], ix = [], al = hasard(nb * 31 + 5);
  const cotes = branches ? 7 : 4, tige = (A, B, ra, rb) => {
    const k = p.length / 3;
    for (let i = 0; i <= cotes; i++) { const t = i / cotes * 6.28319, x = Math.cos(t), z = Math.sin(t); p.push(A[0] + x * ra, A[1], A[2] + z * ra, B[0] + x * rb, B[1], B[2] + z * rb); n.push(x, 0, z, x, 0, z); uv.push(i / cotes * 3, A[1], i / cotes * 3, B[1]); ty.push(0, 0); }
    for (let i = 0; i < cotes; i++) { const q = k + 2 * i; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
  };
  tige([0, 0, 0], [.02, .45, .01], .055, .036); tige([.02, .45, .01], [0, .86, 0], .036, .01);
  for (let i = 0; i < branches; i++) { const a = i * 2.4 + al(), y = .26 + .4 * i / branches; tige([.01, y, 0], [Math.cos(a) * .4, y + .16 + al() * .08, Math.sin(a) * .4], .022, .006); }
  for (let i = 0; i < nb; i++) {
    // points répartis dans un ovoïde, plus denses vers l'extérieur
    const f = Math.acos(1 - 2 * (i + .5) / nb), a = i * 2.39996 + al() * .5, e = .62 + .38 * Math.sqrt(al());
    const nx = Math.sin(f) * Math.cos(a), ny = Math.cos(f), nz = Math.sin(f) * Math.sin(a), large = ny > 0 ? 1 - ny * .25 : 1;
    const x = nx * e * .86 * large, y = .6 + ny * e * .345, z = nz * e * .86 * large, s = taille * (.75 + al() * .5);
    // deux vecteurs quelconques, plutôt face à l'extérieur
    let u = [al() - .5, al() - .5, al() - .5], N = [nx + al() * .9 - .45, ny + al() * .9 - .45, nz + al() * .9 - .45];
    const d = (u[0] * N[0] + u[1] * N[1] + u[2] * N[2]) / (N[0] ** 2 + N[1] ** 2 + N[2] ** 2); u = u.map((q, j) => q - N[j] * d); const lu = Math.hypot(...u); u = u.map(q => q / lu);
    const lN = Math.hypot(...N), v = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]].map(q => q / lN), k = p.length / 3;
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, z); n.push(nx, ny * .8 + .2, nz); uv.push(cx, cy); ty.push(1); decal.push(...u.map((q, j) => (q * cx + v[j] * cy) * s)); }
    ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new Map([['position', [p, 3]], ['normal', [n, 3]], ['uv', [uv, 2]], ['genre', [ty, 1]], ['ecart', [Array(p.length - decal.length).fill(0).concat(decal.splice(0)), 3]]]);
  return { attributs: g, index: ix };
}
const decal = [];
/** Arbre lointain : un houppier bosselé, sans tronc. */
export function arbreLointain() {
  const p = [], n = [], uv = [], ty = [], ix = [], U = 8, V = 5;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const f = j / V * 3.14159, a = (i % U) / U * 6.28319 + j * .39, b = 1 + .16 * Math.sin(a * 3 + j * 2.1) * Math.sin(f), x = Math.sin(f) * Math.cos(a), y = Math.cos(f), z = Math.sin(f) * Math.sin(a);
    p.push(x * b * .95, .55 + y * .45, z * b * .95); n.push(x, y, z); uv.push(0, 0); ty.push(2);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = j * (U + 1) + i; ix.push(q, q + 1, q + U + 1, q + 1, q + U + 2, q + U + 1); }
  return { attributs: new Map([['position', [p, 3]], ['normal', [n, 3]], ['uv', [uv, 2]], ['genre', [ty, 1]], ['ecart', [Array(p.length).fill(0), 3]]]), index: ix };
}
/** Touffe d'herbe : quelques brins croisés. */
export function touffe() {
  const p = [], n = [], uv = [], ix = [], al = hasard(3);
  for (let i = 0; i < 9; i++) {
    const a = al() * 6.28, r = al() * .28, x = Math.cos(a) * r, z = Math.sin(a) * r, b = al() * 6.28, h = .55 + al() * .45, l = .022, k = p.length / 3, px = x + Math.cos(b) * .22 * h, pz = z + Math.sin(b) * .22 * h, dx = -Math.sin(b) * l, dz = Math.cos(b) * l;
    p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, (x * .6 + px * .4) + dx * .8, h * .6, (z * .6 + pz * .4) + dz * .8, (x * .6 + px * .4) - dx * .8, h * .6, (z * .6 + pz * .4) - dz * .8, px, h, pz);
    for (let q = 0; q < 5; q++) { n.push(0, 1, 0); } uv.push(0, 0, 0, 0, 0, .6, 0, .6, 0, 1);
    ix.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4);
  }
  return { attributs: new Map([['position', [p, 3]], ['normal', [n, 3]], ['uv', [uv, 2]]]), index: ix };
}

// ── Village ──────────────────────────────────────────────────────
/** Tous les bâtiments en une seule forme. La couleur des toits vient de la photo aérienne (rouge = 0 : murs, 1 : toit). */
export function village(liste) {
  const m = maille(), al = hasard(11);
  for (const b of liste) {
    const v = al(), mur = [0, .5 + v * .5, 0], toit = [1, v, 0];
    if (b[0]) {
      const [, cx, cz, L, W, angle, base, ht] = b, a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), y0 = base - 1, h = base + ht, f = h + Math.min(2.6, W * .17), P = (x, y, z) => [cx + x * c - z * s, y, cz + x * s + z * c];
      const l = L / 2, w = W / 2, d = .35;
      for (const e of [-1, 1]) {
        m.plan([P(-l, y0, e * w), P(l, y0, e * w), P(l, h, e * w), P(-l, h, e * w)], mur, [-s * e, 0, c * e]);
        m.plan([P(e * l, y0, -w), P(e * l, y0, w), P(e * l, h, w), P(e * l, f, 0), P(e * l, h, -w)], mur, [c * e, 0, s * e]);
        const pn = Math.hypot(f - h, w), ny = w / pn, nr = (f - h) / pn * e; m.plan([P(-l - d, h - .12, e * (w + d)), P(l + d, h - .12, e * (w + d)), P(l + d, f, 0), P(-l - d, f, 0)], toit, [-s * nr, ny, c * nr]);
      }
    } else {
      const base = b[1] - 1, h = b[1] + b[2], pts = []; for (let i = 3; i < b.length; i += 2) pts.push([b[i], b[i + 1]]);
      const n = pts.length, sens = Math.sign(pts.reduce((q, [x, z], i) => { const [x2, z2] = pts[(i + 1) % n]; return q + x * z2 - x2 * z; }, 0)) || 1;
      pts.forEach(([x, z], i) => { const [x2, z2] = pts[(i + 1) % n], l = Math.hypot(x2 - x, z2 - z) || 1; m.plan([[x, base, z], [x2, base, z2], [x2, h, z2], [x, h, z]], mur, [(z2 - z) / l * sens, 0, -(x2 - x) / l * sens]); });
      const k = pts.map(([x, z]) => m.point([x, h, z], [0, 1, 0], toit)); ShapeUtils.triangulateShape(pts.map(q => new Vector2(...q)), []).forEach(t => m.face(...t.map(i => k[i])));
    }
  }
  return m.finir();
}

// ── Objets ───────────────────────────────────────────────────────
const NOIR = teinte('#23262a'), ALU = teinte('#a9afb1'), CREME = teinte('#e6dcc3'), BOIS = teinte('#c79a63'), BOIS2 = teinte('#9c7446');
export const OBJETS = {
  /** Ponton flottant : flotteurs carrés, bords en aluminium, dessus crème. Origine à la surface de l'eau. */
  pontonFlottant(L = 5) {
    const m = maille(), l = 2.4, n = Math.max(2, Math.round(L / 1.1));
    for (let i = 0; i < n; i++) for (const z of [-.72, .72]) m.boite(-L / 2 + (i + .5) * L / n, -.3, z, L / n * .8, .52, .85, NOIR);
    m.boite(0, .22, 0, L, .14, l, ALU); m.boite(0, .36, 0, L - .12, .03, l - .12, CREME);
    return m.finir();
  },
  /** Table de pique-nique en bois, pieds croisés. */
  table() {
    const m = maille(); for (let i = 0; i < 5; i++) m.boite(0, .72, -.3 + i * .15, 1.9, .045, .135, i % 2 ? BOIS : BOIS.map(v => v * .92));
    for (const e of [-1, 1]) for (const d of [-.07, .07]) m.boite(0, .43, e * .7 + d, 1.9, .045, .13, BOIS);
    for (const x of [-.68, .68]) { m.boite(x, .38, 0, .06, .07, 1.62, BOIS2); m.boite(x, .66, 0, .06, .07, .7, BOIS2); for (const e of [-1, 1]) m.tige([x, 0, e * .74], [x, .72, e * .24], .05, .05, BOIS2, 4); } return m.finir();
  },
};
