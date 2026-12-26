// ================================================================
// La nature du lac dans la balade en 3D : oiseaux, poissons, tronc mort et
// nénuphars. Une forme par espèce, une ligne de réglages par animal ; rien
// n'est dessiné hors des moments où on les observe.
// Les animaux regardent vers +x ; 1 unité = 1 mètre.
// ================================================================
import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, DynamicDrawUsage } from './three-r188.min.js';
import { maille, teinte, hasard } from './formes.js';

const { sin, cos, PI, max, min, hypot, atan2 } = Math;
const pente = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mele = (a, b, k) => a + (b - a) * k;
const CORPS = 0, AILE_G = 1, AILE_D = 2, TETE = 3, PATTES = 4, REPLIE = 5;      // REPLIE : ailes le long du corps, cachées en vol

/** Construit une forme par parties ; chaque sommet retient la sienne. */
function animal(dessin) {
  const m = maille(), parts = [], partie = (p, f) => { f(); while (parts.length < m.nombre()) parts.push(p); };
  /** Volume allongé selon x : sections [x, y, demi-hauteur, demi-largeur], couleur selon (dessus : 1 à -1, avancée : 0 à 1). */
  const fuseau = (S, couleur, z0 = 0, cotes = 12) => {
    const k = S.map(([x, y, h, l], j) => Array.from({ length: cotes + 1 }, (_, i) => { const a = 2 * PI * i / cotes, s = sin(a), c = cos(a), p = S[max(0, j - 1)], q = S[min(S.length - 1, j + 1)], dx = q[0] - p[0] || .001, n = [-((q[2] - p[2]) + s * (q[1] - p[1])) / dx, s, c], L = hypot(...n) || 1; return m.point([x, y + h * s, z0 + l * c], n.map(v => v / L), couleur(s, j / (S.length - 1))); }));
    for (let j = 1; j < k.length; j++) for (let i = 0; i < cotes; i++) m.face(k[j - 1][i], k[j][i], k[j - 1][i + 1], k[j - 1][i + 1], k[j][i], k[j][i + 1]);
  };
  /** Aile ouverte : bord d'attaque puis bord de fuite, de l'épaule vers le bout. */
  const ailes = (y, z, av, ar, col, bout) => { for (const [p, s] of [[AILE_G, -1], [AILE_D, 1]]) partie(p, () => { const k = av.map((a, i) => [a, ar[i]].map(([x, e]) => m.point([x, y, s * (z + e)], [0, 1, 0], i > av.length - 2 ? bout : col))); for (let i = 1; i < k.length; i++) m.face(k[i - 1][0], k[i][0], k[i - 1][1], k[i - 1][1], k[i][0], k[i][1]); }); };
  dessin({ m, partie, fuseau, ailes }); return { g: m.finir(), parts };
}
const oeil = (m, x, y, z, r, iris) => { for (const s of [-1, 1]) { if (iris) m.boule(x, y, s * z, r * 1.5, r * 1.5, r * .7, teinte(iris), 8, 6); m.boule(x + r * .15, y, s * (z + r * .35), r, r, r * .7, teinte('#1c1715'), 8, 6); m.boule(x + r * .6, y + r * .45, s * (z + r * .95), r * .3, r * .3, r * .3, [1, 1, 1], 5, 4); } };

