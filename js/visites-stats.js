// Onglet « Visites du site » de la page Gestion.
// Lit les compteurs journaliers écrits par js/visites.js (collection visites,
// un document par jour AAAA-MM-JJ), sur le modèle du site du lac de Podensac.
window.VisitesBF = (function () {
  const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

  const PAGES = {
    accueil: '🏠 Accueil (tarifs, réservation)', balade_3d: '🎬 Balade en 3D', carte_cadeau: '🎁 Carte cadeau', evjf_evg_bordeaux: '🎉 EVJF / EVG', repas_entreprise_seminaire_bordeaux: '💼 Repas d\'entreprise, séminaire',
    sortie_ce_cse_comite_entreprise_gironde: '🏢 Sortie CE / CSE', anniversaire_sortie_entre_amis_gironde: '🎂 Anniversaire, sortie entre amis',
    diner_sur_l_eau_bordeaux: '🌅 Dîner sur l\'eau', activite_insolite_bordeaux_gironde: '✨ Activité insolite', reglement: '📜 Règlement',
    cgv: '📄 Conditions générales de vente', confidentialite: '🔒 Confidentialité', page_404: '⚠️ Page introuvable (404)',
  };
  const SOURCES = { direct: '🔗 Accès direct / favori / QR code', recherche: '🔎 Moteurs de recherche', reseaux: '📱 Réseaux sociaux', sites: '🌐 Autres sites', ia: '🤖 Assistants IA (ChatGPT…)', email: '📧 E-mail', flyers: '🗞️ Flyers / affiches', campagne: '📣 Campagnes' };
  const REFS = { direct: 'Direct', google: 'Google', bing: 'Bing', qwant: 'Qwant', duckduckgo: 'DuckDuckGo', ecosia: 'Ecosia', yahoo: 'Yahoo', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', whatsapp: 'WhatsApp', x: 'X (Twitter)', pinterest: 'Pinterest', snapchat: 'Snapchat', linkedin: 'LinkedIn', assistants_ia: 'ChatGPT, Gemini, Perplexity…', lac_de_podensac: 'Site du lac de Podensac' };
  const APPAREILS = { mobile: '📱 Mobile', ordinateur: '💻 Ordinateur', tablette: '📲 Tablette' };
  const SYSTEMES = { android: 'Android', ios: 'iPhone / iPad', windows: 'Windows', macos: 'Mac', linux: 'Linux', autre: 'Autre' };
  const NAVIGATEURS = { chrome: 'Chrome', safari: 'Safari', samsung: 'Samsung Internet', firefox: 'Firefox', edge: 'Edge', opera: 'Opera', appli_facebook_instagram: 'Appli Facebook / Instagram', autre: 'Autre' };
  const LANGUES = { fr: '🇫🇷 Français', en: '🇬🇧 Anglais', es: '🇪🇸 Espagnol', de: '🇩🇪 Allemand', nl: '🇳🇱 Néerlandais', it: '🇮🇹 Italien', pt: '🇵🇹 Portugais' };
  const PAYS = { france: '🇫🇷 France', belgique: '🇧🇪 Belgique', suisse: '🇨🇭 Suisse', luxembourg: '🇱🇺 Luxembourg', monaco: '🇲🇨 Monaco', royaume_uni: '🇬🇧 Royaume-Uni', irlande: '🇮🇪 Irlande', espagne: '🇪🇸 Espagne', portugal: '🇵🇹 Portugal', allemagne: '🇩🇪 Allemagne', pays_bas: '🇳🇱 Pays-Bas', italie: '🇮🇹 Italie', canada: '🇨🇦 Canada', etats_unis: '🇺🇸 États-Unis', outre_mer: '🏝️ Outre-mer', europe: '🇪🇺 Autre pays d\'Europe', america: '🌎 Amériques', africa: '🌍 Afrique', asia: '🌏 Asie', australia: '🌏 Océanie', inconnu: 'Inconnu', utc: 'Inconnu (heure UTC)' };
  const FORMULES = { petit_dej: 'Petit déjeuner', midi: 'Déjeuner', apres_midi: 'Apéro', soiree: 'Soirée', demi_matin: 'Demi-journée matin', demi_soir: 'Demi-journée soir', journee: 'Journée' };
  const ACTIONS = {
    reservation_envoyee: '✅ Demande de réservation envoyée', carte_cadeau_envoyee: '🎁 Demande de carte cadeau envoyée', debut_carte_cadeau_form: '🎁 Formulaire carte cadeau commencé', debut_balade_3d: '🎬 Balade en 3D lancée', debut_boat_booking_form: '📝 Formulaire de réservation commencé',
    clic_reserver: '👉 Clic sur « Réserver »', clic_telephone: '📞 Clic sur le téléphone', clic_email: '📧 Clic sur l\'e-mail',
    clic_sms_whatsapp: '💬 Clic SMS / WhatsApp', clic_itineraire: '🗺️ Clic itinéraire / carte', clic_reseaux_sociaux: '📱 Clic vers les réseaux sociaux',
  };

  let docs = null;          // { 'AAAA-MM-JJ': data }
  let erreur = null;
  let periode = 30;         // jours (0 = tout)
  let pas = 'jour';         // jour | semaine | mois

  const el = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0');
  const isoOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const deIso = s => new Date(s + 'T12:00:00');
  const nb = n => Math.round(n || 0).toLocaleString('fr-FR');
  const dec = n => (n || 0).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const libelle = (map, k) => map[k] || (k.startsWith('formule_') ? '🍽️ Formule demandée : ' + (FORMULES[k.slice(8)] || k.slice(8)) : String(k).replace(/_/g, map === REFS ? '.' : ' '));
  const fmtJ = s => `${parseInt(s.slice(8))} ${MOIS[parseInt(s.slice(5, 7)) - 1]}`;

  function jours(fin, n) {
    const out = [], d = deIso(fin);
    for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push(isoOf(x)); }
    return out;
  }

  function cumul(liste) {
    const t = { pv: 0, visites: 0, nouveaux: 0, multi: 0 };
    const maps = ['pages', 'entrees', 'heures', 'sources', 'referents', 'appareils', 'systemes', 'navigateurs', 'langues', 'pays', 'actions'];
    maps.forEach(m => { t[m] = {}; });
    liste.forEach(j => {
      const d = docs[j];
      if (!d) return;
      ['pv', 'visites', 'nouveaux', 'multi'].forEach(k => { t[k] += Number(d[k]) || 0; });
      maps.forEach(m => Object.entries(d[m] || {}).forEach(([k, v]) => { t[m][k] = (t[m][k] || 0) + (Number(v) || 0); }));
    });
    return t;
  }

  // Barres horizontales (mêmes styles que l'onglet Statistiques)
  function barres(lignes, vide) {
    const max = Math.max(1, ...lignes.map(l => l.valeur));
    if (!lignes.some(l => l.valeur)) return `<p class="viz-vide">${vide || 'Pas encore de données sur cette période.'}</p>`;
    return lignes.map(l => `<div class="hb" title="${esc(l.libelle)} : ${nb(l.valeur)}">
      <span class="hb__lib">${esc(l.libelle)}</span><span class="hb__val">${l.texte || nb(l.valeur)}${l.sous ? `<small>${esc(l.sous)}</small>` : ''}</span>
      <span class="hb__piste"><i style="width:${l.valeur / max * 100}%"></i></span></div>`).join('');
  }
  function repartition(obj, map, limite) {
    const total = Object.values(obj).reduce((s, v) => s + v, 0);
    return barres(Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, limite || 10)
      .map(([k, v]) => ({ libelle: libelle(map, k), valeur: v, sous: pct(v, total) + ' %' })));
  }
  function evol(cur, prev, inverse) {
    if (!prev) return '';
    const e = Math.round((cur - prev) / prev * 100);
    const bon = inverse ? e <= 0 : e >= 0;
    return `<em class="${bon ? 'up' : 'down'}">${e >= 0 ? '▲ +' : '▼ '}${e} % vs période précédente</em>`;
  }
  const kpi = (val, lib, extra, aide, cls) => `<div class="kpi kpi--petit ${cls || 'kpi--eau'}" ${aide ? `title="${esc(aide)}"` : ''}><strong>${val}</strong><span>${lib}</span>${extra || ''}</div>`;

  function charger(force) {
    if (docs !== null && !force) { rendre(); return; }
    const box = el('v-contenu');
    if (docs === null) box.innerHTML = '<p class="viz-vide">Chargement des visites…</p>';
    const depuis = new Date(); depuis.setDate(depuis.getDate() - 800);
    db.collection('visites').where(firebase.firestore.FieldPath.documentId(), '>=', isoOf(depuis)).get().then(snap => {
      docs = {};
      snap.docs.forEach(d => { docs[d.id] = d.data(); });
      erreur = null;
      rendre();
    }).catch(err => {
      console.error('[Visites]', err);
      erreur = err.message || String(err);
      docs = {};
      rendre();
    });
  }

  function rendre() {
    const box = el('v-contenu');
    if (!box || docs === null) return;
    document.querySelectorAll('#v-periodes button').forEach(b => b.classList.toggle('actif', Number(b.dataset.p) === periode));
    document.querySelectorAll('#v-pas button').forEach(b => b.classList.toggle('actif', b.dataset.pas === pas));

    const premier = Object.keys(docs).sort()[0];
    if (!premier) {
      box.innerHTML = `<div class="viz">
        <h3>📡 Le compteur de visites vient d'être installé</h3>
        <p class="viz-aide">Les visites apparaîtront ici au fur et à mesure. Vos propres visites depuis cet appareil ne sont pas comptées, puisque vous ouvrez la page Gestion dessus.</p>
        ${erreur ? `<p class="viz-note" style="color:var(--danger)">Lecture impossible : ${esc(erreur)}</p>` : ''}
        <p class="viz-note"><b>Une étape à faire une seule fois :</b> pour que le site ait le droit d'enregistrer les visites, il faut publier les nouvelles règles Firebase.
        Console Firebase › Firestore Database › onglet <b>Règles</b> : remplacez tout le texte par celui copié avec ce bouton, puis « Publier ».</p>
        <p style="margin-top:10px"><button class="b b--plein" data-copier-regles>📋 Copier les règles</button></p>
      </div>`;
      return;
    }

    const auj = isoOf(new Date());
    const n = periode || Math.max(1, Math.round((deIso(auj) - deIso(premier)) / 86400000) + 1);
    const liste = jours(auj, n);
    const avant = new Date(deIso(liste[0])); avant.setDate(avant.getDate() - 1);
    const prec = periode ? jours(isoOf(avant), n) : [];
    const t = cumul(liste), p = cumul(prec);
    const partiel = premier > liste[0];

    const rebond = t.visites ? 100 - pct(t.multi, t.visites) : 0;
    const rebondP = p.visites ? 100 - pct(p.multi, p.visites) : 0;
    const ppv = t.visites ? t.pv / t.visites : 0, ppvP = p.visites ? p.pv / p.visites : 0;
    const resa = t.actions.reservation_envoyee || 0, resaP = p.actions.reservation_envoyee || 0;
    const conv = t.visites ? resa / t.visites * 100 : 0, convP = p.visites ? resaP / p.visites * 100 : 0;
    const tel = t.actions.clic_telephone || 0;
    const ajd = (docs[auj] || {}).visites || 0;
    const nbJours = liste.filter(j => j >= premier).length || 1;

    // Courbe des visites : par jour, semaine ou mois
    const groupes = [];
    liste.forEach(j => {
      let cle, lib;
      if (pas === 'mois') { cle = j.slice(0, 7); lib = `${MOIS[parseInt(j.slice(5, 7)) - 1]} ${j.slice(0, 4)}`; }
      else if (pas === 'semaine') { const d = deIso(j); d.setDate(d.getDate() - (d.getDay() + 6) % 7); cle = isoOf(d); lib = `Semaine du ${fmtJ(cle)}`; }
      else { cle = j; lib = `${JOURS[(deIso(j).getDay() + 6) % 7]} ${fmtJ(j)}`; }
      let g = groupes[groupes.length - 1];
      if (!g || g.cle !== cle) { g = { cle, lib, v: 0, pv: 0, r: 0, we: pas === 'jour' && (deIso(j).getDay() % 6 === 0) }; groupes.push(g); }
      const d = docs[j] || {};
      g.v += d.visites || 0; g.pv += d.pv || 0; g.r += (d.actions || {}).reservation_envoyee || 0;
    });
    const maxV = Math.max(1, ...groupes.map(g => g.v));
    const tous = Math.ceil(groupes.length / (window.innerWidth < 600 ? 6 : 12));
    const courbe = `<div class="v-courbe">${groupes.map((g, i) => `
      <div class="v-col" title="${esc(g.lib)} : ${nb(g.v)} visite${g.v > 1 ? 's' : ''}, ${nb(g.pv)} pages vues${g.r ? `, ${g.r} demande${g.r > 1 ? 's' : ''} de réservation` : ''}">
        <span class="v-num">${g.v && groupes.length <= (window.innerWidth < 600 ? 12 : 31) ? nb(g.v) : ''}</span>
        <div class="v-piste"><div class="v-barre${g.we ? ' v-we' : ''}" style="height:${g.v / maxV * 100}%">${g.r ? '<i class="v-resa"></i>' : ''}</div></div>
        <span class="v-x">${i % tous === 0 ? esc(pas === 'mois' ? g.lib.split(' ')[0] : fmtJ(g.cle)) : ''}</span>
      </div>`).join('')}</div>`;

    // Jours de la semaine (moyenne)
    const sJ = Array(7).fill(0), nJ = Array(7).fill(0);
    liste.forEach(j => { if (j < premier) return; const w = (deIso(j).getDay() + 6) % 7; sJ[w] += (docs[j] || {}).visites || 0; nJ[w]++; });
    const moyJ = sJ.map((s, i) => nJ[i] ? s / nJ[i] : 0);
    const joursHtml = barres(moyJ.map((v, i) => ({ libelle: JOURS[i], valeur: v, texte: dec(v), sous: 'visites / jour' })));

    // Heures
    const hrs = Array.from({ length: 24 }, (_, h) => t.heures['h' + p2(h)] || 0);
    const maxH = Math.max(1, ...hrs);
    const heuresHtml = `<div class="v-courbe v-courbe--heures">${hrs.map((v, h) => `
      <div class="v-col" title="${h} h – ${h + 1} h : ${nb(v)} pages vues"><span class="v-num"></span>
        <div class="v-piste"><div class="v-barre" style="height:${v / maxH * 100}%"></div></div>
        <span class="v-x">${h % 3 === 0 ? h + 'h' : ''}</span></div>`).join('')}</div>`;

    // Parcours de réservation
    const parcours = [
      { libelle: '👀 Visites du site', valeur: t.visites },
      { libelle: '👉 Clic sur « Réserver »', valeur: t.actions.clic_reserver || 0 },
      { libelle: '📝 Formulaire de réservation commencé', valeur: t.actions.debut_boat_booking_form || 0 },
      { libelle: '✅ Demande de réservation envoyée', valeur: resa },
    ].map((r, i) => ({ ...r, sous: i ? `${pct(r.valeur, t.visites)} % des visites` : '' }));

    const formules = Object.fromEntries(Object.entries(t.actions).filter(([k]) => k.startsWith('formule_')));
    const actions = Object.fromEntries(Object.entries(t.actions).filter(([k]) => !k.startsWith('formule_')));

    box.innerHTML = `
      ${partiel ? `<p class="viz-note" style="margin-bottom:12px">ℹ️ Le compteur tourne depuis le ${fmtJ(premier)} ${premier.slice(0, 4)} : la période choisie n'est que partiellement couverte${p.visites ? '' : ', et il n\'y a pas encore de période précédente pour comparer'}.</p>` : ''}
      <div class="kpis kpis--visites">
        ${kpi(nb(t.visites), '👥 Visites', evol(t.visites, p.visites), 'Une visite = une personne qui arrive sur le site (elle peut voir plusieurs pages).')}
        ${kpi(dec(t.visites / nbJours), '📅 Visites par jour en moyenne', `<small>Aujourd'hui : ${nb(ajd)}</small>`)}
        ${kpi(nb(t.pv), '📄 Pages vues', evol(t.pv, p.pv))}
        ${kpi(dec(ppv), '📚 Pages par visite', evol(ppv, ppvP))}
        ${kpi(rebond + ' %', '↩️ Taux de rebond', evol(rebond, rebondP, true), 'Part des visites qui repartent après une seule page. Plus c\'est bas, mieux c\'est.', 'kpi--attente')}
        ${kpi(pct(t.nouveaux, t.visites) + ' %', '🆕 Nouveaux visiteurs', `<small>${nb(t.nouveaux)} nouveaux, ${nb(Math.max(0, t.visites - t.nouveaux))} déjà venus</small>`)}
        ${kpi(nb(resa), '✅ Demandes de réservation', evol(resa, resaP), 'Formulaires de réservation envoyés depuis le site.', 'kpi--ok')}
        ${kpi(dec(conv) + ' %', '🎯 Taux de conversion', evol(conv, convP), 'Demandes de réservation ÷ visites. Entre 1 et 3 % est un bon niveau pour une activité de loisirs.', 'kpi--ok')}
        ${kpi(nb(tel), '📞 Clics sur le téléphone', evol(tel, p.actions.clic_telephone || 0), 'Personnes qui ont touché le numéro pour appeler (sur mobile surtout).', 'kpi--orange')}
      </div>
      <div class="viz-grille" style="margin-top:14px">
        <div class="viz large"><h3>📈 Visites par ${pas}</h3><p class="viz-aide">${pas === 'jour' ? 'Week-ends en orange ; un' : 'Un'} point vert = au moins une demande de réservation. Survolez une barre pour le détail.</p>${courbe}</div>
        <div class="viz"><h3>🎯 Parcours de réservation</h3><p class="viz-aide">Combien de visiteurs vont jusqu'à la demande de réservation.</p>${barres(parcours)}</div>
        <div class="viz"><h3>🧭 D'où viennent les visiteurs</h3><p class="viz-aide">Type de source à l'arrivée sur le site.</p>${repartition(t.sources, SOURCES)}</div>
        <div class="viz"><h3>🔗 Sites et réseaux d'origine</h3><p class="viz-aide">Le détail : Google, Instagram, Facebook, autres sites…</p>${repartition(t.referents, REFS, 15)}</div>
        <div class="viz"><h3>📄 Pages les plus vues</h3><p class="viz-aide">Toutes les pages vues pendant les visites.</p>${repartition(t.pages, PAGES, 15)}</div>
        <div class="viz"><h3>🚪 Pages d'arrivée</h3><p class="viz-aide">La première page vue : souvent celle trouvée sur Google ou partagée.</p>${repartition(t.entrees, PAGES, 15)}</div>
        <div class="viz"><h3>🖱️ Actions des visiteurs</h3><p class="viz-aide">Clics sur Réserver, le téléphone, l'itinéraire, les réseaux…</p>${repartition(actions, ACTIONS, 12)}</div>
        <div class="viz"><h3>🍽️ Formules demandées en ligne</h3><p class="viz-aide">Formule choisie dans les demandes envoyées depuis le site.</p>${repartition(formules, ACTIONS)}</div>
        <div class="viz"><h3>🌍 Pays des visiteurs</h3><p class="viz-aide">Déduit du fuseau horaire de l'appareil (sans adresse IP) : approximatif.</p>${repartition(t.pays, PAYS)}</div>
        <div class="viz"><h3>🗣️ Langue des visiteurs</h3><p class="viz-aide">Langue réglée sur leur téléphone ou ordinateur.</p>${repartition(t.langues, LANGUES)}</div>
        <div class="viz"><h3>📱 Appareils</h3><p class="viz-aide">Sur quoi le site est consulté.</p>${repartition(t.appareils, APPAREILS)}<div style="margin-top:10px"></div>${repartition(t.systemes, SYSTEMES)}</div>
        <div class="viz"><h3>🌐 Navigateurs</h3><p class="viz-aide">Utile pour savoir sur quoi tester le site.</p>${repartition(t.navigateurs, NAVIGATEURS)}</div>
        <div class="viz"><h3>📆 Jours de visite</h3><p class="viz-aide">Visites moyennes selon le jour : le bon jour pour publier sur les réseaux.</p>${joursHtml}</div>
        <div class="viz large"><h3>🕐 Heures de visite</h3><p class="viz-aide">Pages vues selon l'heure de la journée.</p>${heuresHtml}</div>
      </div>
      <p class="viz-note" style="margin:14px 0 24px">Mesure anonyme, sans cookie ni bandeau : aucun nom, adresse IP ni identifiant n'est enregistré, seulement des totaux par jour. Le sexe, l'âge et la ville des visiteurs ne peuvent pas être mesurés de cette façon. Vos visites depuis un appareil où vous avez ouvert la page Gestion ne sont pas comptées.
      Astuce : ajoutez <b>?utm_source=flyer</b> (ou instagram, facebook…) aux liens et QR codes que vous diffusez pour savoir lesquels amènent du monde.</p>`;
  }

  async function copierRegles(btn) {
    try {
      const txt = await (await fetch('firestore.rules', { cache: 'no-store' })).text();
      await navigator.clipboard.writeText(txt);
      btn.textContent = '✔ Règles copiées : collez-les dans la console Firebase';
    } catch (e) {
      btn.textContent = 'Copie impossible : ouvrez firestore.rules sur GitHub';
    }
  }

  function brancher() {
    el('v-periodes').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; periode = Number(b.dataset.p); if (periode > 120 && pas === 'jour') pas = 'semaine'; rendre(); });
    el('v-pas').addEventListener('click', e => { const b = e.target.closest('[data-pas]'); if (b) { pas = b.dataset.pas; rendre(); } });
    el('v-rafraichir').addEventListener('click', () => charger(true));
    el('v-contenu').addEventListener('click', e => { const b = e.target.closest('[data-copier-regles]'); if (b) copierRegles(b); });
  }

  return { charger, brancher };
})();
