(function () {
  const PRIX = PartenairesRules.PRIX;
  const LIBELLES = {
    'petit-dej': 'Petit déjeuner · 9 h – 10 h 30',
    'midi': 'Déjeuner · 11 h 30 – 14 h 30',
    'apres-midi': 'Apéro · 15 h 30 – 17 h 30',
    'soiree': 'Soirée · 18 h – 21 h',
    'demi-matin': 'Demi-journée · 10 h – 14 h',
    'demi-soir': 'Demi-journée · 16 h – 20 h',
    'journee': 'Journée · 9 h – 17 h',
  };
  const OUVERTURE = '2027-03-01';

  const el = id => document.getElementById(id);
  const form = el('boat-booking-form');
  const retour = el('bf-retour');
  const dateInput = el('bf-date');
  const codeInput = el('bf-code');

  function dateMin() {
    const d = new Date();
    const auj = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return auj > OUVERTURE ? auj : OUVERTURE;
  }
  dateInput.min = dateMin();

  function dateFR(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function formuleChoisie() {
    return (document.querySelector('input[name="bformule"]:checked') || {}).value || '';
  }

  function calcul() {
    const formule = formuleChoisie();
    const nb = parseInt(el('bf-nb').value, 10);
    const nbBateaux = el('bf-bateau').value === 'les-deux' ? 2 : 1;
    const base = (PRIX[formule] || 0) * nbBateaux;
    const cases = Array.from(document.querySelectorAll('.boat-opt-cb:checked'));
    const options = cases.reduce((s, cb) => {
      const p = parseInt(cb.dataset.price, 10) || 0;
      return s + (cb.dataset.flat === 'true' ? p : p * nb);
    }, 0);
    // Boissons : un nombre de bouteilles par ligne, enregistré dans « quantites »
    const quantites = {};
    let boissons = 0;
    document.querySelectorAll('.boisson-qte').forEach(q => {
      const n = Math.min(40, Math.max(0, Math.floor(Number(q.value)) || 0));
      if (n) { quantites[q.id] = n; boissons += n * Number(q.dataset.price); }
    });
    const extras = options + boissons;
    return { formule, nb, nbBateaux, base, options: extras, total: base + extras, ids: cases.map(cb => cb.id).concat(Object.keys(quantites)), quantites };
  }

  // Pré-remplit l'occasion depuis les pages dédiées (?occasion=EVG / EVJF, etc.)
  try {
    const occ = new URLSearchParams(location.search).get('occasion');
    const sel = el('bf-occasion');
    if (occ && sel && Array.from(sel.options).some(o => o.value === occ)) sel.value = occ;
  } catch (e) { /* sans effet */ }

  // Pré-coche la formule et l'option choisies dans la balade en 3D (?formule=soiree&option=bopt-viande)
  try {
    const q = new URLSearchParams(location.search);
    const radio = Array.from(document.querySelectorAll('input[name="bformule"]')).find(r => r.value === q.get('formule'));
    const option = Array.from(document.querySelectorAll('.boat-opt-cb')).find(o => o.id === q.get('option'));
    if (radio) radio.checked = true;
    if (option) option.checked = true;
  } catch (e) { /* sans effet */ }

  // Les repas dépendent du créneau (data-creneaux de chaque case) : petit déjeuner et apéro sont trop courts pour griller (le matin, seuls pancakes et pain perdu se cuisent).
  // Même règle dans la balade en 3D (js/balade-3d/offre.js).
  const SANS_CUISSON = ['petit-dej', 'apres-midi'];
  let formuleFiltree = null;
  function majRepas() {
    const formule = formuleChoisie();
    if (formule === formuleFiltree) return;
    formuleFiltree = formule;
    const retires = [];
    document.querySelectorAll('.boat-opt-cb[data-creneaux]').forEach(cb => {
      const possible = !!formule && cb.dataset.creneaux.split(' ').includes(formule);
      cb.closest('label').hidden = !possible;
      if (!possible && cb.checked) { cb.checked = false; retires.push(cb.parentNode.querySelector('.choix__boite span').textContent.replace(/^\S+ /, '')); }
    });
    const froid = SANS_CUISSON.includes(formule);
    el('bf-repas-note').textContent = (retires.length ? `${retires.join(' et ')} : retiré, car non proposé sur ce créneau. ` : '') + (!formule
      ? 'Choisissez d\'abord votre formule : les repas proposés dépendent du créneau.'
      : formule === 'petit-dej'
        ? 'Créneau court : pas de grillades. Les pancakes et le pain perdu se cuisent à bord, le reste est prêt à déguster.'
      : froid
        ? 'Créneau trop court pour cuisiner à bord : repas sans cuisson uniquement. La cuisson est possible au déjeuner, en soirée, en demi-journée et en journée.'
        : 'Cuisson possible sur ce créneau : apportez vos grillades ou choisissez un repas à griller ci-dessous.');
    el('bsum-inclus').textContent = `Inclus : ${froid ? '' : 'barbecue gaz, gaz, '}ustensiles, gilets de sauvetage, initiation de 15 minutes.`;
  }

  function majRecap() {
    majRepas();
    const c = calcul();
    const date = dateInput.value;
    el('bsum-formule').textContent = c.formule ? LIBELLES[c.formule] : '—';
    el('bsum-date').textContent = date ? dateFR(date) : '—';
    el('bsum-nb').textContent = `${c.nb} personnes`;
    el('bsum-base').textContent = c.formule ? (c.nbBateaux > 1 ? `2 × ${c.base / 2} €` : `${c.base} €`) : '—';
    el('bsum-opts').textContent = c.options ? `+${c.options} €` : '—';
    el('bsum-total').textContent = c.formule ? `${c.total} €` : '—';
    el('bsum-par-pers').textContent = c.formule ? `Soit environ ${Math.round(c.total / c.nb)} € par personne.` : '';
  }

  function message(texte, type) {
    retour.innerHTML = '';
    if (!texte) return;
    const div = document.createElement('div');
    div.className = `message message--${type}`;
    div.textContent = texte;
    retour.appendChild(div);
  }

  // Retour immédiat sous le champ « Code partenaire »
  const note = document.createElement('div');
  note.id = 'bf-code-note';
  codeInput.insertAdjacentElement('afterend', note);
  let minuteur = null;
  let sequence = 0;

  async function majCode() {
    const moi = ++sequence;
    const code = PartenairesRules.normalize(codeInput.value);
    note.style.color = '';
    if (!code) { note.textContent = ''; return; }
    note.textContent = 'Vérification du code…';
    const res = await PartenairesRules.check(code);
    if (moi !== sequence) return;
    if (res.status === 'invalid') {
      note.textContent = 'Code non reconnu. Vérifiez la saisie ou laissez le champ vide.';
      note.style.color = 'var(--erreur)';
      return;
    }
    if (res.status === 'unknown') {
      note.textContent = 'Votre code sera vérifié par nos soins avant l\'envoi du lien de paiement.';
      return;
    }
    const formule = formuleChoisie();
    const date = dateInput.value;
    let detail = 'Choisissez une date et une formule pour voir la remise.';
    if (date && formule) {
      const pct = PartenairesRules.remisePct(date, formule, res.type);
      const prix = PartenairesRules.prixRemise(formule, pct);
      detail = `Remise de ${pct} % sur la location : ${PartenairesRules.fmtEuro(PRIX[formule])} → ${PartenairesRules.fmtEuro(prix)}.`;
    }
    const preuve = res.type === 'cse'
      ? 'Justificatif de votre entreprise à présenter au plus tard à l\'arrivée.'
      : 'Preuve d\'achat chez ce partenaire obligatoire, datant de 15 jours maximum avant votre sortie.';
    note.textContent = `Code « ${res.nom} » reconnu. ${detail} ${preuve}`;
    note.style.color = 'var(--ok)';
  }

  codeInput.addEventListener('input', () => { clearTimeout(minuteur); minuteur = setTimeout(majCode, 350); });
  // Plus de 10 personnes : les deux bateaux ; un seul bateau : 10 personnes maximum
  el('bf-nb').addEventListener('change', () => {
    if (parseInt(el('bf-nb').value, 10) > 10 && el('bf-bateau').value !== 'les-deux') el('bf-bateau').value = 'les-deux';
  });
  el('bf-bateau').addEventListener('change', () => {
    if (el('bf-bateau').value !== 'les-deux' && parseInt(el('bf-nb').value, 10) > 10) el('bf-nb').value = '10';
  });
  form.addEventListener('change', () => { majRecap(); if (codeInput.value.trim()) majCode(); });
  form.addEventListener('input', e => { if (e.target.classList.contains('boisson-qte')) majRecap(); });
  majRecap();

  // Boutons « Choisir » des cartes de formules
  document.querySelectorAll('[data-formule]').forEach(lien => {
    lien.addEventListener('click', () => {
      const radio = document.querySelector(`input[name="bformule"][value="${lien.dataset.formule}"]`);
      if (radio) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
    });
  });

  // Menu mobile
  const menu = el('menu');
  el('burger').addEventListener('click', () => menu.classList.toggle('ouvert'));
  menu.addEventListener('click', e => { if (e.target.tagName === 'A') menu.classList.remove('ouvert'); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const c = calcul();
    const prenom = el('bf-prenom').value.trim();
    const nom = el('bf-nom').value.trim();
    const email = el('bf-email').value.trim();
    const tel = el('bf-tel').value.trim();
    const date = dateInput.value;

    if (!prenom || !nom || !email || !tel || !c.formule || !date) {
      message('Merci de remplir tous les champs marqués d\'une étoile, et de choisir une formule.', 'erreur');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      message('L\'adresse email ne semble pas valide.', 'erreur');
      return;
    }
    if (date < dateMin()) {
      message(`Les sorties commencent le ${dateFR(dateMin())}. Merci de choisir une date à partir de ce jour.`, 'erreur');
      return;
    }
    if (window.Dispo && !window.Dispo.disponible(date, c.formule, el('bf-bateau').value)) {
      message('Ce créneau est déjà réservé. Choisissez une autre formule, un autre bateau ou une autre date.', 'erreur');
      return;
    }
    if (!db) {
      message('Les pré-réservations en ligne ouvrent très bientôt. En attendant, appelez-nous au 06 98 09 48 89.', 'erreur');
      return;
    }

    const bouton = form.querySelector('[type="submit"]');
    const libelleBouton = bouton.textContent;
    bouton.disabled = true;
    bouton.textContent = 'Envoi en cours…';

    try {
      const codePartenaire = PartenairesRules.normalize(codeInput.value);
      const verif = codePartenaire ? await PartenairesRules.check(codePartenaire) : { status: 'empty' };
      if (verif.status === 'invalid') {
        message('Code partenaire non reconnu. Corrigez-le ou videz le champ.', 'erreur');
        return;
      }
      const remisePct = verif.status === 'valid' ? PartenairesRules.remisePct(date, c.formule, verif.type) || 0 : 0;
      const totalRemise = c.total - Math.round(c.base * remisePct) / 100;
      const ref = await db.collection('reservations').add({
        type: 'bateau', status: 'pending',
        prenom, nom, email, tel,
        bateau: el('bf-bateau').value, formule: c.formule, date, nb: c.nb,
        options: c.ids, quantites: c.quantites, optionsPrice: c.options, totalPrice: totalRemise, remisePct,
        occasion: el('bf-occasion').value, message: el('bf-message').value.trim(),
        codePartenaire,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      // Grise le créneau pour les visiteurs suivants (sans aucune donnée client)
      try {
        await db.collection('occupation').doc(ref.id).set({ date, formule: c.formule, bateau: el('bf-bateau').value, statut: 'attente' });
      } catch (err) { console.warn('[Occupation]', err.message); }
      form.reset();
      dateInput.min = dateMin();
      note.textContent = '';
      majRecap();
      if (window.bfTrack) { bfTrack('reservation_envoyee'); bfTrack('formule_' + c.formule); }
      message(`Demande bien reçue, ${prenom} ! Nous vous confirmons la date par email ou par téléphone sous 24 h.`, 'ok');
    } catch (err) {
      console.error('[Réservation]', err);
      message('L\'envoi n\'a pas abouti. Réessayez dans un instant, ou appelez-nous au 06 98 09 48 89.', 'erreur');
    } finally {
      bouton.disabled = false;
      bouton.textContent = libelleBouton;
    }
  });
})();
