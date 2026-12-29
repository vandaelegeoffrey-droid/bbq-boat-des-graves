// ================================================================
// Ce que le visiteur choisit avant la balade : le créneau et le repas.
// Mêmes formules, horaires et plateaux que la page d'accueil (index.html) :
// si l'un change là-bas, le changer ici aussi.
// ================================================================

// film : secondes passées à table puis en balade ; lumiere : direction du soleil au départ et au retour ;
// soir : couleur de la lumière au départ et au retour (0 plein jour, 1 coucher de soleil) ; menu : repas proposé d'office
export const FORMULES = [
  { id: 'petit-dej', nom: 'Petit déjeuner', icone: '☕', duree: '1 h 30', debut: 9, fin: 10.5, film: [5, 3.5], menu: 'petit-dej', soir: [.4, .1], lumiere: [[.80, .42, .30], [.62, .60, .45]], final: 'Tout au bout, plus rien que les arbres, l\'eau et la fraîcheur du matin.' },
  { id: 'midi', nom: 'Déjeuner', icone: '🍽️', duree: '3 h', debut: 11.5, fin: 14.5, film: [6.5, 4], menu: 'grillades', soir: [0, 0], lumiere: [[.25, .80, .50], [-.45, .72, .53]], final: 'Tout au bout, plus rien que les arbres et l\'eau. L\'endroit parfait pour le café.' },
  { id: 'apres-midi', nom: 'Apéro', icone: '🥂', duree: '2 h', debut: 15.5, fin: 17.5, film: [5.5, 3.5], menu: 'apero', soir: [.05, .3], lumiere: [[-.55, .62, .50], [-.80, .48, .15]], final: 'Tout au bout, plus rien que les arbres, l\'eau et la douceur de l\'après-midi.' },
  { id: 'soiree', nom: 'Soirée', icone: '🌅', duree: '3 h', debut: 18, fin: 21, film: [6.5, 4], menu: 'grillades', soir: [.15, 1], lumiere: [[-.70, .58, .30], [-.80, .30, -.42]], final: 'Tout au bout, plus rien que les arbres, l\'eau et la lumière du soir.' },
  { id: 'journee', nom: 'Journée', icone: '🌞', duree: '8 h', debut: 9, fin: 17, film: [7.5, 5], menu: 'grillades', soir: [.35, .15], lumiere: [[.80, .42, .30], [-.75, .52, .30]], final: 'Tout au bout, plus rien que les arbres et l\'eau. Une journée entière pour en profiter.' },
];

// feu : on cuisine sur le grill (sinon il reste fermé) ; tasse : boissons du matin ; option : case cochée dans le formulaire
// creneaux : les seuls créneaux où ce repas est proposé (tous si absent)
// Petit déjeuner et apéro sont trop courts pour griller ; le matin, seuls pancakes et pain perdu se cuisent (même règle : data-creneaux dans index.html)
export const CUISSON = ['midi', 'soiree', 'journee'];
const MATIN = ['petit-dej', 'journee'];
export const MENUS = [
  { id: 'grillades', creneaux: CUISSON, nom: 'Vos grillades', icone: '🍢', feu: true, titre: 'Vos grillades, au milieu du lac', texte: 'Le barbecue est au centre de la table : on cuisine, on trinque, on discute, tout en avançant.' },
  { id: 'viande', creneaux: CUISSON, nom: 'Plateau viande', icone: '🥩', feu: true, option: 'bopt-viande', titre: 'Le plateau viande, prêt à griller', texte: 'Saucisse, merguez et brochette pour chacun, un accompagnement froid, les sauces et le pain. Vous n\'avez plus qu\'à griller.' },
  { id: 'apero', creneaux: ['apres-midi', ...CUISSON], nom: 'Apéro des Graves', icone: '🧀', option: 'bopt-apero-graves', titre: 'L\'Apéro des Graves, à partager', texte: 'Charcuterie, fromages, tapenade, pain et raisin, posés au milieu de la table. Il ne reste qu\'à trinquer.' },
  { id: 'petit-dej', creneaux: MATIN, nom: 'Matin tranquille', icone: '🥐', tasse: true, option: 'bopt-petit-dej', titre: 'Le petit déjeuner sur l\'eau', texte: 'Viennoiserie, cannelé, tartines, jus de fruits, café ou thé : le lac se réveille autour de vous.' },
  { id: 'pancakes', option: 'bopt-pancakes', creneaux: MATIN, nom: 'Matin pancakes', icone: '🥞', feu: true, tasse: true, titre: 'Vos pancakes, cuits sur l\'eau', texte: 'La pâte est prête : chacun verse et retourne ses pancakes au centre de la table. Autour : viennoiseries, fruits, miel et caramel.' },
  { id: 'pain-perdu', option: 'bopt-pain-perdu', creneaux: MATIN, nom: 'Matin pain perdu', icone: '🍞', feu: true, tasse: true, titre: 'Le pain perdu, doré à bord', texte: 'La brioche trempe, puis dore au centre de la table. Autour : viennoiseries, fruits, caramel et chantilly.' },
  { id: 'burger', option: 'bopt-burger', creneaux: CUISSON, nom: 'Burger à bord', icone: '🍔', feu: true, titre: 'Vos hamburgers, à composer à bord', texte: 'Les steaks grillent au centre de la table, chacun garnit son hamburger comme il l\'aime.' },
  { id: 'pizza', option: 'bopt-pizza', creneaux: CUISSON, nom: 'Pizza du lac', icone: '🍕', feu: true, titre: 'Vos pizzas, cuites sur l\'eau', texte: 'Un bar à garnitures pour inventer des pizzas toutes différentes. Elles cuisent sur la pierre, au centre de la table.' },
  { id: 'brunch', option: 'bopt-brunch', creneaux: ['midi'], nom: 'Brunch flottant', icone: '🍳', feu: true, tasse: true, titre: 'Un brunch au milieu du lac', texte: 'Œufs, bacon et pain perdu cuisent au centre de la table. Autour : pancakes, avocat, gâteaux et boissons chaudes.' },
  { id: 'sud-ouest', option: 'bopt-sud-ouest', creneaux: CUISSON, nom: 'Grand Sud-Ouest', icone: '🦆', feu: true, titre: 'Le Sud-Ouest, au milieu du lac', texte: 'Magret et aiguillettes grillent au centre de la table. Autour : foie gras, pommes de terre, salade aux noix et cabécou.' },
  { id: 'mer', option: 'bopt-mer', creneaux: CUISSON, nom: 'Plateau de la mer', icone: '🦀', titre: 'Le plateau de la mer, sur le lac', texte: 'Une araignée de mer entière au milieu, entourée de langoustines, de crevettes, d\'huîtres et de coquillages. Rien à cuire.' },
];
export const propose = (menu, formule) => !menu.creneaux || menu.creneaux.includes(formule.id);

/** 17.75 → « 17 h 45 », arrondi à cinq minutes. */
export function heureEcrite(h) { const m = Math.round(h * 12) * 5, r = m % 60; return `${Math.floor(m / 60)} h${r ? ' ' + String(r).padStart(2, '0') : ''}`; }
