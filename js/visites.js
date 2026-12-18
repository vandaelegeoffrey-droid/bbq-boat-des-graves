// ================================================================
// Mesure d'audience du site, sans cookie et sans donnée personnelle
// (même principe que le site du lac de Podensac).
//
// Chaque page vue ajoute +1 à des compteurs dans UN document par jour
// (Firestore : visites/AAAA-MM-JJ). Aucune adresse IP, aucun identifiant
// n'est enregistré : seulement des totaux (pages, sources, appareils, pays…).
// Un indicateur « déjà venu » reste au plus 13 mois dans le navigateur
// (exemption de consentement CNIL pour la mesure d'audience).
// Les visites depuis un appareil où la page Gestion a été ouverte ne sont pas comptées.
// ================================================================
(function () {
  'use strict';
  var PROJECT = 'bbq-boat-des-graves';
  var API_KEY = 'AIzaSyDCAYly2k46L8vtFsKvAx451uzkcjPPuRY';
  var host = location.hostname;
  var enabled = /(^|\.)lesbarbecuesflottants\.(fr|com)$/.test(host) || /github\.io$/.test(host) || window.BF_TRACK_TEST;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  var ua = navigator.userAgent || '';
  if (!enabled || navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit/i.test(ua)
      || ls('bf_no_track') === '1') {
    window.bfTrack = function () {};
    return;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function key(s) { return String(s || 'autre').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'autre'; }
  function fp(a, b) { return b === undefined ? '`' + a + '`' : '`' + a + '`.`' + key(b) + '`'; }

  function send(paths) {
    var doc = 'projects/' + PROJECT + '/databases/(default)/documents/visites/' + today();
    var body = { writes: [{
      update: { name: doc, fields: {} },
      updateMask: { fieldPaths: [] },
      updateTransforms: paths.map(function (p) { return { fieldPath: p, increment: { integerValue: '1' } }; }),
    }] };
    try {
      fetch('https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents:commit?key=' + API_KEY, {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }).catch(function () {});
    } catch (e) {}
  }

  // Pays approximatif, déduit du fuseau horaire réglé sur l'appareil (aucune adresse IP utilisée)
  function pays() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var t = {
      'Europe/Paris': 'france', 'Europe/Brussels': 'belgique', 'Europe/Zurich': 'suisse', 'Europe/Luxembourg': 'luxembourg',
      'Europe/Monaco': 'monaco', 'Europe/London': 'royaume_uni', 'Europe/Dublin': 'irlande', 'Europe/Madrid': 'espagne',
      'Europe/Lisbon': 'portugal', 'Europe/Berlin': 'allemagne', 'Europe/Amsterdam': 'pays_bas', 'Europe/Rome': 'italie',
      'America/Montreal': 'canada', 'America/Toronto': 'canada', 'America/New_York': 'etats_unis', 'America/Chicago': 'etats_unis',
      'America/Los_Angeles': 'etats_unis', 'Indian/Reunion': 'outre_mer', 'America/Guadeloupe': 'outre_mer',
      'America/Martinique': 'outre_mer', 'America/Cayenne': 'outre_mer', 'Pacific/Noumea': 'outre_mer', 'Pacific/Tahiti': 'outre_mer',
    };
    return t[tz] || (tz ? tz.split('/')[0].toLowerCase() : 'inconnu');
  }

  // ── Page vue ──
  var path = location.pathname.replace(/\/+$/, '/');
  var page = path === '/' || /\/index\.html$/.test(path) || /^\/bbq-boat-des-graves\/?$/.test(path) ? 'accueil'
    : key(path.split('/').pop().replace(/\.html$/, ''));
  if (document.title && /introuvable|404/i.test(document.title)) page = 'page_404';

  var paths = ['pv', fp('pages', page), fp('heures', 'h' + pad(new Date().getHours()))];

  var nb = parseInt(ss('bf_v_pages') || '0', 10) + 1;
  ss('bf_v_pages', String(nb));
  if (nb === 1) {
    // Nouvelle visite
    paths.push('visites', fp('entrees', page));
    // Source
    var params = new URLSearchParams(location.search);
    var utm = params.get('utm_source');
    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, '') : ''; } catch (e) {}
    if (ref === host || /lesbarbecuesflottants\./.test(ref)) ref = '';
    var cat, name;
    var known = [
      [/google\./, 'google', 'recherche'], [/bing\./, 'bing', 'recherche'], [/qwant/, 'qwant', 'recherche'],
      [/duckduckgo/, 'duckduckgo', 'recherche'], [/ecosia/, 'ecosia', 'recherche'], [/yahoo/, 'yahoo', 'recherche'],
      [/facebook|fb\.com|fb\.me/, 'facebook', 'reseaux'], [/instagram/, 'instagram', 'reseaux'], [/tiktok/, 'tiktok', 'reseaux'],
      [/youtube|youtu\.be/, 'youtube', 'reseaux'], [/whatsapp/, 'whatsapp', 'reseaux'], [/^t\.co$|twitter|x\.com/, 'x', 'reseaux'],
      [/pinterest/, 'pinterest', 'reseaux'], [/snapchat/, 'snapchat', 'reseaux'], [/linkedin/, 'linkedin', 'reseaux'],
      [/chatgpt|openai|perplexity|claude\.ai|gemini|copilot|mistral/, 'assistants_ia', 'ia'],
      [/lacdepodensac/, 'lac_de_podensac', 'sites'],
    ];
    if (utm) { name = key(utm); cat = /facebook|instagram|tiktok|youtube|fb|ig|social|whatsapp/i.test(utm) ? 'reseaux' : /mail|newsletter/i.test(utm) ? 'email' : /flyer|qr|affiche/i.test(utm) ? 'flyers' : 'campagne'; }
    else if (!ref) { name = 'direct'; cat = 'direct'; }
    else {
      for (var i = 0; i < known.length; i++) if (known[i][0].test(ref)) { name = known[i][1]; cat = known[i][2]; break; }
      if (!name) { name = ref; cat = 'sites'; }
    }
    paths.push(fp('sources', cat), fp('referents', name));
    // Appareil, système, navigateur, langue, pays
    var dev = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'tablette' : /Mobi|iPhone|Android/i.test(ua) ? 'mobile' : 'ordinateur';
    var os = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Windows/i.test(ua) ? 'windows' : /Mac OS X|Macintosh/i.test(ua) ? 'macos' : /Linux|CrOS/i.test(ua) ? 'linux' : 'autre';
    var br = /SamsungBrowser/i.test(ua) ? 'samsung' : /Edg\//i.test(ua) ? 'edge' : /OPR\/|Opera/i.test(ua) ? 'opera' : /Firefox|FxiOS/i.test(ua) ? 'firefox'
      : /FBAN|FBAV|Instagram/i.test(ua) ? 'appli_facebook_instagram' : /CriOS|Chrome/i.test(ua) ? 'chrome' : /Safari/i.test(ua) ? 'safari' : 'autre';
    paths.push(fp('appareils', dev), fp('systemes', os), fp('navigateurs', br), fp('langues', (navigator.language || 'autre').slice(0, 2)), fp('pays', pays()));
    // Nouveau visiteur ? (indicateur gardé 13 mois maximum)
    var first = ls('bf_v_first');
    var age = first ? (Date.now() - Date.parse(first)) / 86400000 : Infinity;
    if (!(age < 395)) { paths.push('nouveaux'); ls('bf_v_first', new Date().toISOString().slice(0, 10)); }
  } else if (nb === 2) {
    paths.push('multi'); // visite de plus d'une page (pour le taux de rebond)
  }
  send(paths);

  // ── Actions (demande de réservation envoyée, clic téléphone…) ──
  var sentEvents = {};
  window.bfTrack = function (ev) {
    var k = key(ev);
    if (sentEvents[k] && /^(clic_|debut_)/.test(k)) return; // un clic de chaque type par page suffit
    sentEvents[k] = 1;
    send([fp('actions', k)]);
  };
  // Premier champ rempli dans un formulaire (pour voir combien commencent sans aller au bout)
  document.addEventListener('change', function (e) {
    var f = e.target.closest && e.target.closest('form[id]');
    if (f) bfTrack('debut_' + f.id);
  }, true);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/^tel:/i.test(h)) bfTrack('clic_telephone');
    else if (/^mailto:/i.test(h)) bfTrack('clic_email');
    else if (/^sms:|wa\.me|whatsapp/i.test(h)) bfTrack('clic_sms_whatsapp');
    else if (/google\.[a-z.]+\/maps|maps\.app\.goo|goo\.gl\/maps|waze\.com|maps\.apple/i.test(h)) bfTrack('clic_itineraire');
    else if (/facebook\.com|instagram\.com|tiktok\.com|youtube\.com/i.test(h)) bfTrack('clic_reseaux_sociaux');
    else if (/#reserv|#resa/i.test(h)) bfTrack('clic_reserver');
  }, true);
})();