const martinPecheur = () => animal(({ m, partie, fuseau, ailes }) => {
  const bleu = teinte('#1487b8'), clair = teinte('#35c3e6'), roux = teinte('#ea7a2c'), blanc = teinte('#fdf6ea'), noir = teinte('#25262b');
  partie(CORPS, () => { fuseau([[-.066, .002, .008, .01], [-.05, 0, .02, .02], [-.02, -.002, .031, .03], [.012, 0, .034, .033], [.036, .002, .028, .028], [.05, .004, .018, .02]], s => s > .55 ? clair : s > -.05 ? bleu : roux, 0, 16); fuseau([[-.1, .004, .003, .013], [-.055, .003, .006, .012]], () => bleu); });
  partie(REPLIE, () => { for (const s of [-1, 1]) fuseau([[-.075, .002, .004, .003], [-.04, .004, .017, .006], [.01, .008, .022, .007], [.034, .008, .008, .004]], u => u > .5 ? clair : bleu, s * .029, 8); });
  partie(TETE, () => { fuseau([[.03, .012, .018, .02], [.044, .02, .028, .026], [.062, .022, .029, .027], [.08, .018, .02, .02], [.09, .014, .009, .009]], s => s > .25 ? bleu : s > -.35 ? roux : blanc, 0, 16); for (const s of [-1, 1]) m.boule(.04, .012, s * .024, .012, .008, .005, blanc, 8, 6); fuseau([[.085, .014, .0075, .0065], [.11, .013, .005, .004], [.142, .011, .001, .001]], u => u < -.2 ? teinte('#7a3b26') : noir); oeil(m, .073, .024, .021, .0052); });
  partie(PATTES, () => { for (const s of [-1, 1]) m.tige([.004, -.02, s * .01], [.008, -.046, s * .012], .003, .003, teinte('#d8432b'), 5); });
  ailes(.012, .02, [[.035, 0], [.045, .06], [.005, .13]], [[-.035, 0], [-.04, .055], [-.01, .125]], bleu, clair);
});
const picVert = () => animal(({ m, partie, fuseau, ailes }) => {
  const vert = teinte('#7da23c'), fonce = teinte('#5d8130'), jaune = teinte('#dfd14a'), ventre = teinte('#dfe0bd'), rouge = teinte('#d22f27'), noir = teinte('#25262b');
  partie(CORPS, () => { fuseau([[-.1, .012, .014, .016], [-.075, .006, .03, .03], [-.03, 0, .046, .043], [.03, 0, .05, .046], [.07, .006, .04, .037], [.095, .012, .028, .028]], (s, k) => s > .1 ? (k < .25 ? jaune : vert) : ventre, 0, 16); fuseau([[-.2, -.008, .003, .008], [-.15, .002, .006, .017], [-.09, .012, .008, .016]], () => fonce); });
  partie(REPLIE, () => { for (const s of [-1, 1]) fuseau([[-.125, .012, .004, .003], [-.07, .012, .022, .008], [.02, .014, .032, .009], [.068, .014, .012, .005]], (u, k) => k < .4 ? fonce : vert, s * .04, 8); });
  partie(TETE, () => { fuseau([[.08, .018, .028, .027], [.105, .03, .034, .031], [.13, .032, .031, .028], [.15, .026, .02, .019], [.16, .022, .01, .01]], s => s > .35 ? rouge : s > -.3 ? fonce : ventre, 0, 16); for (const s of [-1, 1]) { m.boule(.138, .03, s * .022, .014, .012, .006, noir, 8, 6); m.boule(.137, .012, s * .02, .017, .005, .005, rouge, 8, 6); } fuseau([[.155, .022, .009, .008], [.18, .02, .005, .005], [.205, .018, .001, .001]], () => teinte('#5b5d62')); oeil(m, .14, .033, .026, .0045, '#f3efe2'); });
  partie(PATTES, () => { for (const s of [-1, 1]) m.tige([0, -.035, s * .02], [.03, -.06, s * .03], .005, .004, teinte('#6e6f66'), 5); });
  ailes(.015, .03, [[.06, 0], [.07, .1], [.0, .22]], [[-.07, 0], [-.07, .1], [-.04, .2]], vert, fonce);
});
const heron = () => animal(({ m, partie, fuseau, ailes }) => {
  const gris = teinte('#9aa8b2'), fonce = teinte('#4b5560'), blanc = teinte('#f1f0ea'), bec = teinte('#e3a13a'), noir = teinte('#2a2d33');
  partie(CORPS, () => fuseau([[-.3, .55, .015, .02], [-.22, .58, .05, .05], [-.08, .63, .1, .085], [.06, .68, .11, .09], [.15, .73, .075, .06], [.19, .77, .045, .04]], (s, k) => s > -.35 ? (k < .3 ? fonce : gris) : blanc, 0, 16));
  partie(REPLIE, () => { for (const s of [-1, 1]) fuseau([[-.34, .54, .012, .006], [-.18, .6, .06, .02], [.02, .67, .085, .022], [.13, .72, .03, .012]], (u, k) => k < .35 ? fonce : gris, s * .078, 10); for (let i = 0; i < 5; i++) m.tige([.17, .72 - i * .012, (i - 2) * .02], [.2, .56 - (i % 2) * .03, (i - 2) * .022], .006, .001, blanc, 4); });
  // long cou en S, puis la tête
  partie(TETE, () => { const C = [[.15, .74], [.22, .8], [.225, .88], [.17, .96], [.16, 1.05], [.2, 1.12]]; for (let i = 1; i < C.length; i++) { m.tige([...C[i - 1], 0], [...C[i], 0], .042 - i * .004, .038 - i * .004, i % 2 ? blanc : teinte('#dfe0dc'), 10); m.boule(...C[i], 0, .038 - i * .004, .038 - i * .004, .038 - i * .004, blanc, 10, 7); }
    fuseau([[.15, 1.13, .02, .018], [.19, 1.145, .034, .028], [.235, 1.14, .027, .022], [.26, 1.132, .015, .013]], s => s > .5 ? noir : blanc, 0, 14); fuseau([[.25, 1.133, .014, .011], [.33, 1.122, .009, .007], [.42, 1.108, .001, .001]], () => bec); m.tige([.17, 1.16, 0], [.02, 1.1, 0], .007, .001, noir, 5); oeil(m, .23, 1.147, .02, .006, '#f0c63c'); });
  partie(PATTES, () => { for (const s of [-1, 1]) { m.tige([-.02, .58, s * .04], [-.035, .3, s * .045], .013, .008, bec, 6); m.tige([-.035, .3, s * .045], [0, .02, s * .05], .009, .007, bec, 6); for (const a of [-.5, 0, .5, PI]) m.tige([0, .015, s * .05], [cos(a) * .07, .008, s * .05 + sin(a) * .07], .006, .003, bec, 4); } });
});
const canard = (tete, collier, poitrine, dos, flanc, bec) => animal(({ m, partie, fuseau }) => {
  const [t, c, p, d, f, b] = [tete, collier, poitrine, dos, flanc, bec].map(teinte);
  partie(CORPS, () => { fuseau([[-.27, .13, .008, .02], [-.2, .09, .05, .06], [-.08, .06, .085, .1], [.06, .055, .09, .1], [.15, .07, .075, .08], [.2, .1, .045, .05]], (s, k) => k > .65 ? p : k < .25 ? (s > .2 ? teinte('#f0ede4') : d) : s > .5 ? d : f, 0, 16); });
  partie(REPLIE, () => { for (const s of [-1, 1]) { fuseau([[-.2, .11, .01, .008], [-.08, .1, .045, .02], [.08, .1, .04, .02], [.12, .1, .012, .008]], () => d, s * .088, 8); m.boule(-.07, .1, s * .108, .04, .018, .006, teinte('#3a62b5'), 8, 6); } });
  partie(TETE, () => { m.tige([.16, .1, 0], [.175, .18, 0], .045, .034, p, 12); m.tige([.173, .17, 0], [.177, .19, 0], .037, .036, c, 12); m.tige([.177, .188, 0], [.185, .24, 0], .035, .036, t, 12); m.boule(.2, .255, 0, .055, .045, .042, t, 16, 11); fuseau([[.235, .25, .02, .02], [.275, .24, .011, .022], [.31, .236, .006, .02], [.32, .236, .002, .012]], () => b); oeil(m, .222, .267, .033, .0065); });
});
const hirondelle = () => animal(({ m, partie, fuseau, ailes }) => {
  const n = teinte('#2b3550'), b = teinte('#f3efe6');
  partie(CORPS, () => { fuseau([[-.07, 0, .008, .01], [-.02, 0, .018, .018], [.03, 0, .02, .02], [.06, .002, .015, .016], [.078, 0, .003, .003]], s => s > -.1 ? n : b); for (const s of [-1, 1]) m.tige([-.06, 0, s * .006], [-.14, 0, s * .03], .006, .001, n, 4); });
  ailes(.005, .012, [[.035, 0], [.045, .07], [-.05, .18]], [[-.02, 0], [-.012, .07], [-.055, .175]], n, n);
});
const poisson = () => animal(({ m, partie, fuseau }) => {
  const B = [1, 1, 1], S = [.5, .5, .5], N = [.68, .68, .68];
  partie(CORPS, () => {
    fuseau([[-.4, 0, .03, .012], [-.3, 0, .055, .03], [-.12, 0, .105, .07], [.08, 0, .125, .088], [.24, 0, .1, .08], [.36, -.005, .06, .055], [.42, -.01, .02, .022]], s => s > .6 ? S : s > .1 ? [.8, .8, .8] : B, 0, 16);
    m.plan([[-.38, .02, 0], [-.6, .14, 0], [-.53, 0, 0], [-.6, -.14, 0], [-.38, -.02, 0]], N, [0, .7, .7]); for (const s of [-1, 1]) { m.plan([[.2, -.05, s * .07], [.12, -.07, s * .2], [.03, -.075, s * .17], [.09, -.06, s * .07]], N, [0, 1, 0]); m.plan([[-.38, .015, s * .008], [-.56, .03, s * .07], [-.52, .02, 0]], N, [0, 1, 0]); }
    m.plan([[.12, .11, 0], [.02, .2, 0], [-.16, .15, 0], [-.2, .08, 0]], N, [0, 1, 0]); oeil(m, .33, .02, .05, .012, '#e8c25a');
  });
});

