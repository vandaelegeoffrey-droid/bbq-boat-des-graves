// Disponibilités en direct dans le formulaire de réservation.
// Lit la collection publique « occupation » (date, bateau, formule : aucune donnée client),
// tenue à jour par la page de gestion (statut « confirme ») et créée au moment d'une demande
// en ligne (statut « attente », grisé mais pas bloquant).
window.Dispo = (function () {
  const HORAIRES = {
    'petit-dej':  [9, 10.5],
    'midi':       [11.5, 14.5],
    'apres-midi': [15.5, 17.5],
    'soiree':     [18, 21],
    'demi-matin': [10, 14],
    'demi-soir':  [16, 20],
    'journee':    [9, 17],
  };
  const BATEAUX = ['Martin Pêcheur', 'Pic Vert'];
  const DEUX = 'les-deux';
  const NOMS = { 'Martin Pêcheur': 'Le Martin-Pêcheur', 'Pic Vert': 'Le Pic Vert' };
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const FIN_SAISON_MOIS = 9; // octobre (0 = janvier)
  const NOMS_F = { 'petit-dej': 'Petit déj.', 'midi': 'Déjeuner', 'apres-midi': 'Apéro', 'soiree': 'Soirée', 'demi-matin': 'Demi-journée 10 h', 'demi-soir': 'Demi-journée 16 h', 'journee': 'Journée' };
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

  const el = id => document.getElementById(id);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const heure = h => `${Math.floor(h)} h${h % 1 ? ' 30' : ''}`;
  const chevauche = (a, b) => HORAIRES[a] && HORAIRES[b] && HORAIRES[a][0] < HORAIRES[b][1] && HORAIRES[b][0] < HORAIRES[a][1];

  let occupations = [];
  let charge = false;
  const dateInput = el('bf-date');
  const ouverture = dateInput.min;
  const debut = new Date(ouverture.slice(0, 4), Number(ouverture.slice(5, 7)) - 1, 1);
  let mois = new Date(debut);

  const estAttente = o => o.statut === 'attente';
  function duJour(date, avecAttente) { return occupations.filter(o => o.date === date && HORAIRES[o.formule] && (avecAttente || !estAttente(o))); }

  // Nombre de bateaux encore libres pour une formule ce jour-là
  function libres(date, formule, avecAttente) {
    const occ = duJour(date, avecAttente).filter(o => chevauche(o.formule, formule));
    const pris = new Set(occ.filter(o => BATEAUX.includes(o.bateau)).map(o => o.bateau));
    if (occ.some(o => o.bateau === DEUX)) BATEAUX.forEach(b => pris.add(b));
    const sansBateau = occ.filter(o => !BATEAUX.includes(o.bateau) && o.bateau !== DEUX).length;
    return {
      nombre: Math.max(0, BATEAUX.length - pris.size - sansBateau),
      bateaux: BATEAUX.filter(b => !pris.has(b)),
    };
  }

  function disponible(date, formule, bateau) {
    if (!date || !formule) return true;
    const l = libres(date, formule);
    if (l.nombre === 0) return false;
    if (bateau === DEUX) return l.nombre >= 2;
    return !BATEAUX.includes(bateau) || l.bateaux.includes(bateau);
  }

  // Disponible mais une demande en attente occupe déjà ce créneau (ou ce bateau)
  function enAttente(date, formule, bateau) {
    if (!date || !formule || !disponible(date, formule, bateau)) return false;
    const l = libres(date, formule, true);
    if (l.nombre === 0) return true;
    if (bateau === DEUX) return l.nombre < 2;
    return BATEAUX.includes(bateau) && !l.bateaux.includes(bateau);
  }

  const enSaison = d => d >= ouverture && Number(d.slice(5, 7)) >= 3 && Number(d.slice(5, 7)) <= FIN_SAISON_MOIS + 1;
  const dateLongue = d => { const x = new Date(d + 'T12:00:00'); return `${JOURS[x.getDay()]} ${x.getDate()} ${MOIS[x.getMonth()]}`; };

  // Prochaine date (après « date ») où la formule est libre pour ce bateau
  function prochaineDate(date, formule, bateau) {
    const x = new Date(date + 'T12:00:00');
    for (let i = 0; i < 400; i++) {
      x.setDate(x.getDate() + 1);
      const d = iso(x);
      if (enSaison(d) && disponible(d, formule, bateau)) return d;
    }
    return null;
  }

  // Message affiché sur un créneau déjà pris : prochaine disponibilité ce jour-là, sinon prochaine date
  function conseil(date, formule, bateau) {
    if (!date || !formule || disponible(date, formule, bateau)) return '';
    const l = libres(date, formule);
    if (BATEAUX.includes(bateau) && l.nombre > 0) {
      return `${NOMS[bateau]} est déjà réservé à cet horaire, mais ${NOMS[l.bateaux[0]]} est libre : choisissez-le (ou « Indifférent ») dans « Bateau souhaité » pour réserver.`;
    }
    if (bateau === DEUX && l.nombre === 1) {
      return `Un seul bateau est libre à cet horaire (10 personnes maximum) : choisissez ${NOMS[l.bateaux[0]]} ou une autre formule.`;
    }
    const sujet = BATEAUX.includes(bateau) ? `${NOMS[bateau]} est` : bateau === DEUX ? 'Les deux bateaux sont' : 'Un bateau est';
    const debut = HORAIRES[formule][0];
    const autres = Object.keys(HORAIRES).filter(f => f !== formule && disponible(date, f, bateau))
      .sort((a, b) => HORAIRES[a][0] - HORAIRES[b][0]);
    const liste = autres.map(f => NOMS_F[f]).join(', ');
    const apres = autres.filter(f => HORAIRES[f][0] >= debut);
    if (apres.length) {
      return `Déjà réservé à cet horaire. ${sujet} disponible à partir de ${heure(HORAIRES[apres[0]][0])} ce jour-là. Changez de formule pour réserver à cette date (${apres.map(f => NOMS_F[f]).join(', ')}).`;
    }
    if (autres.length) {
      return `Déjà réservé à cet horaire. Ce jour-là, il reste : ${liste}. Changez de formule pour réserver à cette date.`;
    }
    const proch = prochaineDate(date, formule, bateau);
    return `Complet ce jour-là.${proch ? ` Prochaine date libre pour cette formule : ${dateLongue(proch)}.` : ''}`;
  }

  function etatJour(date) {
    const formule = voulue();
    const bateau = el('bf-bateau').value;
    if (formule && !disponible(date, formule, bateau)) return 'complet';
    if (!duJour(date, true).length) return 'libre';
    if (!duJour(date).length) return 'attente';
    return Object.keys(HORAIRES).some(f => libres(date, f).nombre > 0) ? 'partiel' : 'complet';
  }

  function rendreCalendrier() {
    const zone = el('dispo-cal');
    if (!zone) return;
    const an = mois.getFullYear(), m = mois.getMonth();
    const premier = new Date(an, m, 1);
    const decalage = (premier.getDay() + 6) % 7;
    const nbJours = new Date(an, m + 1, 0).getDate();
    const choisie = dateInput.value;
    let cases = '';
    for (let i = 0; i < decalage; i++) cases += '<span></span>';
    for (let j = 1; j <= nbJours; j++) {
      const d = iso(new Date(an, m, j));
      const ferme = d < dateInput.min || m > FIN_SAISON_MOIS || m < 2;
      const etat = ferme ? 'ferme' : etatJour(d);
      const titre = ferme ? 'Fermé' : (etat === 'complet' && voulue() ? conseil(d, voulue(), el('bf-bateau').value) : { libre: 'Disponible', attente: 'Demande en attente sur ce jour', partiel: 'Partiellement réservé', complet: 'Complet' }[etat]);
      cases += `<button type="button" class="cal__jour cal__jour--${etat}${d === choisie ? ' cal__jour--choisi' : ''}" data-date="${d}" title="${titre}" ${ferme ? 'disabled' : ''}>${j}</button>`;
    }
    zone.innerHTML = `
      <div class="cal__tete">
        <button type="button" class="cal__nav" data-pas="-1" aria-label="Mois précédent" ${mois <= debut ? 'disabled' : ''}>‹</button>
        <strong>${MOIS[m]} ${an}</strong>
        <button type="button" class="cal__nav" data-pas="1" aria-label="Mois suivant">›</button>
      </div>
      <div class="cal__grille">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span class="cal__js">${x}</span>`).join('')}${cases}</div>
      <div class="cal__legende"><span class="cal__pt cal__pt--libre"></span>Libre <span class="cal__pt cal__pt--attente"></span>Demande en attente <span class="cal__pt cal__pt--partiel"></span>En partie réservé <span class="cal__pt cal__pt--complet"></span>Complet</div>
      ${charge ? '' : '<p class="cal__info">Chargement des disponibilités…</p>'}`;
  }

  // Formule voulue par le client : gardée même si elle est prise à la date choisie,
  // pour la re-cocher dès qu'il choisit une date où elle est libre.
  let formuleVoulue = '';
  const voulue = () => formuleVoulue || (document.querySelector('input[name="bformule"]:checked') || {}).value || '';
  const zoneConseil = el('dispo-conseil');
  function montrerConseil(texte) {
    if (!zoneConseil) return;
    zoneConseil.textContent = texte || '';
    zoneConseil.hidden = !texte;
  }

  function rendreCreneaux() {
    const date = dateInput.value;
    const bateau = el('bf-bateau').value;
    const detail = el('dispo-detail');
    let aCocher = null;
    document.querySelectorAll('input[name="bformule"]').forEach(radio => {
      const ok = disponible(date, radio.value, bateau);
      const attente = enAttente(date, radio.value, bateau);
      const boite = radio.nextElementSibling;
      radio.disabled = !ok;
      boite.classList.toggle('choix__boite--pris', !ok);
      boite.classList.toggle('choix__boite--attente', attente);
      let tag = boite.querySelector('.choix__pris');
      if ((!ok || attente) && !tag) { tag = document.createElement('em'); tag.className = 'choix__pris'; boite.appendChild(tag); }
      if (tag) tag.textContent = !ok ? (libres(date, radio.value).nombre === 0 ? 'Complet' : 'Bateau pris') : attente ? 'Demande en cours' : '';
      // Bulle au survol (ordinateur) avec la prochaine disponibilité
      const msg = ok ? '' : conseil(date, radio.value, bateau);
      let bulle = boite.querySelector('.choix__bulle');
      if (msg && !bulle) { bulle = document.createElement('span'); bulle.className = 'choix__bulle'; bulle.setAttribute('role', 'tooltip'); boite.appendChild(bulle); }
      if (bulle) { bulle.textContent = msg; bulle.hidden = !msg; }
      radio.closest('label').title = '';
      if (!ok && radio.checked) radio.checked = false;
      if (ok && radio.value === formuleVoulue && !radio.checked) aCocher = radio;
    });
    if (aCocher) { aCocher.checked = true; aCocher.dispatchEvent(new Event('change', { bubbles: true })); return; }
    // La formule voulue est prise à cette date : on le dit tout de suite, sous les formules
    montrerConseil(formuleVoulue && date ? conseil(date, formuleVoulue, bateau) : '');
    const formule = (document.querySelector('input[name="bformule"]:checked') || {}).value;
    Array.from(el('bf-bateau').options).forEach(opt => {
      if (opt.value === DEUX) {
        const ok = !date || !formule || libres(date, formule).nombre >= 2;
        const dem = ok && date && formule && libres(date, formule, true).nombre < 2;
        opt.disabled = !ok;
        opt.textContent = 'Les deux bateaux (jusqu\'à 20 personnes)' + (!ok ? ' (indisponible)' : dem ? ' (demande en cours)' : '');
        return;
      }
      if (!BATEAUX.includes(opt.value)) return;
      const pris = date && formule && !libres(date, formule).bateaux.includes(opt.value);
      const demande = !pris && date && formule && !libres(date, formule, true).bateaux.includes(opt.value);
      opt.disabled = !!pris;
      opt.textContent = NOMS[opt.value] + (pris ? ' (déjà réservé)' : demande ? ' (demande en cours)' : '');
    });
    if (!detail) return;
    if (!date) { detail.innerHTML = ''; return; }
    const occ = duJour(date, true);
    const plage = o => `${heure(HORAIRES[o.formule][0])} – ${heure(HORAIRES[o.formule][1])}`;
    const tri = (x, y) => HORAIRES[x.formule][0] - HORAIRES[y.formule][0];
    detail.innerHTML = BATEAUX.map(b => {
      const siens = occ.filter(o => o.bateau === b || o.bateau === DEUX).sort(tri);
      const conf = siens.filter(o => !estAttente(o)), att = siens.filter(estAttente);
      const parts = [];
      if (conf.length) parts.push(`<span class="dispo__pris">réservé ${conf.map(plage).join(', ')}</span>`);
      if (att.length) parts.push(`<span class="dispo__attente">demande en attente ${att.map(plage).join(', ')}</span>`);
      return `<div class="dispo__ligne"><strong>${NOMS[b]}</strong> : ${parts.length ? parts.join(' · ') : 'libre toute la journée'}</div>`;
    }).join('') + occ.filter(o => !BATEAUX.includes(o.bateau) && o.bateau !== DEUX).sort(tri).map(o =>
      `<div class="dispo__ligne ${estAttente(o) ? 'dispo__attente' : 'dispo__pris'}">Un bateau (non attribué) : ${estAttente(o) ? 'demande en attente' : 'réservé'} ${plage(o)}</div>`).join('');
  }

  function rendre() { rendreCalendrier(); rendreCreneaux(); }

  document.addEventListener('change', e => {
    if (e.target.name === 'bformule' && e.target.checked) formuleVoulue = e.target.value;
  }, true);

  document.addEventListener('click', e => {
    // Clic ou toucher (mobile) sur une formule déjà prise : on affiche la prochaine disponibilité
    const pris = e.target.closest('#choix-formules label');
    if (pris && pris.querySelector('input:disabled')) {
      e.preventDefault();
      const f = pris.querySelector('input').value;
      formuleVoulue = f;
      rendreCalendrier();
      montrerConseil(conseil(dateInput.value, f, el('bf-bateau').value));
      return;
    }
    const jour = e.target.closest('.cal__jour');
    if (jour && !jour.disabled) {
      dateInput.value = jour.dataset.date;
      dateInput.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const nav = e.target.closest('.cal__nav');
    if (nav && !nav.disabled) { mois = new Date(mois.getFullYear(), mois.getMonth() + Number(nav.dataset.pas), 1); rendreCalendrier(); }
  });
  dateInput.addEventListener('change', () => {
    if (dateInput.value) {
      const [y, m] = dateInput.value.split('-').map(Number);
      mois = new Date(y, m - 1, 1);
    }
  });
  el('boat-booking-form').addEventListener('change', rendre);
  rendre();

  if (typeof db !== 'undefined' && db) {
    db.collection('occupation').where('date', '>=', ouverture).onSnapshot(snap => {
      occupations = snap.docs.map(d => d.data());
      charge = true;
      rendre();
    }, err => {
      console.warn('[Disponibilités]', err.message);
      charge = true;
      rendre();
    });
  }

  return { disponible };
})();
