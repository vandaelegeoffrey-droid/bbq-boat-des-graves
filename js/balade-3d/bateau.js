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

/** Ce que les convives apportent : assiettes, verres, salades, pain, et les grillades sur le grill. */
function couvert(sens) {
  const m = maille(), al = hasard(sens > 0 ? 8 : 9), VERRE = teinte('#dfe9ea'), ROSE = teinte('#ef9a86'), V = ['#6f9a3c', '#86b04a', '#c8412f', '#e9c84a', '#4f7d31'].map(teinte);
  for (let i = 0; i < 10; i++) {
    const a = place(i, sens), [x, , z] = polaire(.86, a, 0); m.dome(x, .9, z, .115, .014, .115, teinte('#fbfaf6'), 0, 18, 2); m.dome(x, .912, z, .08, .005, .08, teinte('#efece4'), 0, 16, 2);
    const s = polaire(.86, a + sens * .06, .918); m.boule(s[0], s[1], s[2], .045, .014, .02, teinte('#a5532c')); for (let k = 0; k < 5; k++) m.boule(x + (al() - .5) * .09, .918, z + (al() - .5) * .09, .014, .009, .014, V[al() * 5 | 0], 6, 4);
    const [vx, , vz] = polaire(.76, a + .17 * sens, 0); m.tige([vx, .9, vz], [vx, .985, vz], .005, .005, VERRE, 5); m.dome(vx, .9, vz, .03, .006, .03, VERRE, 0, 10, 2); m.coque([[.985, .012, .012, vx, vz], [1.0, .034, .034, vx, vz], [1.03, .038, .038, vx, vz]], ROSE, 10); m.coque([[1.03, .038, .038, vx, vz], [1.075, .031, .031, vx, vz]], VERRE, 10);
  }
  for (const [a, coul] of [[.75, '#8a6a45'], [3.5, '#f0e6d2']]) { const [x, , z] = polaire(.6, a * sens, 0); m.coque([[.9, .06, .06, x, z], [.93, .11, .11, x, z], [.975, .135, .135, x, z]], teinte(coul), 16); for (let k = 0; k < 46; k++) { const b = al() * 6.28, r = Math.sqrt(al()) * .11; m.boule(x + Math.cos(b) * r, .965 + (.11 - r) * .35, z + Math.sin(b) * r, .024, .014, .02, fonce(V[al() * 5 | 0], .8 + al() * .4), 6, 4); } }
  { const [x, , z] = polaire(.62, 2.1 * sens, 0); m.boite(x, .9, z, .34, .06, .2, teinte('#a9763e')); for (let k = 0; k < 4; k++) m.boule(x - .1 + k * .066, .97, z + (al() - .5) * .04, .032, .03, .1, fonce(BAGUETTE, .9 + al() * .2)); }
  { const [x, , z] = polaire(.62, 5.1 * sens, 0); m.coque([[.9, .045, .045, x, z], [1.06, .045, .045, x, z], [1.13, .016, .016, x, z], [1.2, .016, .016, x, z]], teinte('#e8a38f'), 12); }
  // brochettes, saucisses et merguez sur la grille
  const VIANDE = ['#a14b2a', '#8b3f24', '#c8412f', '#e2a53a', '#6f8f35', '#b86a3a'].map(teinte);
  for (let i = 0; i < 9; i++) {
    const x = -.3 + i * .075, l = Math.sqrt(.36 ** 2 - x * x) * .82; if (Math.abs(x) < .09) continue;
    if (i % 3 === 2) for (const s of [-1, 1]) m.boule(x, .982, s * l * .5, .021, .021, l * .4, teinte(i > 4 ? '#9b3a22' : '#b9713c'), 10, 8);
    else { m.tige([x, .982, -l - .08], [x, .982, l + .08], .004, .004, BAGUETTE, 4); for (let z = -l + .03; z < l; z += .047) m.boite(x + (al() - .5) * .006, .966, z, .036, .034, .038, fonce(VIANDE[al() * 6 | 0], .85 + al() * .3)); }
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
  enfant(coque(couleur, sens), verni); const table = enfant(couvert(sens), verni);
  const { t, plaques } = plaqueNom(nom, sens), matNom = mat({ transparent: true, depthWrite: false, uniforms: { uNom: { value: t } }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: `${GLSL} uniform sampler2D uNom; varying vec2 vU; varying vec3 vP; void main(){ float a=texture2D(uNom,vU).a; if(a<.02) discard; gl_FragColor=vec4(voile(vec3(1.,.97,.92),vP),a); }` });
  for (const f of plaques) enfant(f, matNom, 2);
  const uFeu = { value: 0 }, bouffees = enfant(fumee(), mat({
    transparent: true, depthWrite: false, uniforms: { uFeu },
    vertexShader: `uniform float uT; attribute float graine; varying vec2 vU; varying float vV; varying vec3 vP; void main(){ float v=fract(uT*.13+graine), k=graine*37.; vec3 c=(modelMatrix*vec4(sin(k)*.2,.98,cos(k*1.7)*.2,1.)).xyz;
      c+=vec3(-.55,0.,.35)*pow(v,1.4)*2.6+vec3(sin(v*6.+k)*.09,v*1.35,cos(v*5.+k)*.09); vec4 p=viewMatrix*vec4(c,1.); p.xy+=position.xy*(.16+v*.95); vU=uv; vV=v; vP=c; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `${GLSL} uniform float uFeu; varying vec2 vU; varying float vV; varying vec3 vP; void main(){ if(uMiroir>.5) discard; float d=length(vU-.5)*2., n=fbm(vU*3.+vV*2.); float a=smoothstep(1.,.1,d+n*.5-.2)*smoothstep(0.,.12,vV)*pow(1.-vV,1.5)*.30*uFeu; if(a<.004) discard; gl_FragColor=vec4(mix(vec3(.93),vec3(1.,.86,.74),uSoir),a); }`,
  }), 5);
  return { objet: vide, table, bouffees, uFeu, sens, nom };
}