export function creerNature({ monde, GLSL }) {
  const { T, U } = monde, LAC = T.lac, al = hasard(41);
  /** Une espèce, jusqu'à n animaux. cou = [x, y] où pivote la tête ; aile = [y, z] de l'épaule. */
  function espece({ g: base, parts }, n, { cou = [0, 0], aile = [0, 0], eau = false } = {}) {
    const g = new InstancedBufferGeometry(); for (const nom of ['position', 'normal', 'color']) g.setAttribute(nom, base.attributes[nom]); g.setIndex(base.index); g.setAttribute('partie', new BufferAttribute(new Float32Array(parts), 1));
    const A = {}; for (const [nom, k] of [['iLieu', 4], ['iEtat', 4], ['iTeinte', 4]]) { A[nom] = new InstancedBufferAttribute(new Float32Array(n * k).fill(1), k); A[nom].setUsage(DynamicDrawUsage); g.setAttribute(nom, A[nom]); } g.instanceCount = 0;
    const v2 = q => `vec2(${q.map(v => v.toFixed(4)).join()})`;
    const o = monde.ajouter(g, monde.mat({
      vertexShader: `uniform float uT; attribute vec3 color; attribute float partie; attribute vec4 iLieu,iEtat,iTeinte; varying vec3 vP,vN,vC;
        vec2 tr(vec2 v, float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
        void main(){ vec3 p=position,n=normal; float vole=step(.5,iEtat.x), q=partie;      // iEtat : vol, battement (ou nage), tête, inclinaison
          ${eau ? 'float w=smoothstep(.25,-.6,p.x); p.z+=w*.13*sin(p.x*6.+iEtat.y); n.xz=tr(n.xz,-w*.5*cos(p.x*6.+iEtat.y));' : `
          if((q>.5&&q<2.5&&vole<.5)||(q>3.5&&vole>.5)) p*=0.;
          else if(q>.5&&q<2.5){ float s=q<1.5?-1.:1.; vec2 a=${v2(aile)}; a.y*=s; float b=iEtat.y*s*(1.+.5*abs(p.z)); p.yz=a+tr(p.yz-a,b); n.yz=tr(n.yz,b); }
          else if(q>2.5&&q<3.5){ vec2 c=${v2(cou)}; p.xz=vec2(c.x,0.)+tr(p.xz-vec2(c.x,0.),iEtat.z); n.xz=tr(n.xz,iEtat.z); p.xy=c+tr(p.xy-c,-iEtat.w); n.xy=tr(n.xy,-iEtat.w); }`}
          if(q<3.5||q>4.5){ p.xy=tr(p.xy,iEtat.w); n.xy=tr(n.xy,iEtat.w); } p*=iTeinte.w; p.xz=tr(p.xz,iLieu.w); n.xz=tr(n.xz,iLieu.w); vP=p+iLieu.xyz;
          ${eau ? 'vP.xz+=.02*vec2(sin(uT*2.1+vP.z*5.),cos(uT*1.7+vP.x*6.));' : ''} vN=n; vC=color*iTeinte.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `${GLSL} varying vec3 vP,vN,vC; void main(){ ${eau ? 'if(uMiroir>.5) discard;' : 'if(uMiroir>.5&&vP.y<uLac) discard;'} vec3 n=normalize(vN); vec3 c=vC*(.56+.52*max(0.,dot(n,uSoleil))+.14*n.y);
        ${eau ? `float d=max(0.,uLac-vP.y), e=pow(1.-abs(sin(vP.x*4.+uT*.9+2.*bruit(vP.xz*2.+uT*.4))),6.); c*=1.+.25*e; c=mix(c,vec3(.20,.36,.27),1.-exp(-d*.75)); vec3 v=normalize(cameraPosition-vP); gl_FragColor=vec4(c*mix(vec3(1.),vec3(1.05,.86,.76),uSoir),.92*(1.-.8*pow(1.-max(0.,v.y),3.)));` : 'gl_FragColor=vec4(voile(c,vP),1.);'} }`,
      ...(eau ? { blending: 5 } : {}),      // 5 = CustomBlending : mélange sans passer dans la file des objets transparents
    }), eau ? -2 : 0);
    let k = 0; return {
      vide() { k = 0; }, fini() { g.instanceCount = k; o.visible = k > 0; if (k) for (const a of Object.values(A)) a.needsUpdate = true; },
      pose(x, y, z, cap, { vol = 0, bat = 0, tete = 0, pique = 0, taille = 1, teinte: c = [1, 1, 1] } = {}) { A.iLieu.array.set([x, y, z, cap], k * 4); A.iEtat.array.set([vol, bat, tete, pique], k * 4); A.iTeinte.array.set([...c, taille], k * 4); k++; },
    };
  }
  const E = {
    martin: espece(martinPecheur(), 1, { cou: [.045, .01], aile: [.012, .02] }), pic: espece(picVert(), 1, { cou: [.09, .02], aile: [.015, .03] }), heron: espece(heron(), 1, { cou: [.16, .74] }),
    colvert: espece(canard('#1f6b4a', '#f3f0e8', '#6d3f2a', '#8d8478', '#c9c5bb', '#e2b93b'), 1, { cou: [.17, .1] }), cane: espece(canard('#a98256', '#a98256', '#94693f', '#7d5a39', '#a67c50', '#d58a3c'), 1, { cou: [.17, .1] }), caneton: espece(canard('#e5c65a', '#e5c65a', '#ecd27a', '#8a6a35', '#e2c763', '#6d5a48'), 5, { cou: [.17, .1] }),
    hirondelle: espece(hirondelle(), 9, { aile: [.005, .012] }), poisson: espece(poisson(), 22, { eau: true }),
  };

  // ── Le poste d'observation : un tronc mort au bord du coin sauvage ─
  // Repère local : f = vers les bateaux, r = vers la droite
  const O = [-461.5, -196.5], CAP = atan2(-5.5, 15.5), pt = (f, r, h = 0) => [O[0] + cos(CAP) * f - sin(CAP) * r, LAC + h, O[1] + sin(CAP) * f + cos(CAP) * r];
  const PERCHE = pt(1.35, .06, 1.6), NID = pt(1.42, -.42, 1.52), HERON = pt(5.6, 1.12, .28);
  {
    const m = maille(), brin = hasard(12), ec = v => ['#8d8171', '#7a6d5e', '#9b907f'].map(teinte)[v % 3];
    const branche = (pts, r0, r1, cotes = 10) => { for (let i = 1; i < pts.length; i++) m.tige(pts[i - 1], pts[i], mele(r0, r1, (i - 1) / (pts.length - 1)), mele(r0, r1, i / (pts.length - 1)), ec(i), cotes); };
    branche([pt(1.5, -.5, -1.2), pt(1.5, -.51, .5), pt(1.5, -.5, 1.1), pt(1.51, -.49, 1.7), pt(1.52, -.5, 2.15), pt(1.52, -.47, 2.4)], .1, .06, 14); branche([pt(1.5, -.46, 1.38), pt(1.42, -.24, 1.5), pt(1.36, -.02, 1.55), pt(1.34, .2, 1.565), pt(1.36, .36, 1.62)], .026, .007, 8); branche([pt(1.35, .12, 1.56), pt(1.31, .22, 1.64), pt(1.32, .27, 1.72)], .008, .003, 6);
    branche([pt(1.52, -.5, 2.05), pt(1.6, -.75, 2.3), pt(1.62, -.85, 2.55)], .035, .012, 8);
    branche([pt(4.9, 3.6, .02), pt(5.3, 2.3, .13), pt(5.6, 1.1, .16), pt(6.0, 0, .05), pt(6.2, -.5, -.15)], .15, .09, 12); branche([pt(5.35, 2.1, .2), pt(5.2, 2.0, .6), pt(5.3, 1.9, .85)], .04, .01, 7);
    monde.ajouter(m.finir(), monde.matObjet);
    const f = maille();      // nénuphars
    for (const [fo, r, n] of [[3.6, -1.5, 7], [8.2, 2.6, 9], [4.2, 2.8, 6]]) for (let i = 0; i < n; i++) {
      const a = brin() * 6.28, d = Math.sqrt(brin()) * 1.05, [x, y, z] = pt(fo + cos(a) * d, r + sin(a) * d, .012 + i * .002), R = .13 + brin() * .1, a0 = brin() * 6.28, col = ['#5f8f3e', '#6f9c45', '#527f3a'].map(teinte)[i % 3];
      f.plan([[x, y, z], ...Array.from({ length: 15 }, (_, k) => { const u = a0 + .25 + k / 14 * 5.8; return [x + cos(u) * R, y + .004, z + sin(u) * R]; })], col, [0, 1, 0]);
      if (i % 4 === 1) for (const [N, L, H, C] of [[8, .075, .035, '#fdf3f2'], [6, .045, .06, '#f9dcdf']]) for (let k = 0; k < N; k++) { const u = k / N * 6.28 + L * 9, v = [cos(u), sin(u)], w = [-v[1] * .02, v[0] * .02]; f.plan([[x, y + .015, z], [x + v[0] * L * .6 + w[0], y + .02 + H * .5, z + v[1] * L * .6 + w[1]], [x + v[0] * L, y + .02 + H, z + v[1] * L], [x + v[0] * L * .6 - w[0], y + .02 + H * .5, z + v[1] * L * .6 - w[1]]], teinte(C), [0, 1, 0]); }
    }
    monde.ajouter(f.finir(), monde.matObjet);
  }

  const petits = Array.from({ length: 16 }, () => [al() * 2 - 1, al() * 2 - 1, al(), al() * 6.28]), GROS = [[1.0, 0, .3, '#b98a3e', .98], [.72, 2.3, .42, '#8b8a4a', .84], [1.35, 4.2, .5, '#a5793a', 1.05], [.5, 5.2, .36, '#d9924a', .7], [1.7, 1.2, .55, '#7f8747', .9]].map(([r, a, p, c, k]) => [r, a, p, teinte(c).map(v => v * 1.15), k]);
  const TOUTES = Object.values(E);
  /**
   * Place les animaux. s : secondes depuis le début de l'observation des oiseaux (ou null) ; banc : centre [x, z] des poissons (ou null) ;
   * ciel : centre [x, z] du vol d'hirondelles (ou null) ; a : temps qui passe.
   */
  function regler({ s = null, banc = null, ciel = null, a }) {
    TOUTES.forEach(e => e.vide());
    if (ciel) for (let i = 0; i < 9; i++) { const v = .55 + (i % 3) * .06, u = a * v + i * .74, R = 7 + (i % 4) * 2.2; E.hirondelle.pose(ciel[0] + cos(u) * R + 3 * sin(a * .3 + i), LAC + 4.6 + (i % 5) * .7 + sin(a * .8 + i * 1.7) * .8, ciel[1] + sin(u) * R, u + PI / 2, { vol: 1, bat: .55 * sin(a * 13 + i * 2) * pente(-.5, .4, sin(a * 1.1 + i)), taille: 1.5 }); }
    if (s !== null) {
      const parti = max(0, s - 3.7), vol = parti > 0 ? 1 : 0, regard = q => .75 * sin(q) * pente(.15, .6, Math.abs(sin(q * .7)));
      const F = pt(1.35 + parti * 4.6, .06 - parti * .16, 1.6 - .55 * pente(0, .5, parti) + .1 * parti);      // le martin-pêcheur file au ras de l'eau
      if (parti < 3) E.martin.pose(...F, vol ? mele(CAP + 2.15, CAP - .03, pente(0, .22, parti)) : CAP + 2.15, vol ? { vol, bat: .9 * sin(a * 38), pique: -.12, taille: 1.25 } : { tete: -.1 + .6 * sin(s * 1.5), pique: .85 + .03 * sin(a * 2), taille: 1.25 });
      const tape = pente(.2, .6, sin(s * 1.6 + .6)); E.pic.pose(...NID, CAP - .85, { tete: tape > .1 ? 0 : regard(s * 1.2) * .5, pique: 1.22 + .05 * tape * sin(a * 34), taille: .95 });
      E.heron.pose(...HERON, CAP + 2.5, { tete: -.5 + .45 * sin(s * .8 + .4), pique: .02 * sin(a) });
      const nage = s * .32 - 1.3, vague = i => .008 * sin(a * 2.1 + i), rang = (e, f, r, i, k = 1) => { const [x, y, z] = pt(f, r, -.012 * k + vague(i)); e.pose(x, y, z, CAP + PI / 2 - .12, { tete: .35 * sin(a * .9 + i * 1.7), taille: k }); };
      rang(E.colvert, 8.6, nage + 1.35, 0, 1.12); rang(E.cane, 7.7, nage + .55, 1); for (let i = 0; i < 5; i++) rang(E.caneton, 7.75 + .1 * sin(i * 2.4 + a * .8), nage + .12 - i * .27, i + 2, .42);
    }
    if (banc) {
      const [cx, cz] = banc; GROS.forEach(([R, d, p, c, k], i) => { const sens = i % 2 ? -1 : 1, u = d + sens * a * .42 / R, x = cx + cos(u) * R * .95 + .25 * sin(a * .3 + i), z = cz + sin(u) * R * .8; E.poisson.pose(x, LAC - p + .04 * sin(a * .7 + i), z, u + sens * PI / 2, { bat: a * 5.5 + i * 2, taille: k * .85, teinte: c }); });
      const u = 2.6 + a * .38, X = cx + cos(u) * .8, Z = cz + sin(u) * .75, h = u + PI / 2;      // un banc de petits, qui tourne ensemble
      petits.forEach(([p, q, r, f]) => { const l = p * .62 + .08 * sin(a * 1.3 + f), e = q * .34 + .06 * sin(a * 1.7 + f * 2), H = h + l * .5; E.poisson.pose(X + cos(H) * l - sin(H) * e, LAC - .16 - r * .22, Z + sin(H) * l + cos(H) * e, H + .15 * sin(a * 2 + f), { bat: a * 12 + f, taille: .2 + r * .06, teinte: [.86, .93, .86] }); });
    }
    TOUTES.forEach(e => e.fini()); U.uClair.value.set(banc ? banc[0] : 1e4, banc ? banc[1] : 1e4, 3.4, banc ? 1 : 0);
  }
  regler({ a: 0 });
  return { regler, pt, CAP, PERCHE };
}
