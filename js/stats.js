// Onglet Statistiques de la page Gestion (inspiré du tableau de bord du lac de Podensac).
// Toutes les données viennent des réservations déjà chargées par admin.js : rien n'est relu dans Firestore.
window.StatsBF = (function () {
  const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const MOIS_COURT = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
  const MOYENS = { especes: '💵 Espèces', tpe: '💳 Carte', lien: '🔗 Lien', virement: '🏦 Virement', '': 'Non renseigné' };
  const SAISON = [2, 9]; // mars → octobre (0 = janvier)
  const PAGE = 20;

  let ctx = null;
  let annee = '';
  let calMois = null;
  const analyse = { du: '', au: '', statut: '', moyen: '', bateau: '', formules: new Set(), tri: 'date', sens: 1, page: 0, actif: false };

  const el = id => document.getElementById(id);
  const somme = (l, f) => l.reduce((s, r) => s + f(r), 0);
  const actives = r => r.status !== 'cancelled';
  const deAn = a => r => (r.date || '').startsWith(a);
  const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
  const reste = r => Math.max(0, ctx.prix(r) - ctx.paye(r));
  const nbBateaux = r => r.bateau === ctx.DEUX ? 2 : 1;
  const dateFr = d => { const [y, m, j] = d.split('-'); return `${j}/${m}/${y}`; };
  const jourSemaine = d => (ctx.deIso(d).getDay() + 6) % 7;
  const creeLe = r => r.createdAt && typeof r.createdAt.toDate === 'function' ? r.createdAt.toDate() : (r.createdAt && r.createdAt.seconds ? new Date(r.createdAt.seconds * 1000) : null);
  const cleClient = r => (r.email || '').trim().toLowerCase() || (r.tel || '').replace(/\D/g, '') || ctx.nomClient(r).toLowerCase();

  function evolution(cur, prev, monnaie) {
    if (!prev) return '';
    const d = Math.round(((cur - prev) / prev) * 100);
    return `<em class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)} % vs ${Number(annee) - 1}${monnaie ? ` (${ctx.euro(prev)})` : ` (${prev})`}</em>`;
  }

  // Barres horizontales cliquables : [{ libelle, valeur, sous, test }]
  function barres(zone, lignes, titre) {
    const box = el(zone);
    const max = Math.max(1, ...lignes.map(l => l.valeur));
    if (!lignes.some(l => l.valeur)) { box.innerHTML = '<p class="viz-vide">Pas encore de données.</p>'; return; }
    box.innerHTML = lignes.map((l, i) => `<button class="hb" data-i="${i}" ${l.test ? '' : 'disabled'}>
      <span class="hb__lib">${ctx.esc(l.libelle)}</span><span class="hb__val">${l.texte || ctx.euro(l.valeur)}${l.sous ? `<small>${ctx.esc(l.sous)}</small>` : ''}</span>
      <span class="hb__piste"><i style="width:${(l.valeur / max) * 100}%${l.couleur ? `;background:${l.couleur}` : ''}"></i></span></button>`).join('');
    box.onclick = e => { const b = e.target.closest('[data-i]'); if (b && lignes[b.dataset.i].test) ctx.detail(`${titre} · ${lignes[b.dataset.i].libelle} ${annee}`, lignes[b.dataset.i].test); };
  }

  function rendre(c) {
    ctx = c;
    const resas = ctx.reservations;
    const anCivil = String(new Date().getFullYear());
    const annees = [...new Set(resas.map(r => (r.date || '').slice(0, 4)).filter(Boolean).concat(anCivil))].sort();
    if (!annees.includes(annee)) {
      // Après la fin de saison (novembre, décembre), on affiche d'office la saison suivante si elle a déjà des réservations
      const prochaine = String(Number(anCivil) + 1);
      annee = new Date().getMonth() > SAISON[1] && resas.some(deAn(prochaine)) ? prochaine : annees.filter(a => resas.some(deAn(a))).find(a => a >= anCivil) || anCivil;
    }
    el('s-annees').innerHTML = annees.map(a => `<button class="${a === annee ? 'actif' : ''}" data-an="${a}">${a}</button>`).join('');

    const an = resas.filter(r => deAn(annee)(r) && actives(r));
    const prev = resas.filter(r => deAn(String(Number(annee) - 1))(r) && actives(r));
    const confirmees = an.filter(r => r.status === 'confirmed');
    const attente = an.filter(r => (r.status || 'pending') === 'pending');
    const annulees = resas.filter(r => deAn(annee)(r) && r.status === 'cancelled');
    const ca = somme(an, ctx.prix), caPrev = somme(prev, ctx.prix);
    const encaisse = somme(an, ctx.paye);
    const pers = somme(an, r => Number(r.nb) || 0), persPrev = somme(prev, r => Number(r.nb) || 0);
    const enAn = r => deAn(annee)(r) && actives(r);

    // ── Indicateurs ──
    const kpis = [
      { v: an.length, l: 'Réservations', s: `${confirmees.length} confirmées · ${attente.length} en attente`, c: 'eau', t: enAn, e: evolution(an.length, prev.length) },
      { v: ctx.euro(ca), l: 'Chiffre d\'affaires', c: 'orange', t: enAn, e: evolution(ca, caPrev, true) },
      { v: ctx.euro(encaisse), l: 'Déjà encaissé', s: `${pct(encaisse, ca)} % du CA`, c: 'ok', t: r => enAn(r) && ctx.paye(r) > 0 },
      { v: ctx.euro(ca - encaisse), l: 'Reste à encaisser', c: 'attente', t: r => enAn(r) && reste(r) > 0 },
      { v: ctx.euro(an.length ? ca / an.length : 0), l: 'Panier moyen', s: 'par réservation', c: 'orange', t: enAn },
      { v: pers, l: 'Personnes à bord', s: an.length ? `${(pers / an.length).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} en moyenne` : '', c: 'eau', t: enAn, e: evolution(pers, persPrev) },
      { v: ctx.euro(pers ? ca / pers : 0), l: 'Dépense par personne', c: 'ok', t: enAn },
      { v: annulees.length, l: 'Annulations', s: `${pct(annulees.length, annulees.length + an.length)} % des demandes`, c: 'danger', t: r => deAn(annee)(r) && r.status === 'cancelled' },
    ];
    el('kpis').innerHTML = kpis.map((k, i) => `<button class="kpi kpi--${k.c}" data-kpi="${i}"><strong>${ctx.esc(k.v)}</strong><span>${ctx.esc(k.l)}</span>${k.s ? `<small>${ctx.esc(k.s)}</small>` : ''}${k.e || ''}</button>`).join('');
    el('kpis').onclick = e => { const b = e.target.closest('[data-kpi]'); if (b) ctx.detail(`${kpis[b.dataset.kpi].l} ${annee}`, kpis[b.dataset.kpi].t); };

    // ── CA par mois (avec l'année précédente en fine barre grise) ──
    const parMois = ctx.MOIS.map((_, i) => an.filter(r => Number(r.date.slice(5, 7)) === i + 1));
    const prevMois = ctx.MOIS.map((_, i) => somme(prev.filter(r => Number(r.date.slice(5, 7)) === i + 1), ctx.prix));
    const maxMois = Math.max(1, ...parMois.map(l => somme(l, ctx.prix)), ...prevMois);
    el('mois').innerHTML = parMois.map((l, i) => {
      const v = somme(l, ctx.prix);
      if (!v && !prevMois[i] && (i < SAISON[0] || i > SAISON[1])) return '';
      return `<button class="rang rang--mois" data-mois="${i}" title="${ctx.MOIS[i]} ${annee} : ${ctx.euro(v)} · ${l.length} rés.${prevMois[i] ? ` · ${Number(annee) - 1} : ${ctx.euro(prevMois[i])}` : ''}">
        <span>${ctx.MOIS[i]}</span>
        <span class="rang__pile"><span class="rang__barre"><i style="width:${(v / maxMois) * 100}%"></i></span><span class="rang__prec"><i style="width:${(prevMois[i] / maxMois) * 100}%"></i></span></span>
        <span class="rang__val">${ctx.euro(v)} <small>· ${l.length} rés.</small></span></button>`;
    }).join('');
    el('mois').onclick = e => { const b = e.target.closest('[data-mois]'); if (b) ouvrirCalendrier(Number(b.dataset.mois)); };

    courbeCumul(an, prev);

    // ── Par formule ──
    barres('viz-formules', Object.entries(ctx.FORMULES).map(([f, d]) => {
      const l = an.filter(r => r.formule === f);
      return { libelle: d.nom, valeur: somme(l, ctx.prix), sous: `${l.length} rés.`, test: r => enAn(r) && r.formule === f };
    }).sort((a, b) => b.valeur - a.valeur), 'Formule');

    // ── Par bateau ──
    const groupesBateau = [['Martin Pêcheur', 'Le Martin-Pêcheur', 'var(--martin)'], ['Pic Vert', 'Le Pic Vert', 'var(--pic)'], [ctx.DEUX, 'Les deux bateaux', 'var(--eau)'], ['', 'Bateau à attribuer', 'var(--libre)']];
    barres('viz-bateaux', groupesBateau.map(([b, nom, couleur]) => {
      const t = r => b ? r.bateau === b : !ctx.BATEAUX[r.bateau] && r.bateau !== ctx.DEUX;
      const l = an.filter(t);
      return { libelle: nom, valeur: somme(l, ctx.prix), sous: `${l.length} sorties`, couleur, test: r => enAn(r) && t(r) };
    }), 'Bateau');

    // ── Jour de la semaine ──
    const parJour = JOURS.map((_, j) => an.filter(r => jourSemaine(r.date) === j));
    const maxJ = Math.max(1, ...parJour.map(l => somme(l, ctx.prix)));
    el('viz-jours').innerHTML = an.length ? `<div class="vb">${parJour.map((l, j) => `<button class="vb__col" data-j="${j}" title="${JOURS[j]} : ${ctx.euro(somme(l, ctx.prix))} · ${l.length} rés.">
      <span class="vb__val">${somme(l, ctx.prix) ? ctx.euro(somme(l, ctx.prix)) : ''}</span>
      <span class="vb__piste"><i class="${j >= 5 ? 'we' : ''}" style="height:${(somme(l, ctx.prix) / maxJ) * 100}%"></i></span>
      <span class="vb__lib">${JOURS[j]}</span><span class="vb__sous">${l.length} rés.</span></button>`).join('')}</div>` : '<p class="viz-vide">Pas encore de données.</p>';
    el('viz-jours').onclick = e => { const b = e.target.closest('[data-j]'); if (b) ctx.detail(`${JOURS[b.dataset.j]} ${annee}`, r => enAn(r) && jourSemaine(r.date) === Number(b.dataset.j)); };

    // ── Anticipation ──
    const delai = r => { const c = creeLe(r); return c ? Math.round((ctx.deIso(r.date) - new Date(c.getFullYear(), c.getMonth(), c.getDate())) / 864e5) : null; };
    const tranches = [['Moins d\'une semaine', 0, 6], ['1 à 4 semaines', 7, 29], ['1 à 3 mois', 30, 89], ['Plus de 3 mois', 90, 1e9]];
    const avecDelai = an.filter(r => delai(r) !== null && delai(r) >= 0);
    barres('viz-anticipation', tranches.map(([nom, a, b]) => {
      const t = r => { const d = delai(r); return d !== null && d >= a && d <= b; };
      const l = avecDelai.filter(t);
      return { libelle: nom, valeur: l.length, texte: `${l.length} rés.`, sous: `${pct(l.length, avecDelai.length)} %`, test: r => enAn(r) && t(r) };
    }), 'Réservé');
    if (avecDelai.length) {
      const moy = Math.round(somme(avecDelai, delai) / avecDelai.length);
      el('viz-anticipation').insertAdjacentHTML('beforeend', `<p class="viz-note">En moyenne, les clients réservent <strong>${moy} jours</strong> avant leur sortie.</p>`);
    }

    // ── Encaissements par moyen de paiement ──
    barres('viz-paiements', Object.entries(MOYENS).map(([m, nom]) => {
      const t = r => ctx.paye(r) > 0 && (r.moyenPaiement || '') === m;
      const l = an.filter(t);
      return { libelle: nom, valeur: somme(l, ctx.paye), sous: `${l.length} rés.`, test: r => enAn(r) && t(r) };
    }).filter(l => l.valeur), 'Paiement');

    // ── Canal : direct ou partenaire ──
    const codeDe = r => (window.PartenairesRules ? PartenairesRules.normalize(r.codePartenaire) : (r.codePartenaire || '').toUpperCase()) || '';
    const codes = [...new Set(an.map(codeDe).filter(Boolean))];
    barres('viz-canal', [{ libelle: 'Réservation directe', valeur: somme(an.filter(r => !codeDe(r)), ctx.prix), sous: `${an.filter(r => !codeDe(r)).length} rés.`, test: r => enAn(r) && !codeDe(r) }]
      .concat(codes.map(c => { const l = an.filter(r => codeDe(r) === c); return { libelle: `Partenaire ${c}`, valeur: somme(l, ctx.prix), sous: `${l.length} rés.`, test: r => enAn(r) && codeDe(r) === c }; }))
      .sort((a, b) => b.valeur - a.valeur), 'Canal');

    // ── Options vendues ──
    barres('viz-options', Object.entries(ctx.OPTIONS).map(([id, o]) => {
      const l = an.filter(r => (r.options || []).includes(id));
      return { libelle: o.nom, valeur: somme(l, r => o.prix * (o.boisson ? (r.quantites || {})[id] || 1 : o.forfait ? 1 : (Number(r.nb) || 0))), sous: `${l.length} fois`, test: r => enAn(r) && (r.options || []).includes(id) };
    }).filter(l => l.valeur).sort((a, b) => b.valeur - a.valeur), 'Option');

    rendreClients(an, enAn);
    rendreMatrice(an);
    rendreAcomptes();
    rendreAnalyse();
  }

  // Courbe du CA cumulé sur la saison (mars → octobre), comparée à l'année précédente
  function courbeCumul(an, prev) {
    const zone = el('viz-cumul');
    const debut = new Date(Number(annee), SAISON[0], 1), fin = new Date(Number(annee), SAISON[1] + 1, 0);
    const nbJours = Math.round((fin - debut) / 864e5) + 1;
    const serie = (liste, decal) => {
      const parJour = new Array(nbJours).fill(0);
      liste.forEach(r => { const d = ctx.deIso(r.date); d.setFullYear(d.getFullYear() + decal); const i = Math.round((d - debut) / 864e5); if (i >= 0 && i < nbJours) parJour[i] += ctx.prix(r); });
      let s = 0; return parJour.map(v => (s += v));
    };
    const cur = serie(an, 0), pre = serie(prev, 1);
    const max = Math.max(1, cur[nbJours - 1], pre[nbJours - 1]);
    if (!cur[nbJours - 1] && !pre[nbJours - 1]) { zone.innerHTML = '<p class="viz-vide">Pas encore de données.</p>'; return; }
    const W = 700, H = 210, G = 46, B = 22, T = 14;
    const x = i => G + (i / (nbJours - 1)) * (W - G - 10);
    const y = v => T + (1 - v / max) * (H - T - B);
    const auj = Math.round((new Date() - debut) / 864e5);
    const chemin = (s, a, b) => s.slice(a, b + 1).map((v, k) => `${k ? 'L' : 'M'}${x(a + k).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const coupe = Math.max(0, Math.min(nbJours - 1, auj));
    const graduations = [0, 0.25, 0.5, 0.75, 1].map(f => `<line class="lc-grille" x1="${G}" x2="${W - 10}" y1="${y(max * f)}" y2="${y(max * f)}"/><text class="lc-axe" x="${G - 6}" y="${y(max * f) + 3}" text-anchor="end">${Math.round(max * f).toLocaleString('fr-FR')} €</text>`).join('');
    const mois = [];
    for (let m = SAISON[0]; m <= SAISON[1]; m++) { const i = Math.round((new Date(Number(annee), m, 1) - debut) / 864e5); mois.push(`<text class="lc-axe" x="${x(i) + 4}" y="${H - 6}">${MOIS_COURT[m]}</text>`); }
    const futur = auj < nbJours - 1;
    zone.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="lc">${graduations}${mois.join('')}
      ${pre[nbJours - 1] ? `<path class="lc-prev" d="${chemin(pre, 0, nbJours - 1)}"/>` : ''}
      ${auj > 0 ? `<path class="lc-cur" d="${chemin(cur, 0, futur ? coupe : nbJours - 1)}"/>` : ''}
      ${futur ? `<path class="lc-cur lc-cur--futur" d="${chemin(cur, Math.max(0, coupe), nbJours - 1)}"/>` : ''}
      ${auj >= 0 && auj < nbJours ? `<line class="lc-auj" x1="${x(auj)}" x2="${x(auj)}" y1="${T}" y2="${H - B}"/>` : ''}
      <text class="lc-fin" x="${W - 12}" y="${y(cur[nbJours - 1]) - 6}" text-anchor="end">${ctx.euro(cur[nbJours - 1])}</text></svg>
      <div class="viz-legende"><span><i class="sw sw--cur"></i>${annee}${futur ? ' (pointillés : réservations à venir)' : ''}</span>${pre[nbJours - 1] ? `<span><i class="sw sw--prev"></i>${Number(annee) - 1} : ${ctx.euro(pre[nbJours - 1])}</span>` : ''}</div>
      ${pre[nbJours - 1] && auj >= 0 && auj < nbJours ? `<p class="viz-note">À date, ${annee} est à <strong>${ctx.euro(cur[coupe])}</strong> contre ${ctx.euro(pre[coupe])} l'an dernier au même jour.</p>` : ''}`;
  }

  function rendreClients(an, enAn) {
    const tous = ctx.reservations.filter(actives);
    const parClient = new Map();
    tous.forEach(r => { const k = cleClient(r); if (!parClient.has(k)) parClient.set(k, []); parClient.get(k).push(r); });
    const deLAnnee = new Map();
    an.forEach(r => { const k = cleClient(r); if (!deLAnnee.has(k)) deLAnnee.set(k, []); deLAnnee.get(k).push(r); });
    const fideles = [...deLAnnee.keys()].filter(k => parClient.get(k).length >= 2).length;
    const top = [...deLAnnee.entries()].map(([k, l]) => ({ k, l, ca: somme(l, ctx.prix) })).sort((a, b) => b.ca - a.ca).slice(0, 5);
    el('viz-clients').innerHTML = `<div class="cl-kpis"><div><b>${deLAnnee.size}</b><span>clients</span></div><div><b>${fideles}</b><span>déjà venus ou revenus</span></div><div><b>${pct(fideles, deLAnnee.size)} %</b><span>de fidélité</span></div></div>
      ${top.length ? `<table class="cl-table"><thead><tr><th>Meilleurs clients</th><th>Rés.</th><th>CA</th></tr></thead><tbody>${top.map((c, i) => `<tr data-i="${i}"><td>${ctx.esc(ctx.nomClient(c.l[0]))}</td><td>${parClient.get(c.k).length}</td><td>${ctx.euro(c.ca)}</td></tr>`).join('')}</tbody></table>` : '<p class="viz-vide">Pas encore de données.</p>'}`;
    el('viz-clients').onclick = e => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; const c = top[tr.dataset.i]; ctx.detail(`Client ${ctx.nomClient(c.l[0])}`, r => cleClient(r) === c.k); };
  }

  function rendreMatrice(an) {
    const mois = [];
    for (let m = SAISON[0]; m <= SAISON[1]; m++) mois.push(m);
    an.forEach(r => { const m = Number(r.date.slice(5, 7)) - 1; if (!mois.includes(m)) mois.push(m); });
    mois.sort((a, b) => a - b);
    const cell = (l, test, titre) => { const v = somme(l, ctx.prix); return `<td class="${v ? 'pos' : 'zero'}" ${v ? `data-t="${titre}"` : ''}>${v ? ctx.euro(v) : '—'}</td>`; };
    const tests = {};
    const lignes = Object.entries(ctx.FORMULES).map(([f, d]) => {
      const lf = an.filter(r => r.formule === f);
      return `<tr><td>${d.nom}</td>${mois.map(m => { const k = `${f}|${m}`; tests[k] = [`${d.nom} · ${ctx.MOIS[m]} ${annee}`, r => deAn(annee)(r) && actives(r) && r.formule === f && Number(r.date.slice(5, 7)) === m + 1]; return cell(lf.filter(r => Number(r.date.slice(5, 7)) === m + 1), 0, k); }).join('')}<td class="tot">${ctx.euro(somme(lf, ctx.prix))}</td></tr>`;
    });
    const total = `<tr class="total"><td>Total</td>${mois.map(m => `<td>${ctx.euro(somme(an.filter(r => Number(r.date.slice(5, 7)) === m + 1), ctx.prix))}</td>`).join('')}<td class="tot">${ctx.euro(somme(an, ctx.prix))}</td></tr>`;
    el('s-matrice').innerHTML = `<thead><tr><th>Formule</th>${mois.map(m => `<th>${MOIS_COURT[m]}</th>`).join('')}<th>Total</th></tr></thead><tbody>${lignes.join('')}${total}</tbody>`;
    el('s-matrice').onclick = e => { const td = e.target.closest('td[data-t]'); if (td) ctx.detail(tests[td.dataset.t][0], tests[td.dataset.t][1]); };
  }

  function rendreAcomptes() {
    const auj = ctx.iso(new Date());
    const l = ctx.reservations.filter(r => actives(r) && reste(r) > 0 && (r.date || '') >= auj && (r.status === 'confirmed'))
      .sort((a, b) => a.date.localeCompare(b.date));
    el('s-acomptes').innerHTML = l.length ? `<thead><tr><th>Date</th><th>Client</th><th>Formule</th><th class="num">Total</th><th class="num">Payé</th><th class="num">Reste</th></tr></thead>
      <tbody>${l.map(r => `<tr data-id="${ctx.esc(r.id)}"><td>${dateFr(r.date)}</td><td>${ctx.esc(ctx.nomClient(r))}</td><td>${ctx.esc((ctx.FORMULES[r.formule] || {}).nom || '')}</td><td class="num">${ctx.euro(ctx.prix(r))}</td><td class="num">${ctx.euro(ctx.paye(r))}</td><td class="num fort">${ctx.euro(reste(r))}</td></tr>`).join('')}
      <tr class="total"><td colspan="3">Total à encaisser</td><td class="num">${ctx.euro(somme(l, ctx.prix))}</td><td class="num">${ctx.euro(somme(l, ctx.paye))}</td><td class="num fort">${ctx.euro(somme(l, reste))}</td></tr></tbody>`
      : '<tbody><tr><td class="viz-vide">Aucune réservation confirmée à venir avec un solde dû.</td></tr></tbody>';
    el('s-acomptes').onclick = e => { const tr = e.target.closest('tr[data-id]'); if (tr) ctx.ouvrir(tr.dataset.id); };
  }

  // ── Calendrier d'un mois (CA par jour) ──
  function ouvrirCalendrier(m) { calMois = new Date(Number(annee), m, 1); el('s-cal').hidden = false; rendreCalendrier(); }
  function rendreCalendrier() {
    const an = calMois.getFullYear(), m = calMois.getMonth();
    const cle = `${an}-${String(m + 1).padStart(2, '0')}`;
    const duMois = ctx.reservations.filter(r => (r.date || '').startsWith(cle) && actives(r));
    const nbJ = new Date(an, m + 1, 0).getDate();
    const parJour = Array.from({ length: nbJ }, (_, j) => duMois.filter(r => Number(r.date.slice(8, 10)) === j + 1));
    const max = Math.max(1, ...parJour.map(l => somme(l, ctx.prix)));
    const ca = somme(duMois, ctx.prix);
    const sorties = somme(duMois, nbBateaux);
    const joursActifs = parJour.filter(l => l.length).length;
    el('s-cal-titre').textContent = `${ctx.MOIS[m]} ${an}`;
    el('s-cal-resume').innerHTML = [[ctx.euro(ca), 'chiffre d\'affaires'], [duMois.length, 'réservations'], [sorties, 'sorties bateau'], [somme(duMois, r => Number(r.nb) || 0), 'personnes'], [joursActifs, 'jours avec sortie'], [ctx.euro(somme(duMois, ctx.paye)), 'encaissé']]
      .map(([v, l]) => `<div><b>${ctx.esc(v)}</b><span>${l}</span></div>`).join('');
    const auj = ctx.iso(new Date());
    const decal = (new Date(an, m, 1).getDay() + 6) % 7;
    let html = JOURS.map((j, i) => `<span class="cal-dow${i >= 5 ? ' we' : ''}">${j}</span>`).join('');
    for (let i = 0; i < decal; i++) html += '<span></span>';
    parJour.forEach((l, j) => {
      const d = `${cle}-${String(j + 1).padStart(2, '0')}`;
      const v = somme(l, ctx.prix);
      const niv = v ? Math.min(4, Math.ceil((v / max) * 4)) : 0;
      const we = jourSemaine(d) >= 5;
      html += `<button class="cal-day niv-${niv}${we ? ' we' : ''}${d === auj ? ' auj' : ''}" data-d="${d}" ${l.length ? '' : 'disabled'} title="${l.map(r => `${(ctx.FORMULES[r.formule] || {}).nom || ''} · ${ctx.nomClient(r)} · ${ctx.euro(ctx.prix(r))}${(r.status || 'pending') === 'pending' ? ' (en attente)' : ''}`).join('\n')}">
        <span class="cal-num">${j + 1}</span>${l.length ? `<span class="cal-nb">${l.length} rés.</span><span class="cal-ca">${ctx.euro(v)}</span>` : '<span class="cal-rien">—</span>'}</button>`;
    });
    el('s-cal-grille').innerHTML = html;
  }
  function fermerCalendrier() { el('s-cal').hidden = true; }

  // ── Analyse personnalisée ──
  function rendreAnalyse() {
    el('a-formules').innerHTML = Object.entries(ctx.FORMULES).map(([f, d]) => `<button type="button" class="puce-choix${analyse.formules.has(f) ? ' actif' : ''}" data-f="${f}">${d.nom}</button>`).join('');
    if (!analyse.actif) { el('a-resultat').hidden = true; return; }
    const l = ctx.reservations.filter(r => {
      if (analyse.du && (r.date || '') < analyse.du) return false;
      if (analyse.au && (r.date || '') > analyse.au) return false;
      if (analyse.statut ? (r.status || 'pending') !== analyse.statut : r.status === 'cancelled') return false;
      if (analyse.moyen && (analyse.moyen === '_aucun' ? r.moyenPaiement : r.moyenPaiement !== analyse.moyen)) return false;
      if (analyse.bateau && r.bateau !== analyse.bateau) return false;
      if (analyse.formules.size && !analyse.formules.has(r.formule)) return false;
      return true;
    });
    const cles = { date: r => r.date || '', client: r => ctx.nomClient(r).toLowerCase(), formule: r => (ctx.FORMULES[r.formule] || {}).nom || '', nb: r => Number(r.nb) || 0, ca: ctx.prix, reste };
    l.sort((a, b) => { const x = cles[analyse.tri](a), y = cles[analyse.tri](b); return (x < y ? -1 : x > y ? 1 : 0) * analyse.sens; });
    const ca = somme(l, ctx.prix);
    el('a-resume').innerHTML = [[l.length, 'réservations'], [ctx.euro(ca), 'chiffre d\'affaires'], [ctx.euro(l.length ? ca / l.length : 0), 'panier moyen'], [somme(l, r => Number(r.nb) || 0), 'personnes'], [ctx.euro(somme(l, ctx.paye)), 'encaissé'], [ctx.euro(somme(l, reste)), 'reste à encaisser']]
      .map(([v, t]) => `<div class="kpi kpi--petit"><strong>${ctx.esc(v)}</strong><span>${t}</span></div>`).join('');
    const pages = Math.max(1, Math.ceil(l.length / PAGE));
    analyse.page = Math.min(analyse.page, pages - 1);
    const fl = k => analyse.tri === k ? (analyse.sens > 0 ? ' ▲' : ' ▼') : '';
    const cols = [['date', 'Date'], ['client', 'Client'], ['formule', 'Formule'], ['nb', 'Pers.'], ['ca', 'CA'], ['reste', 'Reste']];
    el('a-table').innerHTML = `<thead><tr>${cols.map(([k, t]) => `<th class="tri${['nb', 'ca', 'reste'].includes(k) ? ' num' : ''}" data-tri="${k}">${t}${fl(k)}</th>`).join('')}<th>Statut</th></tr></thead>
      <tbody>${l.slice(analyse.page * PAGE, (analyse.page + 1) * PAGE).map(r => `<tr data-id="${ctx.esc(r.id)}"><td>${dateFr(r.date || '----')}</td><td>${ctx.esc(ctx.nomClient(r))}</td><td>${ctx.esc((ctx.FORMULES[r.formule] || {}).nom || '')}</td><td class="num">${ctx.esc(r.nb || '')}</td><td class="num">${ctx.euro(ctx.prix(r))}</td><td class="num">${reste(r) ? ctx.euro(reste(r)) : 'soldé'}</td><td><span class="badge badge--${ctx.esc(r.status || 'pending')}">${ctx.esc(ctx.STATUTS[r.status || 'pending'] || '')}</span></td></tr>`).join('') || '<tr><td colspan="7" class="viz-vide">Aucune réservation ne correspond.</td></tr>'}</tbody>`;
    el('a-pages').innerHTML = pages > 1 ? `<button class="b" data-p="-1" ${analyse.page ? '' : 'disabled'}>‹</button><span>Page ${analyse.page + 1} / ${pages}</span><button class="b" data-p="1" ${analyse.page < pages - 1 ? '' : 'disabled'}>›</button>` : '';
    el('a-resultat').hidden = false;
  }

  function brancher(rafraichir) {
    el('s-annees').addEventListener('click', e => { const b = e.target.closest('[data-an]'); if (b) { annee = b.dataset.an; rafraichir(); } });
    el('s-cal').addEventListener('click', e => {
      if (e.target === el('s-cal') || e.target.closest('[data-fermer]')) { fermerCalendrier(); return; }
      const nav = e.target.closest('[data-pas]');
      if (nav) { calMois = new Date(calMois.getFullYear(), calMois.getMonth() + Number(nav.dataset.pas), 1); rendreCalendrier(); return; }
      if (e.target.closest('[data-liste]')) {
        const cle = `${calMois.getFullYear()}-${String(calMois.getMonth() + 1).padStart(2, '0')}`;
        fermerCalendrier(); ctx.detail(`${ctx.MOIS[calMois.getMonth()]} ${calMois.getFullYear()}`, r => (r.date || '').startsWith(cle) && actives(r)); return;
      }
      const jour = e.target.closest('[data-d]');
      if (jour) { const d = jour.dataset.d; fermerCalendrier(); ctx.detail(`Le ${dateFr(d)}`, r => r.date === d && actives(r)); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !el('s-cal').hidden) fermerCalendrier(); });
    el('a-formules').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; analyse.formules.has(b.dataset.f) ? analyse.formules.delete(b.dataset.f) : analyse.formules.add(b.dataset.f); b.classList.toggle('actif'); });
    el('a-form').addEventListener('submit', e => {
      e.preventDefault();
      Object.assign(analyse, { du: el('a-du').value, au: el('a-au').value, statut: el('a-statut').value, moyen: el('a-moyen').value, bateau: el('a-bateau').value, page: 0, actif: true });
      rendreAnalyse();
    });
    el('a-form').addEventListener('reset', () => { Object.assign(analyse, { du: '', au: '', statut: '', moyen: '', bateau: '', page: 0, actif: false }); analyse.formules.clear(); setTimeout(rendreAnalyse); });
    el('a-table').addEventListener('click', e => {
      const th = e.target.closest('[data-tri]');
      if (th) { analyse.sens = analyse.tri === th.dataset.tri ? -analyse.sens : 1; analyse.tri = th.dataset.tri; rendreAnalyse(); return; }
      const tr = e.target.closest('tr[data-id]'); if (tr) ctx.ouvrir(tr.dataset.id);
    });
    el('a-pages').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { analyse.page += Number(b.dataset.p); rendreAnalyse(); } });
  }

  return { rendre, brancher };
})();
