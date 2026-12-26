// Demande de carte cadeau (carte-cadeau.html) : aperçu en direct, puis envoi de la demande.
// Elle est rangée avec les réservations (carteCadeau: true, sans date ni bateau), pour passer
// par les règles Firestore déjà publiées. La page Gestion la montre dans son propre onglet.
(function () {
  const el = id => document.getElementById(id);
  const form = el('carte-cadeau-form'), retour = el('cc-retour');
  const base = typeof db !== 'undefined' ? db : null;
  const val = id => el(id).value.trim();
  const auj = new Date();
  el('cc-avant').min = `${auj.getFullYear()}-${String(auj.getMonth() + 1).padStart(2, '0')}-${String(auj.getDate()).padStart(2, '0')}`;

  function apercu() {
    const m = Number(val('cc-montant'));
    el('ap-montant').textContent = m > 0 ? `${m.toLocaleString('fr-FR')} €` : 'Montant au choix';
    el('ap-mot').textContent = val('cc-mot') || 'Une sortie en bateau barbecue, rien que pour toi !';
    el('ap-pour').textContent = val('cc-pour') ? `Pour ${val('cc-pour')}` : 'Pour vos proches';
    el('ap-de').textContent = val('cc-de') ? `De la part de ${val('cc-de')}` : '';
  }
  form.addEventListener('input', apercu);
  apercu();

  function message(texte, type) {
    retour.innerHTML = '';
    const div = document.createElement('div');
    div.className = `message message--${type}`;
    div.textContent = texte;
    retour.appendChild(div);
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const montant = Number(val('cc-montant'));
    const manque = ['cc-montant', 'cc-pour', 'cc-prenom', 'cc-nom', 'cc-email', 'cc-tel'].find(id => !val(id));
    if (manque) { message('Merci de remplir tous les champs marqués d\'une étoile.', 'erreur'); el(manque).focus(); return; }
    if (!Number.isInteger(montant) || montant < 10 || montant > 2000) { message('Indiquez un montant entier, entre 10 € et 2 000 €.', 'erreur'); el('cc-montant').focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('cc-email'))) { message('L\'adresse email ne semble pas valide.', 'erreur'); el('cc-email').focus(); return; }
    if (!base) { message('L\'envoi en ligne n\'est pas disponible pour le moment. Appelez-nous au 06 98 09 48 89.', 'erreur'); return; }
    const bouton = form.querySelector('[type="submit"]'), libelle = bouton.textContent;
    bouton.disabled = true;
    bouton.textContent = 'Envoi en cours…';
    try {
      const prenom = val('cc-prenom');
      await base.collection('reservations').add({
        type: 'bateau', status: 'pending', carteCadeau: true,
        montant, occasion: el('cc-occasion').value, pour: val('cc-pour'), de: val('cc-de'), mot: val('cc-mot'),
        prenom, nom: val('cc-nom'), email: val('cc-email'), tel: val('cc-tel'),
        avant: el('cc-avant').value, message: val('cc-note'),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      form.reset();
      apercu();
      if (window.bfTrack) bfTrack('carte_cadeau_envoyee');
      message(`Demande bien reçue, ${prenom} ! Nous vous envoyons le lien de paiement et les conditions par email ou par téléphone.`, 'ok');
    } catch (err) {
      console.error('[Carte cadeau]', err);
      message('L\'envoi n\'a pas abouti. Réessayez dans un instant, ou appelez-nous au 06 98 09 48 89.', 'erreur');
    } finally {
      bouton.disabled = false;
      bouton.textContent = libelle;
    }
  });
})();
