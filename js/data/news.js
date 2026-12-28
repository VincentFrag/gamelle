// Nouveautés affichées dans Plus > Nouveautés. La plus récente en premier.
// Ajouter une entrée à chaque publication qui change quelque chose pour l'utilisateur.
export const NEWS = [
  { v: '1.20.1', date: '2026-12-28', items: [
    'Export PDF : l’adresse du site n’apparaît plus en bas des pages.',
  ] },
  { v: '1.20.0', date: '2026-12-28', items: [
    'Exporter une recette en PDF : sur la recette, menu ⋮ > « Exporter en PDF ». Pour toutes les tiennes : Recettes > Mes recettes, bouton en bas.',
  ] },
  { v: '1.19.1', date: '2026-12-28', items: [
    'Import de recette mieux reconnu : mots collés (« 2oignons »), beurre, sucre, persil, lardons, vin, bœuf à braiser, bouillon en centilitres. Une phrase n’est plus prise pour le titre.',
    'Captures avec deux colonnes, des vignettes ou un tableau : les ingrédients ne se mélangent plus. Le titre est repéré à sa taille.',
    'Trois aliments en plus : bœuf à braiser, vin rouge, vin blanc.',
  ] },
  { v: '1.19.0', date: '2026-12-23', items: [
    'Trois nouveaux tutoriels : produits du commerce, importer une recette, une recette dans ton assiette. Les anciennes vidéos sont refaites avec l’appli d’aujourd’hui.',
  ] },
  { v: '1.18.1', date: '2026-12-23', items: [
    'Correction : « Compte et synchronisation » affichait une erreur au lieu de l’écran.',
  ] },
  { v: '1.18.0', date: '2026-12-23', items: [
    'Assiette composée : tu peux ajouter une recette à côté, par exemple ta ratatouille avec des pâtes et un œuf. Choix « Avec une de tes recettes ».',
  ] },
  { v: '1.17.3', date: '2026-12-23', items: [
    'Import de recette : les étapes sont mieux nettoyées (symboles du Thermomix mal lus, phrases coupées en deux).',
  ] },
  { v: '1.17.2', date: '2026-12-23', items: [
    'Une recette enregistrée sans ingrédients peut être réparée en un bouton : « Retrouver les ingrédients dans les étapes ».',
  ] },
  { v: '1.17.1', date: '2026-12-23', items: [
    'Import de recette : si la liste d’ingrédients manque, ils sont relevés dans les étapes. Moins de symboles parasites.',
  ] },
  { v: '1.17.0', date: '2026-12-23', items: [
    'Importer une recette depuis une capture d’écran : Recettes > Nouvelle > « Importer une capture d’écran ». La lecture se fait sur ton appareil.',
  ] },
  { v: '1.16.1', date: '2026-12-23', items: [
    'Recette collée : les textes copiés des sites (quantité et nom sur deux lignes, notes, ustensiles, « Ingrédients pour 4 personnes ») sont mieux lus.',
  ] },
  { v: '1.16.0', date: '2026-12-23', items: [
    'Nouvelle recette : « Coller ou scanner une recette » remplit le nom, les ingrédients et les étapes à partir d’un texte copié.',
    '10 recettes simples en plus : ratatouille, soupe de légumes, soupe de tomates, omelette courgettes-feta, gratin de courgettes, steak-purée, escalope aux champignons, pâtes sauce tomate, croque-monsieur, taboulé au poulet.',
  ] },
  { v: '1.15.1', date: '2026-12-22', items: [
    'Bilan : la tendance du poids n’apparaît qu’après 2 semaines de pesées. Sur quelques jours, elle annonçait des pertes impossibles.',
    'Bilan : la moyenne de calories précise sur combien de jours notés elle est calculée.',
  ] },
  { v: '1.15.0', date: '2026-12-22', items: [
    'La carte « Aujourd’hui » montre les calories du jour, les protéines, glucides et lipides face à ton objectif, et leur répartition.',
  ] },
  { v: '1.14.0', date: '2026-12-22', items: [
    'Desserts, petit-déj, collations, craquages, sauces et produits du commerce : la quantité s’affiche en grammes (ou ml) et se tape directement. Plus de « portion » à deviner.',
  ] },
  { v: '1.13.0', date: '2026-12-10', items: [
    'Nouveau bouton « Se déconnecter partout » dans Plus > Compte : en cas de téléphone perdu ou prêté, il ferme ta session sur tous tes appareils, dans Gamelle comme dans Fonte.',
    'Nouveau mot de passe : 10 caractères minimum, comme dans Fonte.',
  ] },
  { v: '1.12.3', date: '2026-12-07', items: [
    'Étapes de cuisine relues : riz, quinoa et boulgour (grande casserole d’eau bouillante salée, puis égouttés), lentilles avec la quantité d’eau, riz lancé au bon moment dans les plats qui mijotent longtemps (curry coco, dahl, tikka), semoule versée dans l’eau dans le bon sens.',
  ] },
  { v: '1.12.2', date: '2026-12-07', items: [
    'Mode cuisine : les quantités d’eau écrites dans les étapes (semoule, bouillon…) suivent maintenant le nombre de portions. Semoule : autant de ml d’eau que de grammes, hors du feu, avec un filet d’huile.',
  ] },
  { v: '1.12.1', date: '2026-12-04', items: [
    'Produits du commerce : plusieurs produits dans un même repas, chacun avec sa quantité (− et +), et un prix total facultatif. « Modifier » sur le repas permet d’y revenir.',
  ] },
  { v: '1.12.0', date: '2026-12-04', items: [
    'Midi ou soir, « Produit du commerce » dans le menu d’un repas : cherche un plat préparé ou un sandwich par son nom ou son code-barres, ses calories et macros viennent d’Open Food Facts.',
  ] },
  { v: '1.11.0', date: '2026-12-04', items: [
    'Écran Recettes réorganisé : en haut, le type de recette (Plats, Petits-déj, Collations, Desserts, Gâteaux, Sauces, Mes recettes) ; en dessous, des critères à combiner (Végétarien + 25 min max, par exemple).',
    'Bouton « Nouvelle » bien visible pour créer ta recette.',
    'La recherche fouille toutes les recettes et range les résultats par type.',
    'Les aliments et leurs prix restent dans Plus > Aliments et prix.',
  ] },
  { v: '1.10.1', date: '2026-12-04', items: [
    'Recettes : quand un filtre mélange plusieurs types (Végétarien, 25 min max…), la liste est rangée en Plats, Petits-déj, Collations, Desserts et Sauces.',
    'Le premier lancement et les vidéos ne cochent plus créatine ni whey d’office.',
  ] },
  { v: '1.10.0', date: '2026-12-04', items: [
    'Créatine et whey sont maintenant des rappels comme les autres : tu les ajoutes, renommes ou supprimes dans Plus > Préférences des menus.',
    'N’importe quel rappel peut compter dans tes calories et protéines (whey, gainer…). Le + sur la carte « Aujourd’hui » ajoute une prise.',
    'Aide et tutoriels : explications rangées par thème, en sections à ouvrir.',
    '3 nouvelles vidéos : premiers pas, rappels du jour, semaine et recettes.',
  ] },
  { v: '1.9.0', date: '2026-12-04', items: [
    'La semaine s’affiche jour par jour : touche un jour dans le bandeau du haut, ou « Tout » pour voir la semaine entière.',
    'Créatine et whey deviennent des rappels facultatifs, comme les tiens (Plus > Préférences des menus).',
    'La comparaison avec les commandes en livraison ne s’affiche que si tu coches « Comparer avec mes commandes » dans les préférences.',
    '23 nouvelles recettes, dont 16 végétariennes : curry de pois chiches, chili sin carne, tofu au sésame, gnocchis ricotta-épinards, butternut-lentilles-chèvre…',
    'Le menu d’un repas met en avant Cuisiner, Remplacer, Déplacer et Retirer ; le reste est sous « Plus d’options ».',
    'Carte « Aujourd’hui » plus compacte, bouton « Proposer » écrit en toutes lettres, onglet Plus rangé en 3 groupes, un seul message à la fois.',
    'Nouveau compte : un premier lancement en 3 étapes pour tout régler.',
  ] },
  { v: '1.8.0', date: '2026-12-04', items: [
    'Tes propres rappels dans la carte « Aujourd’hui » : vitamines, magnésium, médicament… (Plus > Préférences des menus, « Tes autres rappels »).',
    'Objectif « Prendre » du poids avec un surplus réglable, et « Maintenir » mieux expliqué. En prise de poids, pas de soirs légers et une collation proposée les jours où il manque des calories.',
    'Le Bilan te dit si ton poids évolue au bon rythme pour ton objectif, et de combien ajuster sinon.',
    'Plus > Aide et tutoriels : 4 courtes vidéos pour prendre l’app en main.',
    'Plus > Installer sur ton téléphone : les étapes pour iPhone, Android et ordinateur.',
    'Sécurité renforcée : la page n’accepte plus que ses propres scripts.',
  ] },
  { v: '1.7.0', date: '2026-11-28', items: [
    'Plus > Compte : tu peux changer ton mot de passe.',
    'Plus > Nouveautés : cet écran, pour voir ce qui change à chaque mise à jour.',
  ] },
  { v: '1.6.2', date: '2026-11-26', items: [
    'Garde la gamelle du dimanche soir pour lundi midi : une ligne « Lundi midi » apparaît sous dimanche.',
  ] },
  { v: '1.6.1', date: '2026-11-26', items: [
    'Bouton ⋮ sur chaque jour : « Effacer les propositions de ce jour » ou « Vider ce jour ».',
  ] },
  { v: '1.6.0', date: '2026-11-26', items: [
    'Déplace un repas : maintiens-le appuyé puis fais-le glisser sur un autre jour. Les deux s’échangent si la place est prise.',
    'Bouton mélange : « Effacer les propositions » ou « Vider la semaine ».',
  ] },
  { v: '1.5.7', date: '2026-11-18', items: [
    'Case « Remboursé (note de frais) » sur un repas libre ou une commande : le prix ne compte pas dans tes dépenses, et le Bilan récapitule le montant à te faire rembourser.',
  ] },
  { v: '1.5.6', date: '2026-11-18', items: [
    'Sur téléphone, une fenêtre remonte quand tu touches un champ, pour que le clavier ne le cache pas.',
  ] },
  { v: '1.5.4', date: '2026-11-18', items: [
    'Repas libre et commande : ajoute les protéines, glucides et lipides à la main.',
  ] },
  { v: '1.5.3', date: '2026-11-18', items: [
    'La ligne d’un repas affiche le plat seul, et le dessert a sa propre ligne avec ses kcal.',
    'Riz, pâtes, semoule : l’assiette indique « g cru » et l’équivalent une fois cuit.',
  ] },
];

export const LATEST = NEWS[0].v;
