// ================================================================
// Les convives : petits personnages de dessin animé, tous dessinés en une
// fois (une forme commune, une ligne de réglages par personne). Ils
// marchent, portent les grillades, s'assoient et trinquent.
// Chacun regarde vers +x ; 1 unité = 1 mètre.
// ================================================================
import { InstancedBufferGeometry, InstancedBufferAttribute, BufferAttribute, DynamicDrawUsage } from './three-r188.min.js';
import { maille, teinte } from './formes.js';

// Articulations : 0 tronc, 1-2 cuisse et mollet gauches, 3-4 droits, 5-6 bras et avant-bras gauches, 7-8 droits, 9 tête
const CORPS = 0, TETE = 9;
// Teintes de chacun : 1 peau, 2 haut, 3 bas, 4 cheveux ; 0 = couleur fixe
const FIXE = 0, PEAU = 1, HAUT = 2, BAS = 3, CHEVEUX = 4;
export const OBJET = { rien: 0, glaciere: 21, plateau: 22, panier: 23, bouteille: 24, verre: 25, pince: 26, tasse: 27, gilet: 28 };
const X = [1, 1, 1];

function silhouette() {
  const m = maille(), os = [], te = [], st = [];
  const partie = (o, t, s, f) => { f(); while (os.length < m.nombre()) { os.push(o); te.push(t); st.push(s); } };
  for (const [z, a, b] of [[-.095, 1, 2], [.095, 3, 4]]) {
    partie(a, BAS, 0, () => m.coque([[.93, .085, .085, 0, z], [.8, .09, .088, 0, z], [.6, .07, .07, 0, z], [.47, .06, .06, 0, z]], X, 10));
    partie(b, BAS, 0, () => m.coque([[.5, .062, .062, 0, z], [.36, .056, .056, -.006, z], [.1, .042, .042, 0, z]], X, 10));      // mollet : couleur du bas ou de la peau selon la tenue
    partie(b, FIXE, 0, () => { m.dome(.045, 0, z, .135, .095, .055, teinte('#f1ede4'), 0, 12, 5); });
  }
  partie(CORPS, BAS, 0, () => m.coque([[.84, .06, .1], [.88, .1, .15], [.98, .108, .155]], X));
  partie(CORPS, HAUT, 0, () => { m.coque([[.93, .114, .163], [1.0, .108, .152], [1.15, .108, .15], [1.3, .115, .175], [1.39, .1, .18], [1.44, .07, .12], [1.465, .05, .06]], X, 16); for (const z of [-.185, .185]) m.boule(0, 1.385, z, .062, .062, .058, X, 10, 7); });
  for (const [z, a, b] of [[-.21, 5, 6], [.21, 7, 8]]) {
    partie(a, HAUT, 0, () => m.coque([[1.4, .05, .05, 0, z], [1.25, .052, .052, 0, z], [1.2, .054, .054, 0, z]], X, 9)); partie(a, PEAU, 0, () => m.coque([[1.22, .04, .04, 0, z], [1.1, .036, .036, 0, z]], X, 9));
    partie(b, PEAU, 0, () => { m.coque([[1.13, .037, .037, 0, z], [.9, .027, .027, 0, z]], X, 9); m.boule(.005, .86, z, .034, .05, .026, X, 10, 7); });
  }
  partie(TETE, PEAU, 0, () => { m.coque([[1.44, .045, .045], [1.54, .045, .045]], X, 10); m.boule(0, 1.63, 0, .108, .13, .1, X, 20, 14); for (const z of [-.1, .1]) m.boule(-.005, 1.62, z, .02, .03, .012, X, 8, 6); m.boule(.108, 1.615, 0, .014, .014, .013, X, 8, 6); });
  partie(TETE, FIXE, 0, () => {
    for (const z of [-.037, .037]) { m.boule(.095, 1.642, z, .012, .019, .013, teinte('#2b2420'), 8, 6); m.boule(.106, 1.649, z + .004, .003, .005, .004, teinte('#ffffff'), 6, 4); }
    for (let i = 0; i < 6; i++) { const P = k => { const t = k / 3 - 1; return [.1 - t * t * .012, 1.566 + t * t * .014, t * .036]; }; m.tige(P(i), P(i + 1), .005, .005, teinte('#9c4436'), 5); }
  });
  partie(TETE, CHEVEUX, 0, () => { for (const z of [-.037, .037]) m.tige([.1, 1.676, z - .015], [.1, 1.678, z + .015], .004, .004, X, 4); });
  // coiffures : 1 courte, 2 longue, 3 chignon, 4 bouclée, 5 chapeau de paille
  const calotte = (e = 0) => m.revolution([[.02, 1.775 + e], [.06, 1.766 + e], [.095, 1.725], [.112, 1.67], [.108, 1.62]].reverse(), X, .95, 5.33, 24);
  const dessus = () => m.dome(-.008, 1.675, 0, .116, .105, .11, X, 0, 18, 6);
  partie(TETE, CHEVEUX, 1, () => { dessus(); calotte(); m.boule(.045, 1.745, .02, .065, .035, .07, X, 10, 6); });
  partie(TETE, CHEVEUX, 2, () => { dessus(); m.coque([[1.7, .1, .115, -.022], [1.6, .085, .118, -.045], [1.48, .06, .11, -.062], [1.36, .035, .085, -.075], [1.32, .012, .04, -.075]], X, 14); });
  partie(TETE, CHEVEUX, 3, () => { dessus(); calotte(); m.boule(-.055, 1.81, 0, .055, .05, .055, X, 12, 8); });
  partie(TETE, CHEVEUX, 4, () => { for (let i = 0; i < 26; i++) { const f = Math.acos(1 - 1.1 * (i + .5) / 26), a = i * 2.4; const q = [Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a)]; if (q[0] > .55 && q[1] < .5) continue; m.boule(-.01 + q[0] * .1, 1.65 + q[1] * .115, q[2] * .1, .04, .038, .04, X, 7, 5); } });
  partie(TETE, CHEVEUX, 5, calotte);
  partie(TETE, FIXE, 5, () => { const P = teinte('#e8cf98'); m.revolution([[.215, 1.7], [.2, 1.712], [.115, 1.722], [.108, 1.79], [.085, 1.815], [.01, 1.82]], P, 0, 6.28319, 24); m.revolution([[.118, 1.722], [.114, 1.752]], teinte('#b4501e'), 0, 6.28319, 24); });
  // ce qu'ils portent
  partie(8, FIXE, OBJET.glaciere, () => { m.boite(.02, .42, .25, .42, .3, .27, teinte('#e8743b')); m.boite(.02, .72, .25, .44, .06, .29, teinte('#fbf5ea')); m.tige([-.15, .76, .25], [-.05, .85, .23], .012, .012, teinte('#fbf5ea'), 5); m.tige([-.05, .85, .23], [.1, .85, .23], .014, .014, teinte('#fbf5ea'), 5); m.tige([.1, .85, .23], [.19, .76, .25], .012, .012, teinte('#fbf5ea'), 5); });
  partie(CORPS, FIXE, OBJET.plateau, () => { m.boite(.42, 1.0, 0, .34, .02, .52, teinte('#b9bdbf')); for (let i = 0; i < 6; i++) { const z = -.2 + i * .08; m.tige([.27, 1.04, z], [.58, 1.04, z], .004, .004, teinte('#d8b06a'), 4); for (let k = 0; k < 6; k++) m.boite(.31 + k * .042, 1.022, z, .034, .036, .038, teinte(['#a14b2a', '#c8412f', '#e2a53a', '#6f8f35', '#8b3f24'][(i * 2 + k) % 5])); } });
  partie(CORPS, FIXE, OBJET.panier, () => { m.coque([[.93, .1, .15, .36], [1.08, .13, .2, .36]], teinte('#b98546'), 16); for (let i = 0; i < 4; i++) m.tige([.34 + i * .02, 1.0, -.1 + i * .06], [.3 + i * .05, 1.34 + (i % 2) * .05, -.13 + i * .085], .032, .026, teinte('#d99b4e'), 8); m.boule(.4, 1.1, .06, .07, .04, .08, teinte('#7da342'), 9, 6); });
  partie(8, FIXE, OBJET.bouteille, () => { m.coque([[.62, .04, .04, .02, .21], [.8, .04, .04, .02, .21], [.88, .015, .015, .02, .21], [.96, .015, .015, .02, .21]], teinte('#e8a38f'), 10); });
  partie(8, FIXE, OBJET.verre, () => { m.tige([.04, .87, .21], [.12, .87, .21], .005, .005, teinte('#dfe9ea'), 5); m.tige([.12, .87, .21], [.135, .87, .21], .012, .034, teinte('#ef9a86'), 10); m.tige([.135, .87, .21], [.165, .87, .21], .034, .038, teinte('#ef9a86'), 10); m.tige([.165, .87, .21], [.21, .87, .21], .038, .032, teinte('#dfe9ea'), 10); });
  partie(8, FIXE, OBJET.pince, () => { for (const e of [-.012, .012]) m.tige([0, .86, .21 + e], [.02, .55, .21 + e * 1.8], .006, .005, teinte('#b9bdbf'), 5); });
  partie(8, FIXE, OBJET.tasse, () => { m.tige([.045, .87, .21], [.13, .87, .21], .028, .037, teinte('#fbf5ea'), 12); m.tige([.128, .87, .21], [.131, .87, .21], .034, .034, teinte('#4a2c1b'), 10); });
  partie(CORPS, FIXE, OBJET.gilet, () => {      // gilet de sauvetage tenu devant soi
    const G = teinte('#f2571f'), B = teinte('#f5e9a8'), S = teinte('#2b2f36'); for (const z of [-.105, .105]) { m.boite(.34, .92, z, .075, .4, .165, G); m.boite(.34, 1.32, z * 1.05, .07, .13, .09, G); m.boite(.345, 1.17, z, .078, .04, .168, B); }
    for (const y of [1.0, 1.09]) { m.boite(.345, y, 0, .085, .026, .39, S); m.boite(.392, y - .005, 0, .012, .038, .055, teinte('#e9e4d8')); }
  });
  const g = m.finir(); return { g, os, te, st };
}

