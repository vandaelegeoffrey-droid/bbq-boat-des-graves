// ================================================================
// Le décor de la balade en 3D : terrain, eau, ciel, arbres, village et
// accueil du lac. Même moteur que la maquette 3D du site du lac ; relief,
// arbres et bâtiments viennent des relevés publics de l'IGN.
// Repère : x = est, z = sud, y = altitude, en mètres, centre du lac en 0.
// ================================================================
import {
  WebGLRenderTarget, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute,
  PlaneGeometry, SphereGeometry, ShaderMaterial, Mesh, Matrix4, Vector2, Vector3, Vector4, TextureLoader, CanvasTexture, DoubleSide, DynamicDrawUsage,
} from './three-r188.min.js';
import { maille, hasard, textureFeuillage, arbreFeuillu, arbreLointain, touffe, village, OBJETS } from './formes.js';
import { LIEU, ACCUEIL, CHEMIN, ACCES, RAMPE, CHEMIN_9_10, ENTREE, enAccueil } from './lieu.js?v=20261226e';

const V = '20261226';
const borne = (v, a, b) => Math.min(b, Math.max(a, v));

export const GLSL = `
  uniform float uT,uMiroir,uLac,uSoir; uniform vec4 uBateau[2]; uniform vec3 uSoleil;
  float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float bruit(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ return bruit(p)*.5+bruit(p*2.1+7.)*.28+bruit(p*4.3+3.)*.15+bruit(p*8.7)*.07; }
  #define HORIZON mix(vec3(.79,.865,.88),vec3(.985,.76,.56),uSoir)
  vec3 voile(vec3 c, vec3 P){ float d=distance(P,cameraPosition), a=1.-exp(-pow(d/4200.,1.5)), bord=smoothstep(790.,985.,length(P.xz)); c*=mix(vec3(1.),vec3(1.14,.98,.80),uSoir); return mix(c,HORIZON,max(a,bord)); }`;

