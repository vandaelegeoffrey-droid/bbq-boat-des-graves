(function () {
  const FORMULES = {
    'petit-dej':  { nom: 'Petit déjeuner',     debut: 9,    fin: 10.5, prix: 70 },
    'midi':       { nom: 'Déjeuner',           debut: 11.5, fin: 14.5, prix: 210 },
    'apres-midi': { nom: 'Apéro',              debut: 15.5, fin: 17.5, prix: 110 },
    'soiree':     { nom: 'Soirée',             debut: 18,   fin: 21,   prix: 210 },
    'demi-matin': { nom: 'Demi-journée matin', debut: 10,   fin: 14,   prix: 270 },
    'demi-soir':  { nom: 'Demi-journée soir',  debut: 16,   fin: 20,   prix: 270 },
    'journee':    { nom: 'Journée',            debut: 9,    fin: 17,   prix: 390 },
  };
  const OPTIONS = {
    'bopt-petit-dej': { nom: 'Matin tranquille', prix: 12 },
    'bopt-pancakes':  { nom: 'Matin pancakes', prix: 16 },
    'bopt-pain-perdu': { nom: 'Matin pain perdu', prix: 18 },
    'bopt-apero-graves': { nom: 'Apéro des Graves', prix: 14 },
    // Ancienne offre, retirée du site le 29/12/2026 : gardée pour les demandes déjà reçues
    'bopt-apero':     { nom: 'Plateau apéro (ancien)', prix: 12, ancien: true },
    'bopt-viande':    { nom: 'Plateau viande', prix: 20 },
    'bopt-burger':    { nom: 'Burger à bord', prix: 18 },
    'bopt-pizza':     { nom: 'Pizza du lac', prix: 16 },
    'bopt-brunch':    { nom: 'Brunch flottant', prix: 30 },
    'bopt-sud-ouest': { nom: 'Grand Sud-Ouest', prix: 29 },
    'bopt-mer':       { nom: 'Plateau de la mer', prix: 32 },
    'bopt-dessert':   { nom: 'Dessert', prix: 8 },
    'bopt-cafe':      { nom: 'Café (thermos 10 tasses)', prix: 15, forfait: true },
    'bopt-roses':     { nom: 'Pétales de rose', prix: 30, forfait: true },
    // Boissons : prix par bouteille, nombre de bouteilles dans reservation.quantites (1 si absent)
    'bopt-graves-rouge': { nom: 'Graves rouge (75 cl)', prix: 16, forfait: true, boisson: true },
    'bopt-graves-blanc': { nom: 'Graves blanc (75 cl)', prix: 16, forfait: true, boisson: true },
    'bopt-lillet-blanc': { nom: 'Lillet blanc (75 cl)', prix: 28, forfait: true, boisson: true },
    'bopt-lillet-rouge': { nom: 'Lillet rouge (75 cl)', prix: 28, forfait: true, boisson: true },
    'bopt-champagne': { nom: 'Champagne (75 cl)', prix: 40, forfait: true, boisson: true },
    'bopt-biere': { nom: 'Bière artisanale (33 cl)', prix: 4, forfait: true, boisson: true },
    'bopt-jus-raisin': { nom: 'Jus de raisin (75 cl)', prix: 7, forfait: true, boisson: true },
    'bopt-eau-gazeuse': { nom: 'Eau gazeuse (1 L)', prix: 3, forfait: true, boisson: true },
  };
  const STATUTS = { pending: 'En attente', confirmed: 'Confirmée', cancelled: 'Annulée' };
  const BATEAUX = { 'Martin Pêcheur': 'Martin-Pêcheur', 'Pic Vert': 'Pic Vert' };
  const DEUX = 'les-deux';
  const nomBateau = (b, defaut = 'Bateau à attribuer') => BATEAUX[b] || (b === DEUX ? 'Les deux bateaux' : defaut);
  const bateauxDe = b => b === DEUX ? Object.keys(BATEAUX) : BATEAUX[b] ? [b] : [];
  const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  const el = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euro = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString('fr-FR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const heure = h => `${Math.floor(h)} h${h % 1 ? ' 30' : ''}`;
  const horaire = r => FORMULES[r.formule] ? `${heure(FORMULES[r.formule].debut)} – ${heure(FORMULES[r.formule].fin)}` : '';
  const nomClient = r => `${r.prenom || ''} ${(r.nom || '').toUpperCase()}`.trim() || 'Sans nom';
  const prix = r => Number(r.totalPrice) || 0;
  const paye = r => Number(r.acompte) || 0;
  const classeBateau = r => r.bateau === 'Martin Pêcheur' ? 'resa--martin' : r.bateau === 'Pic Vert' ? 'resa--pic' : r.bateau === DEUX ? 'resa--deux' : '';

  const auth = firebase.auth();
  let reservations = [];
  let cartes = [];      // demandes de cartes cadeaux : même collection, mais ni date ni bateau
  let lundi = debutSemaine(new Date());
  let moisAffiche = new Date();
  let mode = (() => { try { return localStorage.getItem('vuePlanning') || 'mois'; } catch (_) { return 'mois'; } })();
  let filtreExtra = null;
  let enCours = null;
  let arretEcoute = null;
  let dejaOuvert = false;
  let arretOccupation = null;
  let occupation = null;
  let chargees = false;
  let synchroEnCours = false;

  // Tient à jour la collection publique « occupation » : une entrée (date, bateau, formule, statut)
  // par réservation confirmée ou en attente, sans aucune donnée client. Le formulaire public
  // affiche en rouge les créneaux confirmés et grise ceux qui ont une demande en attente.
  async function synchroniserOccupation() {
    if (!occupation || !chargees || synchroEnCours) return;
    const voulu = new Map();
    reservations.forEach(r => {
      const statut = r.status === 'confirmed' ? 'confirme' : (r.status || 'pending') === 'pending' ? 'attente' : null;
      if (statut && r.date && FORMULES[r.formule]) {
        voulu.set(r.id, { date: r.date, formule: r.formule, bateau: BATEAUX[r.bateau] || r.bateau === DEUX ? r.bateau : 'indifferent', statut });
      }
    });
    const lot = db.batch();
    let n = 0;
    voulu.forEach((v, id) => {
      const o = occupation.get(id);
      if (!o || o.date !== v.date || o.formule !== v.formule || o.bateau !== v.bateau || o.statut !== v.statut) { lot.set(db.collection('occupation').doc(id), v); n++; }
    });
    occupation.forEach((_, id) => { if (!voulu.has(id)) { lot.delete(db.collection('occupation').doc(id)); n++; } });
    if (!n) return;
    synchroEnCours = true;
    try { await lot.commit(); } catch (err) { el('alerte-regles').hidden = false; toast('Mise à jour du planning public impossible : ' + err.message); }
    finally { synchroEnCours = false; }
  }

  function debutSemaine(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }

  function toast(texte) {
    const t = el('toast');
    t.textContent = texte;
    t.classList.add('visible');
    clearTimeout(toast.minuteur);
    toast.minuteur = setTimeout(() => t.classList.remove('visible'), 2600);
  }

  // ── Connexion ──
  el('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    el('login-err').textContent = '';
    try {
      await auth.signInWithEmailAndPassword(el('l-email').value.trim(), el('l-mdp').value);
    } catch (err) {
      el('login-err').textContent = err.code === 'auth/network-request-failed'
        ? 'Connexion impossible. Vérifiez votre accès à Internet.'
        : 'Email ou mot de passe incorrect.';
    }
  });
  el('btn-sortir').addEventListener('click', () => auth.signOut());

  auth.onAuthStateChanged(user => {
    el('login').hidden = !!user;
    el('app').hidden = !user;
    if (arretEcoute) { arretEcoute(); arretEcoute = null; }
    if (arretOccupation) { arretOccupation(); arretOccupation = null; }
    ecouterPartenaires(user);
    if (!user) { reservations = []; cartes = []; occupation = null; return; }
    arretOccupation = db.collection('occupation').onSnapshot(snap => {
      occupation = new Map(snap.docs.map(d => [d.id, d.data()]));
      el('alerte-regles').hidden = true;
      synchroniserOccupation();
    }, err => { console.warn('[Occupation]', err.message); el('alerte-regles').hidden = false; });
    arretEcoute = db.collection('reservations').onSnapshot(snap => {
      const tout = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      reservations = tout.filter(r => !r.carteCadeau);
      cartes = tout.filter(r => r.carteCadeau);
      chargees = true;
      rendre();
      synchroniserOccupation();
      const aOuvrir = new URLSearchParams(location.search).get('edit');
      if (aOuvrir && !dejaOuvert) { dejaOuvert = true; ouvrir(aOuvrir); }
    }, err => toast('Lecture des réservations impossible : ' + err.message));
  });

  // ── Onglets ──
  el('onglets').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) montrer(b.dataset.vue);
  });
  function montrer(vue) {
    document.querySelectorAll('#onglets button').forEach(b => b.classList.toggle('actif', b.dataset.vue === vue));
    ['planning', 'liste', 'cartes', 'stats', 'visites', 'partenaires'].forEach(v => { el('vue-' + v).hidden = v !== vue; });
    if (vue === 'visites') VisitesBF.charger();
  }

  function rendre() { rendrePlanning(); rendreListe(); rendreStats(); rendrePartenaires(); rendreCartes(); }

  // ── Cartes cadeaux ──
  const STATUTS_CARTE = { pending: 'À traiter', confirmed: 'Payée', cancelled: 'Annulée' };
  const cartesOuvertes = new Set();
  function messageCarte(c) {
    const signature = ['', 'Pauline Vandaele', 'Les Barbecues Flottants · Lac de Podensac · 06 98 09 48 89'];
    if (c.status === 'confirmed') return [`Bonjour ${c.prenom || ''},`, '', `Merci, votre paiement est bien reçu. Voici la carte cadeau de ${euro(Number(c.montant) || 0)}${c.pour ? ` pour ${c.pour}` : ''} :`, `Code : ${c.code || ''}`, `Valable ${c.valableJusquau ? `jusqu'au ${deIso(c.valableJusquau).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : '1 an'}`, ...(c.mot ? ['', `« ${c.mot} »${c.de ? ' ' + c.de : ''}`] : []), '', 'Pour l\'utiliser, il suffit de choisir une date sur https://lesbarbecuesflottants.fr/#reservation et d\'indiquer ce code dans « Demandes particulières ».', ...signature].join('\n');
    return [`Bonjour ${c.prenom || ''},`, '', `Merci pour votre demande de carte cadeau de ${euro(Number(c.montant) || 0)}${c.pour ? ` pour ${c.pour}` : ''}.`, '', 'Voici votre lien de paiement sécurisé :', c.lienPaiement || '[lien SumUp à coller]', '', 'La carte est valable 1 an à partir de la date de paiement.', 'Dès réception du paiement, nous vous envoyons la carte et son code par email.', ...signature].join('\n');
  }
  function codeCarte() {      // sans 0, O, 1, I ni L, pour éviter les confusions
    const lettres = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let code;
    do code = 'CADEAU-' + Array.from(crypto.getRandomValues(new Uint32Array(6)), n => lettres[n % lettres.length]).join(''); while (cartes.some(c => c.code === code));
    return code;
  }
  function liensCarte(c, texte) {
    const sujet = c.status === 'confirmed' ? 'Votre carte cadeau Les Barbecues Flottants' : 'Votre demande de carte cadeau, Les Barbecues Flottants';
    return { mail: `mailto:${encodeURIComponent(c.email || '')}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(texte)}`, sms: `sms:${String(c.tel || '').replace(/[^0-9+]/g, '')}?&body=${encodeURIComponent(texte)}` };
  }
  function rendreCartes() {
    const aTraiter = cartes.filter(c => (c.status || 'pending') === 'pending').length;
    el('attente-cartes').hidden = !aTraiter;
    el('attente-cartes').textContent = `🎁 ${aTraiter} demande${aTraiter > 1 ? 's' : ''} de carte cadeau à traiter. Voir →`;
    const quand = c => c.createdAt && c.createdAt.toDate ? c.createdAt.toDate() : null;
    el('c-liste').innerHTML = [...cartes].sort((a, b) => (quand(b) || 0) - (quand(a) || 0)).map(c => {
      const statut = c.status || 'pending', texte = messageCarte(c), liens = liensCarte(c, texte), d = quand(c);
      const infos = [`Demandée par ${nomClient(c)}`, c.tel, c.email, c.occasion && `Occasion : ${c.occasion}`, c.avant && `À recevoir avant le ${deIso(c.avant).toLocaleDateString('fr-FR')}`, c.mot && `Mot sur la carte : « ${c.mot} »`, c.de && `De la part de : ${c.de}`, c.message && `Précisions : ${c.message}`].filter(Boolean).join('\n');
      return `<details class="carte-cadeau" data-carte="${esc(c.id)}"${cartesOuvertes.has(c.id) ? ' open' : ''}>
        <summary><strong>${esc(euro(Number(c.montant) || 0))}</strong><span>Pour ${esc(c.pour || '?')}<small>${esc(nomClient(c))}${d ? ' · ' + d.toLocaleDateString('fr-FR') : ''}</small></span><span class="badge badge--${esc(statut)}">${esc(STATUTS_CARTE[statut] || '')}</span></summary>
        <div class="infos">${esc(infos)}</div>
        ${c.code ? `<p>Code : <code>${esc(c.code)}</code>${c.valableJusquau ? ` · valable jusqu'au ${deIso(c.valableJusquau).toLocaleDateString('fr-FR')}${c.valableJusquau < iso(new Date()) ? ' (expirée)' : ''}` : ''}</p>` : ''}
        ${statut === 'cancelled' ? '' : `<div class="paiement">
          ${statut === 'pending' ? `<label>Lien de paiement SumUp<input type="url" data-lien value="${esc(c.lienPaiement || '')}" placeholder="Collez ici le lien créé dans l'appli SumUp"></label>` : ''}
          <label>Message à envoyer (modifiable)<textarea rows="9" data-texte>${esc(texte)}</textarea></label>
          <div class="paiement__actions"><button type="button" class="b" data-copier>📋 Copier le message</button><a class="b" data-mail href="${esc(liens.mail)}" target="_blank" rel="noopener">✉️ Email</a><a class="b" data-sms href="${esc(liens.sms)}">💬 SMS</a></div>
        </div>`}
        <div class="choix" style="margin-top:12px;">${Object.entries(STATUTS_CARTE).map(([v, n]) => `<button type="button" data-statut="${v}" class="${v === statut ? 'actif' : ''}">${n}</button>`).join('')}</div>
        <button type="button" class="b b--danger" data-supprimer style="margin-top:12px;">🗑 Supprimer</button>
      </details>`;
    }).join('') || '<div class="vide">Aucune demande de carte cadeau pour l\'instant.</div>';
  }
  el('attente-cartes').addEventListener('click', () => montrer('cartes'));
  el('c-liste').addEventListener('toggle', e => { const id = e.target.dataset.carte; if (id) e.target.open ? cartesOuvertes.add(id) : cartesOuvertes.delete(id); }, true);
  const carteDe = e => { const zone = e.target.closest('[data-carte]'); return zone ? { zone, c: cartes.find(x => x.id === zone.dataset.carte) } : {}; };
  el('c-liste').addEventListener('input', e => {
    const { zone, c } = carteDe(e); if (!c) return;
    const texte = zone.querySelector('[data-texte]');
    if (e.target.matches('[data-lien]')) texte.value = messageCarte({ ...c, lienPaiement: e.target.value.trim() });
    const liens = liensCarte(c, texte.value); zone.querySelector('[data-mail]').href = liens.mail; zone.querySelector('[data-sms]').href = liens.sms;
  });
  el('c-liste').addEventListener('change', async e => {
    const { c } = carteDe(e); if (!c || !e.target.matches('[data-lien]')) return;
    try { await db.collection('reservations').doc(c.id).update({ lienPaiement: e.target.value.trim() }); toast('Lien enregistré'); } catch (err) { toast('Enregistrement impossible : ' + err.message); }
  });
  el('c-liste').addEventListener('click', async e => {
    const { zone, c } = carteDe(e); if (!c) return;
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.matches('[data-copier]')) copierTexte(zone.querySelector('[data-texte]').value);
      else if (b.dataset.statut && b.dataset.statut !== (c.status || 'pending')) {
        const maj = { status: b.dataset.statut };
        if (maj.status === 'confirmed' && !c.code) maj.code = codeCarte();
        if (maj.status === 'confirmed' && !c.valableJusquau) { const fin = new Date(); fin.setFullYear(fin.getFullYear() + 1); maj.valableJusquau = iso(fin); }      // valable 1 an à partir du paiement
        await db.collection('reservations').doc(c.id).update(maj); toast(`Carte : ${STATUTS_CARTE[maj.status]}`);
      } else if (b.matches('[data-supprimer]') && confirm(`Supprimer définitivement la carte cadeau de ${euro(Number(c.montant) || 0)} demandée par ${nomClient(c)} ?`)) { await db.collection('reservations').doc(c.id).delete(); toast('Demande supprimée'); }
    } catch (err) { toast('Modification impossible : ' + err.message); }
  });

  // ── Partenaires ──
  let partenaires = [];
  let arretPartenaires = null;
  function ecouterPartenaires(user) {
    if (arretPartenaires) { arretPartenaires(); arretPartenaires = null; }
    if (!user) { partenaires = []; return; }
    arretPartenaires = db.collection('partenaires').onSnapshot(snap => {
      partenaires = snap.docs.map(d => ({ code: d.id, ...d.data() })).sort((a, b) => (a.nom || '').localeCompare(b.nom || '', 'fr'));
      rendrePartenaires();
      if (!el('fond').hidden) calculFiche();
    }, err => toast('Lecture des partenaires impossible : ' + err.message));
  }
  const partenaire = code => partenaires.find(p => p.code === PartenairesRules.normalize(code));

  function rendrePartenaires() {
    const zone = el('p-liste');
    if (!zone) return;
    if (!partenaires.length) { zone.innerHTML = '<p class="vide">Aucun partenaire pour l\'instant.</p>'; return; }
    zone.innerHTML = partenaires.map(p => {
      const resas = reservations.filter(r => PartenairesRules.normalize(r.codePartenaire) === p.code && r.status !== 'cancelled');
      const ca = resas.reduce((s, r) => s + prix(r), 0);
      return `<div class="ligne ligne--partenaire${p.actif === false ? ' ligne--inactif' : ''}">
        <span><strong>${esc(p.nom || p.code)}</strong><small>${esc(p.note || '')}</small></span>
        <span><code>${esc(p.code)}</code><small>${p.type === 'cse' ? 'CSE' : 'Partenaire'} · ${p.actif === false ? 'Désactivé' : 'Actif'}</small></span>
        <span>${resas.length} réservation${resas.length > 1 ? 's' : ''}<small>${euro(ca)}</small></span>
        <span class="ligne__actions">
          <button class="b" data-p-copier="${esc(p.code)}" title="Copier le code">📋</button>
          <button class="b" data-p-actif="${esc(p.code)}">${p.actif === false ? 'Réactiver' : 'Désactiver'}</button>
        </span>
      </div>`;
    }).join('');
  }

  el('p-form').addEventListener('submit', async e => {
    e.preventDefault();
    const code = PartenairesRules.normalize(el('p-code').value);
    const nom = el('p-nom').value.trim();
    if (!code || !nom) return;
    if (partenaires.some(p => p.code === code)) { toast('Ce code existe déjà'); return; }
    try {
      await db.collection('partenaires').doc(code).set({ nom, code, type: el('p-type').value, actif: true, note: el('p-note').value.trim(), createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      el('p-form').reset();
      toast(`Partenaire ajouté : ${code}`);
    } catch (err) { toast('Ajout impossible : ' + err.message); }
  });
  el('p-code').addEventListener('input', () => {
    const propre = PartenairesRules.normalize(el('p-code').value.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    if (propre !== el('p-code').value) el('p-code').value = propre;
  });
  el('p-liste').addEventListener('click', async e => {
    const copier = e.target.closest('[data-p-copier]');
    if (copier) { copierTexte(copier.dataset.pCopier); return; }
    const b = e.target.closest('[data-p-actif]');
    if (!b) return;
    const p = partenaire(b.dataset.pActif);
    try { await db.collection('partenaires').doc(p.code).update({ actif: p.actif === false }); }
    catch (err) { toast('Modification impossible : ' + err.message); }
  });

  async function copierTexte(texte) {
    try { await navigator.clipboard.writeText(texte); toast('Copié'); }
    catch (_) { toast('Copie impossible, sélectionnez le texte à la main'); }
  }

  // Deux réservations actives du même bateau, le même jour, dont les horaires se chevauchent
  function conflits() {
    const ids = new Set();
    const actives = reservations.filter(r => r.status !== 'cancelled' && bateauxDe(r.bateau).length && FORMULES[r.formule]);
    actives.forEach((a, i) => actives.slice(i + 1).forEach(b => {
      if (a.date !== b.date || !bateauxDe(a.bateau).some(x => bateauxDe(b.bateau).includes(x))) return;
      const fa = FORMULES[a.formule], fb = FORMULES[b.formule];
      if (fa.debut < fb.fin && fb.debut < fa.fin) { ids.add(a.id); ids.add(b.id); }
    }));
    return ids;
  }

  // ── Planning ──
  function rendrePlanning() {
    document.querySelectorAll('#bascule-vue button').forEach(b => b.classList.toggle('b--plein', b.dataset.mode === mode));
    el('semaine').classList.toggle('semaine--mois', mode === 'mois');
    if (mode === 'mois') return rendreMois();
    const fin = new Date(lundi); fin.setDate(fin.getDate() + 6);
    el('sem-titre').textContent = `Du ${lundi.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} au ${fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    const enConflit = conflits();
    const auj = iso(new Date());
    let html = '';
    for (let i = 0; i < 7; i++) {
      const d = new Date(lundi); d.setDate(d.getDate() + i);
      const cle = iso(d);
      const duJour = reservations.filter(r => r.date === cle)
        .sort((a, b) => ((FORMULES[a.formule] || {}).debut || 0) - ((FORMULES[b.formule] || {}).debut || 0));
      html += `<div class="jour${cle === auj ? ' jour--auj' : ''}">
        <div class="jour__tete"><span>${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</span><button data-ajout="${cle}" aria-label="Ajouter une réservation ce jour">＋</button></div>
        <div class="jour__corps">${duJour.map(r => `<button class="resa ${classeBateau(r)} resa--${esc(r.status || 'pending')}" data-id="${esc(r.id)}">
          <strong>${esc(horaire(r))}</strong>${esc(nomClient(r))} · ${esc(r.nb || '?')} pers.<br>
          ${esc((FORMULES[r.formule] || {}).nom || r.formule || '')} · ${esc(nomBateau(r.bateau))}
          ${r.status === 'pending' || !r.status ? '<br><span class="badge badge--pending">En attente de validation</span>' : ''}
          ${enConflit.has(r.id) ? '<br><span class="resa__conflit">⚠ Bateau déjà pris sur ce créneau</span>' : ''}
        </button>`).join('') || '<div class="jour__vide">Aucune sortie</div>'}</div>
      </div>`;
    }
    el('semaine').innerHTML = html;
    alerteAttente(auj);
  }

  // Vue mois : toutes les semaines du mois, réservations en format compact
  function rendreMois() {
    const premier = new Date(moisAffiche.getFullYear(), moisAffiche.getMonth(), 1);
    el('sem-titre').textContent = premier.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const debut = debutSemaine(premier);
    const dernier = new Date(premier.getFullYear(), premier.getMonth() + 1, 0);
    const fin = new Date(dernier); fin.setDate(fin.getDate() + (7 - ((dernier.getDay() + 6) % 7) - 1));
    const enConflit = conflits();
    const auj = iso(new Date());
    let html = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(j => `<div class="mois__js">${j}</div>`).join('');
    for (const d = new Date(debut); d <= fin; d.setDate(d.getDate() + 1)) {
      const cle = iso(d);
      const horsMois = d.getMonth() !== premier.getMonth();
      const duJour = reservations.filter(r => r.date === cle && r.status !== 'cancelled')
        .sort((a, b) => ((FORMULES[a.formule] || {}).debut || 0) - ((FORMULES[b.formule] || {}).debut || 0));
      html += `<div class="jour jour--mini${cle === auj ? ' jour--auj' : ''}${horsMois ? ' jour--hors' : ''}">
        <div class="jour__tete"><span>${d.getDate()}</span><button data-ajout="${cle}" aria-label="Ajouter une réservation ce jour">＋</button></div>
        <div class="jour__corps">${duJour.map(r => `<button class="resa resa--mini ${classeBateau(r)} resa--${esc(r.status || 'pending')}" data-id="${esc(r.id)}" title="${esc(((r.status || 'pending') === 'pending' ? 'EN ATTENTE · ' : '') + horaire(r) + ' · ' + nomClient(r) + ' · ' + (r.nb || '?') + ' pers. · ' + nomBateau(r.bateau))}">
          <strong>${esc(heure((FORMULES[r.formule] || {}).debut || 0))}${enConflit.has(r.id) ? ' ⚠' : ''}</strong>${esc(nomClient(r))}
        </button>`).join('')}</div>
      </div>`;
    }
    el('semaine').innerHTML = html;
    alerteAttente(auj);
  }

  function alerteAttente(auj) {
    const attente = reservations.filter(r => (r.status || 'pending') === 'pending' && r.date >= auj);
    el('attente').hidden = !attente.length;
    el('attente').textContent = `${attente.length} demande${attente.length > 1 ? 's' : ''} en attente de confirmation. Voir la liste →`;
  }
  el('semaine').addEventListener('click', e => {
    const ajout = e.target.closest('[data-ajout]');
    const resa = e.target.closest('[data-id]');
    if (ajout) ouvrir(null, ajout.dataset.ajout);
    else if (resa) ouvrir(resa.dataset.id);
  });
  el('attente').addEventListener('click', () => {
    el('f-statut').value = 'pending'; el('f-quand').value = 'avenir'; el('f-rech').value = '';
    filtreExtra = null; rendreListe(); montrer('liste');
  });
  function decaler(pas) {
    if (mode === 'mois') moisAffiche = new Date(moisAffiche.getFullYear(), moisAffiche.getMonth() + pas, 1);
    else lundi.setDate(lundi.getDate() + 7 * pas);
    rendrePlanning();
  }
  el('sem-prec').addEventListener('click', () => decaler(-1));
  el('sem-suiv').addEventListener('click', () => decaler(1));
  el('sem-auj').addEventListener('click', () => { lundi = debutSemaine(new Date()); moisAffiche = new Date(); rendrePlanning(); });
  el('bascule-vue').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    mode = b.dataset.mode;
    try { localStorage.setItem('vuePlanning', mode); } catch (_) {}
    if (mode === 'mois') moisAffiche = new Date(lundi);
    else if (lundi.getMonth() !== moisAffiche.getMonth()) lundi = debutSemaine(new Date(moisAffiche.getFullYear(), moisAffiche.getMonth(), 1));
    rendrePlanning();
  });

  // ── Liste ──
  function rendreListe() {
    const q = el('f-rech').value.trim().toLowerCase();
    const statut = el('f-statut').value;
    const quand = el('f-quand').value;
    const auj = iso(new Date());
    el('f-extra').hidden = !filtreExtra;
    if (filtreExtra) el('f-extra').textContent = filtreExtra.libelle + ' ✕';
    let liste = reservations.filter(r => {
      if (filtreExtra) return filtreExtra.test(r);
      if (statut && (r.status || 'pending') !== statut) return false;
      if (quand === 'avenir' && (r.date || '') < auj) return false;
      if (quand === 'passe' && (r.date || '') >= auj) return false;
      return true;
    });
    if (q) liste = liste.filter(r => [r.prenom, r.nom, r.tel, r.email].join(' ').toLowerCase().includes(q));
    const versPasse = quand === 'passe' && !filtreExtra;
    liste.sort((a, b) => (a.date || '').localeCompare(b.date || '') * (versPasse ? -1 : 1));
    listeAffichee = liste.map(r => r.id);
    el('liste').classList.toggle('liste--selection', modeSelection);
    el('liste').innerHTML = liste.map(r => {
      const reste = prix(r) - paye(r);
      return `<button class="ligne${selection.has(r.id) ? ' ligne--choisie' : ''}" data-id="${esc(r.id)}" ${modeSelection ? `aria-pressed="${selection.has(r.id)}"` : ''}>
        <span><strong>${esc(nomClient(r))}</strong><small>${esc(r.tel || r.email || '')}</small></span>
        <span>${r.date ? esc(deIso(r.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })) : 'Sans date'}<small>${esc((FORMULES[r.formule] || {}).nom || '')} · ${esc(horaire(r))} · ${esc(r.nb || '?')} pers. · ${esc(nomBateau(r.bateau, 'bateau à attribuer'))}</small></span>
        <span><span class="badge badge--${esc(r.status || 'pending')}">${esc(STATUTS[r.status || 'pending'] || '')}</span></span>
        <span class="ligne__prix">${euro(prix(r))}<small>${r.status === 'cancelled' ? '' : reste > 0 ? 'reste ' + euro(reste) : 'soldé'}</small></span>
      </button>`;
    }).join('') || '<div class="vide">Aucune réservation ne correspond.</div>';
  }
  ['f-rech', 'f-statut', 'f-quand'].forEach(id => el(id).addEventListener('input', () => { filtreExtra = null; rendreListe(); }));
  el('f-extra').addEventListener('click', () => { filtreExtra = null; rendreListe(); });
  el('liste').addEventListener('click', e => {
    const l = e.target.closest('[data-id]'); if (!l) return;
    if (!modeSelection) { ouvrir(l.dataset.id); return; }
    selection.has(l.dataset.id) ? selection.delete(l.dataset.id) : selection.add(l.dataset.id);
    majSelection();
  });

  // ── Suppression définitive (une ou plusieurs réservations) ──
  let modeSelection = false;
  const selection = new Set();
  let listeAffichee = [];
  function majSelection() {
    [...selection].forEach(id => { if (!reservations.some(r => r.id === id)) selection.delete(id); });
    el('sel-barre').hidden = !modeSelection;
    el('sel-mode').hidden = modeSelection;
    el('sel-compte').textContent = selection.size ? `${selection.size} réservation${selection.size > 1 ? 's' : ''} sélectionnée${selection.size > 1 ? 's' : ''}` : 'Touchez les réservations à supprimer';
    el('sel-suppr').disabled = !selection.size;
    el('sel-tout').textContent = listeAffichee.length && listeAffichee.every(id => selection.has(id)) ? 'Tout désélectionner' : 'Tout sélectionner';
    rendreListe();
  }
  el('sel-mode').addEventListener('click', () => { modeSelection = true; selection.clear(); majSelection(); });
  el('sel-fin').addEventListener('click', () => { modeSelection = false; selection.clear(); majSelection(); });
  el('sel-tout').addEventListener('click', () => {
    const tout = listeAffichee.every(id => selection.has(id));
    listeAffichee.forEach(id => tout ? selection.delete(id) : selection.add(id));
    majSelection();
  });
  el('sel-suppr').addEventListener('click', async () => {
    const ids = [...selection];
    const noms = ids.map(id => reservations.find(r => r.id === id)).filter(Boolean)
      .map(r => `• ${nomClient(r)} · ${r.date ? deIso(r.date).toLocaleDateString('fr-FR') : 'sans date'} · ${(FORMULES[r.formule] || {}).nom || ''}`);
    if (!ids.length || !confirm(`Supprimer définitivement ${ids.length} réservation${ids.length > 1 ? 's' : ''} ?\n\n${noms.slice(0, 15).join('\n')}${noms.length > 15 ? `\n… et ${noms.length - 15} autres` : ''}\n\nCette action est irréversible : elles disparaîtront aussi du planning et des statistiques.`)) return;
    el('sel-suppr').disabled = true;
    try {
      await supprimerDefinitivement(ids);
      toast(`${ids.length} réservation${ids.length > 1 ? 's' : ''} supprimée${ids.length > 1 ? 's' : ''}`);
      selection.clear(); modeSelection = false; majSelection();
    } catch (err) {
      toast('Suppression impossible : ' + err.message);
      el('sel-suppr').disabled = false;
    }
  });
  // Supprime les réservations et leur créneau dans la collection publique « occupation » (par lots de 200)
  async function supprimerDefinitivement(ids) {
    for (let i = 0; i < ids.length; i += 200) {
      const lot = db.batch();
      ids.slice(i, i + 200).forEach(id => {
        lot.delete(db.collection('reservations').doc(id));
        lot.delete(db.collection('occupation').doc(id));
      });
      await lot.commit();
    }
  }

  // ── Statistiques (voir js/stats.js) ──
  function rendreStats() {
    StatsBF.rendre({ reservations, FORMULES, OPTIONS, BATEAUX, DEUX, MOIS, STATUTS, esc, euro, iso, deIso, prix, paye, nomClient, nomBateau, detail, ouvrir });
  }
  StatsBF.brancher(rendreStats);
  VisitesBF.brancher();
  function detail(libelle, test) {
    filtreExtra = { libelle, test };
    el('f-rech').value = '';
    rendreListe();
    montrer('liste');
  }

  // ── Fiche ──
  el('r-formule').innerHTML = Object.entries(FORMULES).map(([v, f]) => `<option value="${v}">${f.nom} · ${heure(f.debut)} – ${heure(f.fin)} · ${f.prix} €</option>`).join('');
  el('r-options').innerHTML = Object.entries(OPTIONS).map(([id, o]) => o.boisson ? `<label><input type="number" class="qte" data-id="${id}" min="0" max="40" value="0">${o.nom} (${o.prix} €)</label>` : `<label><input type="checkbox" value="${id}">${o.nom} (+${o.prix} €${o.forfait ? '' : ' / pers.'})</label>`).join('');

  function choisir(groupe, valeur) {
    el(groupe).querySelectorAll('button').forEach(b => b.classList.toggle('actif', b.dataset.v === valeur));
  }
  const choisi = groupe => (el(groupe).querySelector('button.actif') || {}).dataset?.v || '';
  el('r-moyen').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choisir('r-moyen', choisi('r-moyen') === b.dataset.v ? '' : b.dataset.v); });
  el('r-statut').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choisir('r-statut', b.dataset.v); });

  // Remise partenaire sur la location (pas sur les options)
  function remiseFiche() {
    const code = PartenairesRules.normalize(el('r-code').value);
    if (!code) return { code: '', pct: 0, texte: '—' };
    const p = partenaire(code);
    if (!p) return { code, pct: 0, texte: partenaires.length ? 'Code inconnu' : 'Vérification…' };
    if (p.actif === false) return { code, pct: 0, texte: `${p.nom} : code désactivé` };
    const date = el('r-date').value, formule = el('r-formule').value;
    const pct = date ? PartenairesRules.remisePct(date, formule, p.type) || 0 : 0;
    return { code, pct, texte: date ? `${p.nom} : −${pct} %` : `${p.nom} (choisir une date)` };
  }

  function calculFiche() {
    const nb = Number(el('r-nb').value) || 1;
    const ids = [...el('r-options').querySelectorAll('input:checked')].map(c => c.value);
    const quantites = {};
    el('r-options').querySelectorAll('.qte').forEach(q => { const n = Math.max(0, Math.floor(Number(q.value)) || 0); if (n) { quantites[q.dataset.id] = n; ids.push(q.dataset.id); } });
    const options = ids.reduce((s, id) => s + OPTIONS[id].prix * (OPTIONS[id].boisson ? quantites[id] : OPTIONS[id].forfait ? 1 : nb), 0);
    const base = ((FORMULES[el('r-formule').value] || {}).prix || 0) * (el('r-bateau').value === DEUX ? 2 : 1);
    const rem = remiseFiche();
    const montantRemise = Math.round(base * rem.pct) / 100;
    const calc = base - montantRemise + options;
    const saisi = el('r-prix').value.trim();
    const total = saisi === '' ? calc : Number(saisi) || 0;
    const reste = total - (Number(el('r-acompte').value) || 0);
    el('r-remise').textContent = rem.pct ? `${rem.texte} (−${euro(montantRemise)})` : rem.texte;
    el('r-calc').textContent = euro(calc);
    el('r-reste').textContent = euro(reste);
    const acompte = Math.ceil(total / 2);
    el('r-acompte-sugg').textContent = euro(acompte);
    el('r-reste-sugg').textContent = euro(Math.max(0, reste));
    majMessage(choisi('r-demande') === 'solde' ? Math.max(0, reste) : acompte, total);
    return { ids, quantites, options, calc, total, remisePct: rem.pct, codePartenaire: rem.code, prixManuel: saisi !== '' };
  }

  // Message prêt à envoyer au client avec le lien SumUp
  function majMessage(montant, total) {
    const formule = FORMULES[el('r-formule').value] || {};
    const date = el('r-date').value;
    const bateau = el('r-bateau').value === DEUX ? ', à bord de nos deux bateaux' : BATEAUX[el('r-bateau').value] ? ', à bord du ' + BATEAUX[el('r-bateau').value] : '';
    const lien = el('r-lien').value.trim();
    const solde = choisi('r-demande') === 'solde';
    const lignes = [
      `Bonjour ${el('r-prenom').value.trim() || ''},`.replace(' ,', ','),
      '',
      `Merci pour votre réservation aux Barbecues Flottants : ${formule.nom || ''}${date ? ' le ' + deIso(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : ''}${formule.debut != null ? ` (${heure(formule.debut)} – ${heure(formule.fin)})` : ''}${bateau}, pour ${el('r-nb').value || '?'} personnes.`,
      '',
      solde
        ? `Pour régler le solde de ${euro(montant)}, voici votre lien de paiement sécurisé :`
        : `Montant total : ${euro(total)}. Pour confirmer votre sortie, merci de régler l'acompte de ${euro(montant)} via ce lien de paiement sécurisé :`,
      lien || '[lien SumUp à coller]',
      '',
      solde ? 'À très bientôt sur le lac !' : 'Le solde se règle sur place (espèces ou carte). Une caution de 400 € est demandée au départ. Annulation remboursée jusqu\'à 15 jours avant la sortie.',
      '',
      'Pauline Vandaele',
      'Les Barbecues Flottants · Lac de Podensac · 06 98 09 48 89',
    ];
    const texte = lignes.join('\n');
    el('r-message').value = texte;
    const sujet = `Votre sortie aux Barbecues Flottants${date ? ' du ' + deIso(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : ''}`;
    el('r-mail').href = `mailto:${encodeURIComponent(el('r-email').value.trim())}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(texte)}`;
    el('r-sms').href = `sms:${el('r-tel').value.replace(/[^0-9+]/g, '')}?&body=${encodeURIComponent(texte)}`;
  }
  el('r-demande').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { choisir('r-demande', b.dataset.v); calculFiche(); } });
  el('r-copier').addEventListener('click', () => copierTexte(el('r-message').value));
  el('r-bateau').addEventListener('change', calculFiche);
  el('r-formule').addEventListener('change', calculFiche);
  el('fiche').addEventListener('input', calculFiche);

  function ouvrir(id, date) {
    const r = id ? reservations.find(x => x.id === id) : { status: 'confirmed', date: date || '', nb: 4, formule: 'soiree', bateau: 'indifferent', options: [] };
    if (!r) return;
    enCours = id || null;
    el('fiche-titre').textContent = id ? 'Modifier la réservation' : 'Nouvelle réservation';
    el('fiche-suppr').hidden = !id;
    el('r-prenom').value = r.prenom || ''; el('r-nom').value = r.nom || '';
    el('r-tel').value = r.tel || ''; el('r-email').value = r.email || '';
    el('r-date').value = r.date || ''; el('r-formule').value = FORMULES[r.formule] ? r.formule : 'soiree';
    el('r-bateau').value = BATEAUX[r.bateau] || r.bateau === DEUX ? r.bateau : 'indifferent';
    el('r-nb').value = r.nb || 4;
    el('r-options').querySelectorAll('.qte').forEach(q => { const i = q.dataset.id; q.value = (r.options || []).includes(i) ? (r.quantites || {})[i] || 1 : 0; });
    el('r-options').querySelectorAll('input[type=checkbox]').forEach(c => { c.checked = (r.options || []).includes(c.value); c.closest('label').hidden = !!OPTIONS[c.value].ancien && !c.checked; });
    el('r-acompte').value = paye(r);
    el('r-note').value = r.noteInterne || '';
    choisir('r-moyen', r.moyenPaiement || '');
    choisir('r-statut', r.status || 'pending');
    el('r-prix').value = '';
    el('r-code').value = r.codePartenaire || '';
    el('r-lien').value = r.lienPaiement || '';
    choisir('r-demande', paye(r) > 0 ? 'solde' : 'acompte');
    calculFiche();
    if (id && r.prixManuel && r.totalPrice != null) { el('r-prix').value = r.totalPrice; calculFiche(); }
    el('r-infos').textContent = [
      r.occasion && `Occasion : ${r.occasion}`,
      r.message && `Message du client : ${r.message}`,
    ].filter(Boolean).join('\n');
    el('fond').hidden = false;
  }
  function fermer() { el('fond').hidden = true; enCours = null; }
  el('btn-nouveau').addEventListener('click', () => ouvrir(null));
  el('fiche-fermer').addEventListener('click', fermer);
  el('fond').addEventListener('mousedown', e => { if (e.target === el('fond')) fermer(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !el('fond').hidden) fermer(); });

  el('fiche').addEventListener('submit', async e => {
    e.preventDefault();
    const c = calculFiche();
    const data = {
      type: 'bateau',
      prenom: el('r-prenom').value.trim(), nom: el('r-nom').value.trim(),
      tel: el('r-tel').value.trim(), email: el('r-email').value.trim(),
      date: el('r-date').value, formule: el('r-formule').value, bateau: el('r-bateau').value,
      nb: Number(el('r-nb').value) || 1,
      options: c.ids, quantites: c.quantites, optionsPrice: c.options, totalPrice: c.total, prixManuel: c.prixManuel,
      codePartenaire: c.codePartenaire, remisePct: c.remisePct, lienPaiement: el('r-lien').value.trim(),
      acompte: Number(el('r-acompte').value) || 0,
      moyenPaiement: choisi('r-moyen'), status: choisi('r-statut') || 'pending',
      noteInterne: el('r-note').value.trim(),
    };
    const bouton = el('fiche-ok');
    bouton.disabled = true;
    try {
      if (enCours) await db.collection('reservations').doc(enCours).update(data);
      else await db.collection('reservations').add({ ...data, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      toast(enCours ? 'Réservation modifiée' : 'Réservation créée');
      fermer();
    } catch (err) {
      toast('Enregistrement impossible : ' + err.message);
    } finally {
      bouton.disabled = false;
    }
  });

  el('fiche-suppr').addEventListener('click', async () => {
    if (!enCours || !confirm('Supprimer définitivement cette réservation ? Elle disparaîtra du planning et des statistiques, sans retour possible.\n\nPour garder une trace, passez-la plutôt en « Annulée ».')) return;
    try {
      await supprimerDefinitivement([enCours]);
      toast('Réservation supprimée');
      fermer();
    } catch (err) {
      toast('Suppression impossible : ' + err.message);
    }
  });
})();
