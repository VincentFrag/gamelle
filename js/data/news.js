// Nouveautés affichées dans Plus > Nouveautés. La plus récente en premier.
// Ajouter une entrée à chaque publication qui change quelque chose pour l'utilisateur.
export const NEWS = [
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