/** Construit toute la scène. `cam` sert au tri des arbres et au reflet. */
export async function creerMonde({ rendu, cam, tactile }) {
  const lire = async nom => { const r = await fetch(new URL(`${nom}?v=${V}`, import.meta.url)); if (!r.ok) throw new Error(`${nom} : HTTP ${r.status}`); return r.json(); };
  const image = nom => new Promise((ok, non) => new TextureLoader().load(new URL(`${nom}?v=${V}`, import.meta.url).href, t => { t.flipY = false; t.anisotropy = Math.min(8, rendu.capabilities.getMaxAnisotropy()); ok(t); }, undefined, () => non(new Error(nom))));
  const [T, A, B, sol0, solLac] = await Promise.all([lire('terrain.json'), lire('arbres.json'), lire('batiments.json'), image('sol.webp'), image('sol-lac.webp')]);

  const scene = new Scene(), miroir = new PerspectiveCamera();
  const [px0, pz0, px1, pz1] = T.pres;
  const U = {
    uT: { value: 0 }, uMiroir: { value: 0 }, uLac: { value: T.lac }, uSoleil: { value: new Vector3(-.5, .68, .53).normalize() }, uSoir: { value: 0 },
    uBateau: { value: [new Vector4(1e4, 1e4, 0, 0), new Vector4(1e4, 1e4, 0, 0)] },
    uSol: { value: sol0 }, uPres: { value: solLac }, uBoite: { value: [px0, pz0, px1, pz1] }, uDemi: { value: T.demi },
  };
  const masque = document.createElement('canvas'); masque.width = (px1 - px0) * 2; masque.height = (pz1 - pz0) * 2;
  const texMasque = new CanvasTexture(masque); texMasque.flipY = false; U.uMasque = { value: texMasque };      // rouge : terre sableuse, vert : gravier, bleu : photo aérienne à cacher
  const mat = o => new ShaderMaterial({ side: DoubleSide, ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
  const ajouter = (g, m, ordre = 0) => { const o = new Mesh(g, m); o.frustumCulled = false; o.renderOrder = ordre; scene.add(o); return o; };

  // ── Terrain ──────────────────────────────────────────────────
  const nx = T.x.length, nz = T.z.length, H = new Float32Array(nx * nz), porteEau = new Uint8Array(nx * nz);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0, v = 0; i < nx; i++, k++) { v += T.h[k]; H[k] = v / 20; }
  { let e = 0, d = 0; for (const k of T.eau) { if (e) porteEau.fill(1, d, k); e = 1 - e; d = k; } if (e) porteEau.fill(1, d); }
  const rang = axe => { const r = new Uint16Array(2 * T.demi + 1); for (let i = 0, m = 0; m < r.length; m++) { while (i < axe.length - 2 && axe[i + 1] <= m - T.demi) i++; r[m] = i; } return r; }, rx = rang(T.x), rz = rang(T.z);
  /** Altitude du sol (ou du fond) en mètres. */
  function sol(x, z) {
    x = borne(x, -T.demi, T.demi - .01); z = borne(z, -T.demi, T.demi - .01);
    let i = rx[Math.floor(x) + T.demi], j = rz[Math.floor(z) + T.demi]; if (T.x[i + 1] <= x) i++; if (T.z[j + 1] <= z) j++; const a = (x - T.x[i]) / (T.x[i + 1] - T.x[i]), b = (z - T.z[j]) / (T.z[j + 1] - T.z[j]), k = j * nx + i;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * b;
  }
  const surLac = (x, z) => x > px0 && x < px1 && z > pz0 && z < pz1 && porteEau[rz[Math.floor(z) + T.demi] * nx + rx[Math.floor(x) + T.demi]] && sol(x, z) < T.lac;
  {
    const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(nz - 1, j + 1);
      const dx = (H[j * nx + b] - H[j * nx + a]) / (T.x[b] - T.x[a]), dz = (H[d * nx + i] - H[c * nx + i]) / (T.z[d] - T.z[c]), l = Math.hypot(dx, 1, dz);
      pos.set([T.x[i], H[k], T.z[j]], k * 3); nor.set([-dx / l, 1 / l, -dz / l], k * 3);
    }
    for (let j = 0, q = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], q); q += 6; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setIndex(new BufferAttribute(idx, 1));
    ajouter(g, mat({
      vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${GLSL} uniform sampler2D uSol,uPres,uMasque; uniform vec4 uBoite; uniform float uDemi; varying vec3 vP,vN;
        void main(){ if(uMiroir>.5&&vP.y<uLac-.1) discard;
          vec3 c=texture2D(uSol,(vP.xz+uDemi)/(2.*uDemi)).rgb; vec2 q=(vP.xz-uBoite.xy)/(uBoite.zw-uBoite.xy), m=smoothstep(vec2(0.),vec2(.05),q)*smoothstep(vec2(1.),vec2(.95),q); float pres=m.x*m.y;
          if(pres>0.) c=mix(c,texture2D(uPres,q).rgb,pres);
          float d=distance(vP,cameraPosition), l=dot(c,vec3(.3,.59,.11)), ombre=smoothstep(.40,.20,l)*pres;
          // la photo ne montre que le dessus des arbres : dessous, on dessine l'herbe et la terre des berges
          float g=fbm(vP.xz*.16), f=bruit(vP.xz*3.1); vec3 herbe=mix(vec3(.39,.48,.23),vec3(.50,.45,.31),smoothstep(.46,.70,g+f*.12));
          vec3 ms=pres>0.?texture2D(uMasque,q).rgb*pres:vec3(0.); float t=(bruit(vP.xz*1.3)*.6+bruit(vP.xz*4.7)*.4-.5)*.75;
          c=mix(c*1.12,herbe*(.78+.30*g),max(ombre*.85,ms.b));
          float sable=smoothstep(.32,.68,ms.r+t*smoothstep(0.,.2,ms.r)), gravier=smoothstep(.35,.6,ms.g+t*.4*smoothstep(0.,.2,ms.g));
          c=mix(c,mix(vec3(.60,.50,.37),vec3(.69,.60,.46),f),sable*.88); c=mix(c,vec3(.54,.545,.54)*(.86+.2*f),gravier*.95);
          float taches=smoothstep(.40,.62,fbm(vP.xz*.55+3.))*max(max(ombre,sable),ms.b)*(1.-smoothstep(40.,160.,d)); c*=1.-.42*taches;      // soleil à travers les feuilles
          float fin=1.-smoothstep(8.,60.,d); if(fin>0.) c*=mix(1.,.74+.30*bruit(vP.xz*11.)+.26*bruit(vP.xz*29.),fin*.8);
          c=mix(c,vec3(.50,.44,.33)*(.8+.3*f),smoothstep(.5,.1,vP.y-uLac)*pres*.75);        // liseré de sable humide au bord de l'eau
          c*=.62+.5*max(0.,dot(normalize(vN),uSoleil));
          gl_FragColor=vec4(voile(c,vP),1.); }`,
    }));
  }

  // ── Eau : le lac (reflets) et la Garonne ─────────────────────
  let maillageLac;
  const cible = new WebGLRenderTarget(4, 4, { depthBuffer: true });
  const uEau = { uReflet: { value: cible.texture }, uEcran: { value: new Vector2(1, 1) } };
  {
    const p = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (porteEau[k] | porteEau[k + 1] | porteEau[k + nx] | porteEau[k + nx + 1]) { const a = T.x[i], b = T.x[i + 1], c = T.z[j], d = T.z[j + 1], y = T.lac; p.push(a, y, c, a, y, d, b, y, c, b, y, c, a, y, d, b, y, d); } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    maillageLac = ajouter(g, mat({
      uniforms: uEau, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${GLSL} uniform sampler2D uReflet; uniform vec2 uEcran; varying vec3 vP;
        // autour de chaque bateau : petits ronds serrés contre la coque, et sillage en éventail derrière (uBateau = x, z, cap, vitesse)
        float sillage(vec2 p){ float s=0.; for(int i=0;i<2;i++){ vec4 b=uBateau[i]; vec2 q=p-b.xy; float d=length(q), av=dot(q,vec2(cos(b.z),sin(b.z))), co=abs(dot(q,vec2(-sin(b.z),cos(b.z)))), v=min(1.,b.w*.6);
            s+=sin(d*5.-uT*3.)*exp(-max(0.,d-2.2)*.55)*(.12+.25*v);
            float ar=-av-1., bord=co-(1.6+ar*.30); s+=v*step(0.,ar)*exp(-ar*.07)*(exp(-bord*bord*2.2)*.55+sin(ar*2.6+uT*2.)*.22*smoothstep(.6,-.8,bord)); } return s; }
        float onde(vec2 p){ return bruit(p*vec2(.9,1.3)+uT*vec2(.35,.22))*.6+bruit(p*2.7-uT*vec2(.3,.5))*.3+bruit(p*.13+uT*.05)*.9+sillage(p); }
        void main(){ vec3 v=cameraPosition-vP; float r=length(v); v/=r; vec2 p=vP.xz; float e=.35, o=onde(p); vec2 n=vec2(onde(p+vec2(e,0.))-o,onde(p+vec2(0.,e))-o)/e;
          float loin=1./(1.+r*.012); n*=mix(.12,1.,1./(1.+r*.02)); vec2 uv=gl_FragCoord.xy/uEcran+vec2(n.x,n.y)*vec2(.018,.05)*mix(.25,1.,loin);
          vec3 ciel=texture2D(uReflet,clamp(uv,.002,.998)).rgb;
          float f=.07+.86*pow(1.-clamp(v.y+(n.x+n.y)*.05*loin,0.,1.),3.2);
          vec3 fond=mix(vec3(.14,.26,.18),vec3(.21,.37,.26),bruit(p*.02+3.)); fond*=(.92+.16*o*.6)*mix(vec3(1.),vec3(1.05,.82,.72),uSoir);
          vec3 c=mix(fond,ciel,f);
          vec3 N=normalize(vec3(-n.x*.5,1.,-n.y*.5)); c+=mix(vec3(1.,.95,.8),vec3(1.,.72,.38),uSoir)*pow(max(0.,dot(N,normalize(v+uSoleil))),mix(420.,150.,uSoir))*.6*loin;
          for(int i=0;i<2;i++) c*=1.-.38*smoothstep(3.1,1.9,distance(p,uBateau[i].xy));
          gl_FragColor=vec4(voile(c,vP),1.); }`,
    }));
    ajouter(new PlaneGeometry(2 * T.demi, 2 * T.demi).rotateX(-Math.PI / 2).translate(0, T.garonne, 0), mat({
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${GLSL} varying vec3 vP; void main(){ if(uMiroir>.5) discard; vec3 v=normalize(cameraPosition-vP); float o=fbm(vP.xz*vec2(.05,.08)+uT*.05); float f=.1+.75*pow(1.-max(0.,v.y),3.);
        gl_FragColor=vec4(voile(mix(vec3(.47,.43,.34)*(.9+.2*o),HORIZON*.97,f+o*.06),vP),1.); }`,
    }));
  }

  // ── Ciel ─────────────────────────────────────────────────────
  ajouter(new SphereGeometry(4000, 32, 20), mat({
    depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: `${GLSL} varying vec3 vD; void main(){ vec3 d=normalize(vD); float h=max(0.,d.y); vec3 c=mix(HORIZON,mix(vec3(.36,.60,.80),vec3(.42,.47,.66),uSoir),pow(smoothstep(0.,.75,h),.62));
      if(d.y>.015){ vec2 p=d.xz/(d.y+.16)*1.5+uT*.004; float n=fbm(p*1.3+fbm(p*2.6)*.6); c=mix(c,mix(vec3(.98,.985,.98),vec3(1.,.70,.52),uSoir),smoothstep(.48,.78,n)*smoothstep(.015,.22,d.y)*.85); }
      float s=max(0.,dot(d,uSoleil)); c+=mix(vec3(1.,.93,.75),vec3(1.,.62,.28),uSoir)*(pow(s,mix(900.,500.,uSoir))*1.2+pow(s,14.)*mix(.13,.30,uSoir)); gl_FragColor=vec4(c,1.); }`,
  }), -10);

  // ── Village et objets ────────────────────────────────────────
  const SOMMET = 'attribute vec3 color; varying vec3 vP,vN,vC; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=mat3(modelMatrix)*normal; vC=color; gl_Position=projectionMatrix*viewMatrix*p; }';
  ajouter(village(B), mat({
    vertexShader: SOMMET,
    fragmentShader: `${GLSL} uniform sampler2D uSol; uniform float uDemi; varying vec3 vP,vN,vC; void main(){ vec3 n=normalize(vN); float l=.55+.5*max(0.,dot(n,uSoleil)); vec3 c;
      if(vC.r>.5) c=mix(texture2D(uSol,(vP.xz+uDemi)/(2.*uDemi)).rgb,vec3(.66,.45,.34),.25)*1.1; else c=mix(vec3(.84,.78,.66),vec3(.74,.68,.58),fract(vC.g*7.3))*(.93+.07*bruit(vP.xz*.6));
      gl_FragColor=vec4(voile(c*l*1.05,vP),1.); }`,
  }));
  const matObjet = mat({ vertexShader: SOMMET, fragmentShader: `${GLSL} varying vec3 vP,vN,vC; void main(){ if(uMiroir>.5&&vP.y<uLac) discard; vec3 n=normalize(vN); gl_FragColor=vec4(voile(vC*(.90+.2*bruit(vP.xz*3.1+vP.y*5.))*(.52+.55*max(0.,dot(n,uSoleil))+.12*n.y),vP),1.); }` });
  const formes = new Map(), forme = (nom, ...o) => { const c = nom + o.join(); if (!formes.has(c)) formes.set(c, (OBJETS[nom] || LIEU[nom])(...o)); return formes.get(c); };
  /** Pose un objet ; cap = angle au sol, 0 vers l'est, sens horaire. */
  const poser = (g, x, y, z, cap, k = 1) => { const o = new Mesh(g, matObjet); o.position.set(x, y, z); o.rotation.y = -cap; o.scale.setScalar(k); scene.add(o); return o; };

  // Les chemins, en courbe douce : un point tous les deux mètres environ
  const courbe = (P, boucle) => {
    const n = P.length, q = i => boucle ? P[(i + n) % n] : P[borne(i, 0, n - 1)], pts = [];
    for (let i = 0; i < (boucle ? n : n - 1); i++) { const a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), pas = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2); for (let j = 0; j < pas; j++) { const t = j / pas; pts.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } }
    pts.push(boucle ? pts[0] : P[n - 1]);
    const travers = pts.map((_, i) => { const a = i ? pts[i - 1] : pts[boucle ? pts.length - 2 : 0], b = i < pts.length - 1 ? pts[i + 1] : pts[boucle ? 1 : i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    return { pts, decale: d => pts.map(([x, z], i) => [x + travers[i][0] * d, z + travers[i][1] * d]) };
  };
  const tour = courbe(CHEMIN, true), acces = courbe(ACCES), rampe = courbe(RAMPE), versPostes = courbe(CHEMIN_9_10), chemins = [tour, acces, rampe, versPostes], pistes = chemins.flatMap(c => c.pts);
  const auChemin = (x, z) => { let d = 1e9; for (const [a, b] of pistes) { const e = (a - x) ** 2 + (b - z) ** 2; if (e < d) d = e; } return Math.sqrt(d); };

  // ── Arbres : trois niveaux de détail selon la distance ───────
  const al = hasard(5);
  // Ce qui est dégagé aujourd'hui (accueil, mise à l'eau, parking), même si le relevé y voyait un arbre
  const vides = [[...Object.values(enAccueil(3, -1)), 9], [...Object.values(enAccueil(18, -1)), 5.5], [...Object.values(enAccueil(11, 9)), 4.6], [...Object.values(enAccueil(11, -10)), 9], [...Object.values(enAccueil(-9, -6)), 6], [ACCUEIL.sanitaires.x, ACCUEIL.sanitaires.z, 5.2], [-367, -50, 9], [-376, -50, 6], [-388, -45, 5], ...ACCUEIL.saules.map(q => [q[0], q[1], 6]), [-410, -101, 9], [-397, -103, 4.5], [-390, -104.5, 4], [-406, 1, 4], [-408, -9, 6], [-397, 111.5, 3], [-405, 111, 3]];
  {
    const garde = A.x.map((x, i) => { const z = A.z[i]; return auChemin(x, z) > 2.3 && !vides.some(([a, b, r]) => Math.hypot(x - a, z - b) < r); });
    for (const k of Object.keys(A)) A[k] = A[k].filter((_, i) => garde[i]);
  }
  {   // le laser ne voit que les cimes : quelques buissons sous les arbres des berges
    const libres = vides.map(([x, z, r]) => [{ x, z }, r + 2]);
    for (let i = 0, n = A.x.length; i < n; i++) {
      if (A.x[i] < px0 || A.x[i] > px1 || A.z[i] < pz0 || A.z[i] > pz1 || A.h[i] < 7) continue;
      const rive = A.y[i] < T.lac + 4.5; for (let e = 0; e < (rive ? 4 : 1); e++) {
        const a = al() * 6.28, d = 2 + al() * 5, x = A.x[i] + Math.cos(a) * d, z = A.z[i] + Math.sin(a) * d, y = sol(x, z);
        if (al() < .3 || y < T.lac + .1 || auChemin(x, z) < 3.4 || libres.some(([c, m]) => Math.hypot(c.x - x, c.z - z) < m)) continue;
        const h = 1.4 + al() * al() * 4.5 + (rive ? 1 : 0); A.x.push(x); A.z.push(z); A.y.push(y - .2); A.h.push(h); A.r.push(1.1 + h * .42); A.c.push(A.c[i]);
      }
    }
  }
  const nLibre = A.x.length, planter = (x, z, h, r, c) => { A.x.push(x); A.z.push(z); A.y.push(sol(x, z)); A.h.push(h); A.r.push(r); A.c.push(c); };
  planter(ACCUEIL.arbre.x, ACCUEIL.arbre.z, 22, 5.6, '535d48');
  const nA = A.x.length, arbres = new Float32Array(nA * 11);
  for (let i = 0; i < nA; i++) {
    const h = A.h[i], c = [0, 2, 4].map(k => parseInt(A.c[i].slice(k, k + 2), 16) / 255), l = c[0] * .3 + c[1] * .59 + c[2] * .11 || .1, v = .42 + al() * .16, gris = .62;
    // la photo est sombre : on garde la nuance de chaque arbre, pas son ombre
    const t = c.map((q, k) => (q / l * (1 - gris) + [.90, 1.10, .54][k] * gris) * v);
    const g = i < nLibre ? 1 : 0, x = A.x[i] + (al() - .5) * g, z = A.z[i] + (al() - .5) * g;
    arbres.set([x, Math.min(A.y[i], sol(x, z)) - .2, z, al() * 6.28, Math.min(A.r[i], h * (h > 10 ? .31 : .55)), h, h < 6 ? -.05 : i >= nLibre ? .4 : borne(.06 + al() * .15, 0, 4 / h + .08), al(), ...t], i * 11);
  }
  const feuilles = { value: textureFeuillage() }, uGene = { value: 0 };
  const matArbre = mat({
    uniforms: { uFeuilles: feuilles, uGene },
    vertexShader: `uniform float uT,uGene; attribute vec2 aUv; attribute float genre; attribute vec3 ecart; attribute vec4 iPos,iDim; attribute vec3 iCol; varying vec2 vU; varying float vG,vY,vA; varying vec3 vN,vP,vC;
      void main(){ float s=sin(iPos.w),c=cos(iPos.w); mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c); float y=position.y; if(genre>1.5) y=mix(iDim.z,1.,(y-.1)/.9); else if(genre>.5) y=mix(iDim.z,.97,(y-.255)/.69);
        float an=atan(position.z,position.x), sd=iDim.w*40., bo=genre<.5?1.:1.+.20*sin(an*2.+sd)+.13*sin(an*3.-sd*1.7+y*6.)+.12*sin(y*13.+sd*2.3); if(genre>.5) y+=.05*sin(an*3.+sd*1.3)*(1.-y*.5);
        vec3 p=iPos.xyz+R*vec3(position.x*iDim.x*bo,y*iDim.y,position.z*iDim.x*bo), e=R*ecart*iDim.x; vY=clamp((y-iDim.z)/(1.-iDim.z),0.,1.);
        if(genre>.5&&genre<1.5){ if(distance(p,cameraPosition)<uGene) e*=0.; e+=vec3(sin(uT*1.1+p.x*.3+p.y*.4),.4*sin(uT*1.7+p.z*.5),cos(uT*.9+p.z*.3))*.05*vY; }
        vP=p+e; vU=aUv; vG=genre; vN=R*normal; vC=iCol; vA=fract(iDim.w*7.+dot(position,vec3(3.1,5.7,2.3))); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${GLSL} uniform sampler2D uFeuilles; varying vec2 vU; varying float vG,vY,vA; varying vec3 vN,vP,vC;
      void main(){ if(uMiroir>.5&&vP.y<uLac) discard; vec3 c; float l=.5+.5*dot(normalize(vN),uSoleil);
        if(vG<.5){ c=vec3(.46,.41,.35)*(.55+.5*l)*(.7+.6*bruit(vec2(vU.x*4.,vU.y*60.))); }
        else if(vG<1.5){ vec4 t=texture2D(uFeuilles,vU*.5+.5); if(t.a<.4||abs(dot(normalize(cross(dFdx(vP),dFdy(vP))),normalize(cameraPosition-vP)))<.2) discard;      // ni les bouquets vus par la tranche
           c=vC*(.66+.62*l)*(.62+.5*vY)*(.62+.6*t.r)*(.84+.32*vA); }
        else { vec2 q=vP.xz*.9+vec2(vP.y*.8,-vP.y*.9); float n=bruit(q*.8)*.6+bruit(q*2.1)*.4; c=vC*(.60+.66*l)*(.52+.56*vY)*(.60+.75*n); }
        gl_FragColor=vec4(voile(c,vP),1.); }`,
  });
  const instancier = (forme, n, champs) => {
    const g = new InstancedBufferGeometry();
    forme.attributs.forEach(([t, k], nom) => g.setAttribute(nom === 'uv' ? 'aUv' : nom, new BufferAttribute(new Float32Array(t), k)));
    g.setIndex(forme.index); for (const [nom, k] of champs) { const a = new InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(DynamicDrawUsage); g.setAttribute(nom, a); }
    g.instanceCount = 0; return g;
  };
  const CHAMPS = [['iPos', 4], ['iDim', 4], ['iCol', 3]], PORTEE = tactile ? [55, 250] : [80, 300];
  const niveaux = [arbreFeuillu(tactile ? 230 : 330, tactile ? .25 : .215, 8), arbreFeuillu(60, .42, 0), arbreLointain()].map((f, i) => ajouter(instancier(f, i < 2 ? 900 : nA, CHAMPS), matArbre).geometry);
  const trie = new Vector3(1e9, 0, 0); 
  function trierArbres(force) {
    const P = cam.position; if (!force && trie.distanceTo(P) < (P.y < 40 ? 1.5 : 12)) return;
    trie.copy(P); const n = [0, 0, 0];
    for (let i = 0, k = 0; i < nA; i++, k += 11) {
      const d = Math.hypot(arbres[k] - P.x, (arbres[k + 1] + arbres[k + 5] * .5 - P.y), arbres[k + 2] - P.z);
      if (P.y < 14 && Math.hypot(arbres[k] - P.x, arbres[k + 2] - P.z) < 2.8) continue;      // jamais un tronc dans les yeux
      let q = d < PORTEE[0] ? 0 : d < PORTEE[1] ? 1 : 2; if (q < 2 && n[q] >= 900) q = 2;
      const g = niveaux[q].attributes, j = n[q]++; g.iPos.array.set(arbres.subarray(k, k + 4), j * 4); g.iDim.array.set(arbres.subarray(k + 4, k + 8), j * 4); g.iCol.array.set(arbres.subarray(k + 8, k + 11), j * 3);
    }
    niveaux.forEach((g, q) => { g.instanceCount = n[q]; for (const [c, k] of CHAMPS) { const a = g.attributes[c]; a.clearUpdateRanges(); a.addUpdateRange(0, n[q] * k); a.needsUpdate = true; } });
  }

  // ── Accueil ──────────────────────────────────────────────────
  const auSol = (nom, x, z, cap, ...o) => poser(forme(nom, ...o), x, sol(x, z), z, cap);
  {
    const { cap, lac, passerelle: w } = ACCUEIL, en = (u, n) => { const q = enAccueil(u, n); return [q.x, q.z]; }, h0 = sol(...en(0, 0));
    for (const [nom, u, n, a, ...o] of ACCUEIL.objets) auSol(nom, ...en(u, n), cap + a, ...o);
    for (const [pays, u] of ACCUEIL.drapeaux) { const [x, z] = en(u, -2.1), o = poser(forme('drapeau', pays), x, h0 + 1.75, z, cap + Math.PI * .5 - .5); o.rotation.z = -.16; }
    {   // l'étal des cartes cadeaux et son enseigne
      const b = ACCUEIL.boutique, [x, z] = en(b.u, b.n), o = auSol('boutique', x, z, cap + b.cap), c = document.createElement('canvas'); c.width = 1024; c.height = 176; const q = c.getContext('2d');
      const peindre = () => { q.fillStyle = '#b4501e'; q.fillRect(0, 0, 1024, 176); q.fillStyle = '#fff4e6'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 104px Fraunces, Georgia, serif'; q.fillText('Cartes cadeaux', 512, 94, 960); }; peindre();
      const t = new CanvasTexture(c); t.anisotropy = 8; if (document.fonts) document.fonts.load('700 104px Fraunces').then(() => { peindre(); t.needsUpdate = true; }).catch(() => {}); const s = new Mesh(new PlaneGeometry(2.3, .395), mat({ uniforms: { uTexte: { value: t } }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', fragmentShader: `${GLSL} uniform sampler2D uTexte; varying vec2 vU; varying vec3 vP; void main(){ gl_FragColor=vec4(voile(texture2D(uTexte,vU).rgb,vP),1.); }` })); s.position.set(0, .46, .342); o.add(s);
    }
    auSol('sanitaires', ACCUEIL.sanitaires.x, ACCUEIL.sanitaires.z, ACCUEIL.sanitaires.cap); auSol('tronc', ACCUEIL.arbre.x, ACCUEIL.arbre.z, 0, .62, 9, .03, .5);
    for (const [x, z, h, g] of ACCUEIL.saules) auSol('saule', x, z, g, h, g);
    const [px, pz] = en(w.u, w.n), hp = sol(px, pz); poser(forme('passerelle', w.longueur, hp - T.lac - .42), px, hp, pz, lac);
    poser(forme('portique'), en(20.5, 15.7)[0], T.lac + .39, en(20.5, 15.7)[1], cap); poser(forme('eolienne'), en(12.7, 25)[0], T.lac + .39, en(12.7, 25)[1], 0);
    // les deux pontons flottants, en T : on arrive par la passerelle, les bateaux sont de chaque côté du second
    for (const [u, n, L, a] of [[16.5, 15.8, 16.5, 0], [12.7, 20.7, 9.5, Math.PI / 2]]) { const [x, z] = en(u, n); poser(forme('pontonFlottant', L), x, T.lac + (a ? -.004 : 0), z, cap + a); }
    { const [x, z] = en(21.6, 19); poser(forme('canoe'), x, T.lac, z, lac + .1); }
    // garde-corps en rondins au bord de la terrasse, ouvert devant la passerelle
    const m = maille(), brin = hasard(31), R = [.66, .56, .43];
    for (const [a, b] of [[-15, w.u - .75], [w.u + .75, 25]]) { const n = Math.round((b - a) / 2.3); let avant = null; for (let i = 0; i <= n; i++) { const [x, z] = en(a + (b - a) * i / n, 3.3 + brin() * .15), y = sol(x, z), pt = [x, y, z]; m.tige([x, y - .3, z], [x, y + 1.05, z], .06, .05, R, 6); if (avant) for (const e of [.5, 1]) m.tige([avant[0], avant[1] + e + (brin() - .5) * .1, avant[2]], [x, y + e + (brin() - .5) * .1, z], .045, .035, R.map(v => v * (.9 + brin() * .15)), 5); avant = pt; } }
    ajouter(m.finir(), matObjet);
  }
  {   // terre des chemins, gravier de l'accueil
    const g = masque.getContext('2d'), X = x => (x - px0) * 2, Z = z => (z - pz0) * 2; g.fillStyle = '#000'; g.fillRect(0, 0, masque.width, masque.height); g.globalCompositeOperation = 'lighter';
    const tache = (x, z, r, c, force = 1) => { const d = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * 2); d.addColorStop(0, `rgba(${c},${force})`); d.addColorStop(.6, `rgba(${c},${force * .8})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(X(x - r), Z(z - r), r * 4, r * 4); };
    const trait = (pts, l, c) => { g.beginPath(); pts.forEach(([x, z]) => g.lineTo(X(x), Z(z))); g.lineWidth = l * 2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.stroke(); };
    const R = '255,0,0', V = '0,255,0', B = '0,0,255';
    for (const [x, z, r] of [[-367, -50, 13], [-352, -40, 11], [-376, -54, 11], [-390, -50, 11], [-355, -56, 10], [-370, -66, 9]]) tache(x, z, r * 1.3, B);
    trait(ACCUEIL.chemin, 2.9, 'rgb(0,235,0)'); const boite = (u0, n0, u1, n1) => { g.beginPath(); for (const [u, n] of [[u0, n0], [u1, n0], [u1, n1], [u0, n1]]) { const q = enAccueil(u, n); g.lineTo(X(q.x), Z(q.z)); } g.closePath(); g.fillStyle = `rgb(${V})`; g.fill(); }; boite(-6, -2.1, 13.5, 3.2); boite(5.6, -3.4, 14, -2);
    for (const [x, z, r] of [[-374, -60, 6], [-384, -46, 7], [-357, -46, 7]]) tache(x, z, r, R, .5);
    // la cale : la clairière
    tache(-410, -99, 11, R, .8); tache(-411, -103, 13, B);
    // parking et rampe en gravier, chemins de terre à deux ornières avec leur bande d'herbe
    g.beginPath(); ENTREE.parking.forEach(([x, z]) => g.lineTo(X(x), Z(z))); g.closePath(); g.fillStyle = `rgb(${V})`; g.fill();
    const ornieres = (c, l, terre, herbe) => { trait(c.pts, l, `rgb(0,0,${herbe})`); for (const d of [-.85, .85]) trait(c.decale(d), .95, terre); };
    ornieres(tour, 6, 'rgb(210,0,0)', 170); ornieres(versPostes, 5, 'rgb(190,0,0)', 150); ornieres(acces, 4.5, 'rgb(90,190,0)', 150); trait(rampe.pts, 4.2, 'rgb(60,200,120)');
    texMasque.needsUpdate = true;
  }
  for (const [nom, x, z, cap, ...o] of ENTREE.objets) auSol(nom, x, z, cap, ...o);
  {   // vu du ciel, les chemins se devinent sous les arbres : un trait clair les souligne et s'efface quand on s'approche
    const p = [], ix = []; for (const c of chemins) { const a = c.decale(-1.9), b = c.decale(1.9); a.forEach(([x, z], i) => { const k = p.length / 3, y = sol(...c.pts[i]) + .6; p.push(x, y, z, b[i][0], y, b[i][1]); if (i < a.length - 1) ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix);
    ajouter(g, mat({ transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `${GLSL} varying vec3 vP; void main(){ float a=.8*smoothstep(130.,330.,distance(vP,cameraPosition))*smoothstep(25.,80.,cameraPosition.y-uLac); if(uMiroir>.5||a<.01) discard; gl_FragColor=vec4(.96,.87,.66,a); }` }), 6);
  }

  // Herbe et joncs autour de l'accueil et sur la berge du coin sauvage
  {
    const l = [], a0 = enAccueil(11, 6);
    for (const [cx, cz, R, nb] of [[a0.x, a0.z, 34, 2600], [-462, -205, 45, 2600]]) for (let i = 0; i < (tactile ? nb * .45 : nb); i++) {
      const a = al() * 6.28, r = Math.sqrt(al()) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = sol(x, z), eau = y - T.lac, ex = x - enAccueil(0, 0).x, ez = z - enAccueil(0, 0).z, u = ex * Math.cos(ACCUEIL.cap) + ez * Math.sin(ACCUEIL.cap), n = ex * Math.sin(ACCUEIL.cap) - ez * Math.cos(ACCUEIL.cap);
      if (eau < -.25 || auChemin(x, z) < 1.5 || (cx === a0.x && ((u > 10 && u < 12.6) || (y > 5.5 && u > -7 && u < 15) || (n > 14.2 && n < 17.4 && u > 7.8 && u < 25.2) || (n > 16 && u > 6 && u < 19.5)))) continue;
      const jonc = eau < .7 && al() < .75; l.push([x, y - .03, z, al() * 6.28, jonc ? .8 + al() * .7 : .16 + al() * .26, jonc ? 1 : al() * .6]);
    }
    const g = instancier(touffe(), l.length, [['iPos', 4], ['iDim', 2]]); l.forEach((t, i) => { g.attributes.iPos.array.set(t.slice(0, 4), i * 4); g.attributes.iDim.array.set(t.slice(4), i * 2); }); g.instanceCount = l.length;
    ajouter(g, mat({
      vertexShader: `uniform float uT; attribute vec2 aUv,iDim; attribute vec4 iPos; varying vec3 vP; varying float vY,vJ; void main(){ float s=sin(iPos.w),c=cos(iPos.w); vec3 p=position; p.xz=mat2(c,-s,s,c)*p.xz; float loin=distance(iPos.xyz,cameraPosition);
        p*=vec3(mix(1.,.6,iDim.y),1.,mix(1.,.6,iDim.y))*iDim.x*step(loin,140.); p.x+=sin(uT*1.4+iPos.x)*.05*aUv.y*iDim.x; vP=iPos.xyz+p; vY=aUv.y; vJ=iDim.y; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `${GLSL} varying vec3 vP; varying float vY,vJ; void main(){ if(uMiroir>.5&&vP.y<uLac) discard; vec3 c=mix(vec3(.36,.43,.17),vec3(.33,.47,.20),vJ)*(.5+.75*vY)*(.85+.3*bruit(vP.xz*.7)); gl_FragColor=vec4(voile(c,vP),1.); }`,
    }));
  }

  // ── Rendu ────────────────────────────────────────────────────
  let miroirPerime = true;
  function dimensionner() { const t = rendu.getDrawingBufferSize(uEau.uEcran.value), k = Math.min(.5, 900 / t.x); cible.setSize(Math.round(t.x * k), Math.round(t.y * k)); miroirPerime = true; }
  const S = new Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * T.lac, 0, 0, 1, 0, 0, 0, 0, 1); miroir.matrixAutoUpdate = miroir.matrixWorldAutoUpdate = false;
  const camAvant = new Matrix4(), projAvant = new Matrix4();
  function reflet(vivant) {      // vivant : quelque chose bouge dans l'image
    cam.updateMatrixWorld(); if (!vivant && !miroirPerime && camAvant.equals(cam.matrixWorld) && projAvant.equals(cam.projectionMatrix)) return;
    camAvant.copy(cam.matrixWorld); projAvant.copy(cam.projectionMatrix); miroirPerime = false;
    miroir.matrixWorld.multiplyMatrices(S, cam.matrixWorld); miroir.matrixWorldInverse.copy(miroir.matrixWorld).invert(); miroir.projectionMatrix.copy(cam.projectionMatrix); miroir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uMiroir.value = 1; maillageLac.visible = false; rendu.setRenderTarget(cible); rendu.render(scene, miroir); rendu.setRenderTarget(null); maillageLac.visible = true; U.uMiroir.value = 0;
  }
  function alleger() { PORTEE[0] *= .6; PORTEE[1] *= .55; trierArbres(true); }
  return { T, U, scene, mat, ajouter, matObjet, sol, uGene, trierArbres, reflet, dimensionner, alleger };
}
