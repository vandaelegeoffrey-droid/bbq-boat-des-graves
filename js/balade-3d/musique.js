// ================================================================
// La petite musique de la balade : mélodie originale composée pour le site
// (aucun morceau existant, donc aucun droit à payer). Le fichier n'est
// téléchargé que si le visiteur lance la balade avec le son.
// ================================================================
const FICHIER = 'audio/balade-3d.mp3', DEBUT = .25, DUREE = 16 * 4 * 60 / 92, VOLUME = .45;      // la boucle commence après une courte marge

/** `regler(true)` fait entrer la musique en douceur, `regler(false)` la fait sortir. Le premier appel doit avoir lieu pendant un clic. */
export function creerMusique() {
  const Contexte = window.AudioContext || window.webkitAudioContext; if (!Contexte) return null;
  let ctx = null, volume = null, voulue = false, arret = 0;
  const fondre = v => { const t = ctx.currentTime; volume.gain.cancelScheduledValues(t); volume.gain.setTargetAtTime(v, t, v ? .5 : .12); };
  async function charger() {
    const r = await fetch(FICHIER); if (!r.ok) throw new Error('musique : ' + r.status); const octets = await r.arrayBuffer(), son = await new Promise((ok, non) => ctx.decodeAudioData(octets, ok, non));
    const s = ctx.createBufferSource(); s.buffer = son; s.loop = true; s.loopStart = DEBUT; s.loopEnd = DEBUT + DUREE; s.connect(volume); s.start(0, DEBUT); if (voulue) fondre(VOLUME);
  }
  return {
    regler(oui) {
      if (oui === voulue) return; voulue = oui; clearTimeout(arret);
      if (!oui) { fondre(0); arret = setTimeout(() => ctx.suspend(), 900); return; }
      if (!ctx) { ctx = new Contexte(); volume = ctx.createGain(); volume.gain.value = 0; volume.connect(ctx.destination); charger().catch(err => console.error(err)); }
      ctx.resume(); fondre(VOLUME);
    },
    etat: () => ctx ? [ctx.state, +volume.gain.value.toFixed(3)] : null,
  };
}