const CHAMPS = { iLieu: 4, iPas: 4, iBras: 4, iTenue: 4, iPeau: 3, iHaut: 3, iBas: 3, iCheveux: 3 };
export function creerConvives({ monde, GLSL, gens }) {
  const n = gens.length, { g: base, os, te, st } = silhouette(), g = new InstancedBufferGeometry(), marque = new Float32Array(os.length * 3);
  os.forEach((o, i) => marque.set([o, te[i], st[i]], i * 3));
  for (const nom of ['position', 'normal', 'color']) g.setAttribute(nom, base.attributes[nom]); g.setAttribute('marque', new BufferAttribute(marque, 3)); g.setIndex(base.index); g.instanceCount = n;
  const T = {}; for (const [nom, k] of Object.entries(CHAMPS)) { const a = new InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(DynamicDrawUsage); g.setAttribute(nom, a); T[nom] = a; }
  gens.forEach((p, i) => { T.iPeau.array.set(teinte(p.peau), i * 3); T.iHaut.array.set(teinte(p.haut), i * 3); T.iBas.array.set(teinte(p.bas), i * 3); T.iCheveux.array.set(teinte(p.cheveux), i * 3); });

  monde.ajouter(g, monde.mat({
    vertexShader: `attribute vec3 color,marque,iPeau,iHaut,iBas,iCheveux; attribute vec4 iLieu,iPas,iBras,iTenue; varying vec3 vP,vN,vC;
      void plie(inout vec3 p, inout vec3 n, vec2 j, float a){ float c=cos(a),s=sin(a); mat2 R=mat2(c,s,-s,c); p.xy=j+R*(p.xy-j); n.xy=R*n.xy; }
      void main(){ vec3 p=position,n=normal; float o=marque.x,t=marque.y,k=marque.z, ph=iPas.x,am=iPas.y,as=iPas.z;
        if(k>.5&&abs(k-iTenue.x)>.5&&abs(k-iTenue.y)>.5) p=vec3(0.);
        if(o>.5&&o<4.5){ float s=o<2.5?1.:-1., b=ph*s, cuisse=am*sin(b)*.52+as*1.5, genou=-am*max(0.,cos(b))*.95-as*1.45; if(mod(o,2.)<.5) plie(p,n,vec2(0.,.48),genou); plie(p,n,vec2(0.,.90),cuisse); }
        else if(o>4.5&&o<8.5){ bool g=o<6.5; vec2 a=g?iBras.xy:iBras.zw; if(mod(o,2.)<.5) plie(p,n,vec2(0.,1.12),a.y); plie(p,n,vec2(0.,1.39),a.x); }
        else if(o>8.5){ float c=cos(iTenue.z),s=sin(iTenue.z); mat2 R=mat2(c,s,-s,c); p.xz=R*p.xz; n.xz=R*n.xz; }
        if(o<.5||o>4.5) plie(p,n,vec2(0.,.95),-iTenue.w);
        p.y+=-as*.32+am*abs(sin(ph))*.022; p*=iPas.w; float c=cos(iLieu.w),s=sin(iLieu.w); mat2 R=mat2(c,s,-s,c); p.xz=R*p.xz; n.xz=R*n.xz;
        vC=t<.5?color:t<1.5?iPeau:t<2.5?iHaut:t<3.5?iBas:iCheveux; vP=iLieu.xyz+p; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); if(iPas.w<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `${GLSL} varying vec3 vP,vN,vC; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n; float l=.70+.34*smoothstep(-.5,.95,dot(n,uSoleil))+.09*n.y, b=pow(1.-max(0.,dot(n,v)),3.);
      gl_FragColor=vec4(voile(vC*l+mix(vec3(.09,.10,.09),vec3(.22,.12,.05),uSoir)*b,vP),1.); }`,
  }));
  // ombre douce sous les pieds
  const o = new InstancedBufferGeometry(), d = maille(); d.plan([[-1, 0, -1], [-1, 0, 1], [1, 0, 1], [1, 0, -1]], X, [0, 1, 0]); const q = d.finir(); o.setAttribute('position', q.attributes.position); o.setIndex(q.index); o.setAttribute('iLieu', T.iLieu); o.setAttribute('iPas', T.iPas); o.instanceCount = n;
  monde.ajouter(o, monde.mat({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 iLieu,iPas; varying vec2 vQ; varying float vF; void main(){ vQ=position.xz; vF=(1.-iPas.z)*step(.01,iPas.w); vec3 p=iLieu.xyz+vec3(position.x*.36+.06,.025,position.z*.36-.06); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `${GLSL} varying vec2 vQ; varying float vF; void main(){ if(uMiroir>.5) discard; float a=.42*vF*smoothstep(1.,.15,length(vQ)); if(a<.01) discard; gl_FragColor=vec4(.10,.09,.06,a); }` }), 3);

  return {
    /** Place la personne i : position, cap, et pose (voir balade.js). */
    regler(i, { x, y, z, cap, phase = 0, marche = 0, assis = 0, taille = 1, bras = [0, .15, 0, .15], objet = 0, tete = 0, penche = 0 }) {
      T.iLieu.array.set([x, y, z, cap], i * 4); T.iPas.array.set([phase, marche, assis, taille], i * 4); T.iBras.array.set(bras, i * 4); T.iTenue.array.set([gens[i].coiffure, objet, tete, penche], i * 4);
    },
    envoyer() { for (const nom of ['iLieu', 'iPas', 'iBras', 'iTenue']) T[nom].needsUpdate = true; },
  };
}
