# Gamelle : repas, courses et budget de la semaine

Application web installable (PWA) pour téléphone, tablette et ordinateur, petite sœur de [Fonte](https://github.com/VincentFrag/fonte). Elle permet de :

- **planifier la semaine** : midi et soir, plus un petit-déjeuner ou une collation les jours où on en prend. Le plat du soir est prévu en 2 portions, et l'app **propose** de garder la seconde pour la **gamelle du lendemain midi** (rien n'est ajouté sans accord) ;
- **se faire proposer des repas** selon son objectif, son temps de cuisine et son matériel (plaques, four, micro-ondes, Monsieur Cuisine), avec au plus une **version maison** d'un plat qu'on commande par semaine, et pas toutes les semaines ;
- **composer une assiette** simple (féculent, protéine, légume, **sauce légère**), ajouter un **dessert** à un repas, ou prévoir un **gâteau de la semaine** mangé en parts ;
- cocher **ce qu'on a** au frigo, au congélateur et au placard, et voir **ce qu'on peut cuisiner avec** ;
- suivre les **calories et les macros** (protéines, glucides, lipides) par repas et par jour, face à un objectif calculé ;
- connaître le **prix** de chaque repas, de la journée, de la semaine et du mois, et, si on coche l'option, l'**argent économisé** par rapport aux commandes en livraison ;
- obtenir la **liste de courses**, groupée par rayon et arrondie aux conditionnements du commerce, en retirant ce qu'on a déjà en **réserve**, avec les **fonds de placard** à racheter chaque semaine ou chaque mois ;
- suivre les **recettes** pas à pas en **mode cuisine** (écran allumé, minuteurs) ;
- ne pas oublier ses **rappels du jour**, tous facultatifs : **créatine**, **shaker de whey** ou **les siens** (vitamines, magnésium, médicament…) : la carte « Aujourd'hui » reste en couleur tant qu'ils ne sont pas cochés, avec la série en cours et les 7 derniers jours. Le shaker compte dans les calories et protéines du jour ;
- choisir son **objectif** : perdre, maintenir ou **prendre du poids**. Les calories visées et les propositions suivent (pas de soirs légers et une collation en plus en prise de poids), et le Bilan dit si le rythme est le bon ;
- passer en **petit budget** pour une fin de mois difficile (à la main, ou automatiquement les 10 derniers jours du mois) : des plats équilibrés autour de 1,50 à 2 € la portion, en partant de ce qu'on a ;
- recevoir un petit **coup de pouce** quand on a la flemme de cuisiner, avec les options les plus rapides ;
- **ajouter un aliment** en le cherchant sur **Open Food Facts** (par nom ou code-barres) : calories et macros se remplissent seules ;
- noter son **poids** (une pesée par jour, avec la liste des pesées, la moyenne sur 7 jours et la tendance). Les pesées de Gamelle restent dans Gamelle : rien n'est partagé avec Fonte.

L'app contient près de soixante plats, dont 24 végétariens (dont 5 plats petit budget et des versions maison de plats qu'on commande : burger, tikka masala, poke bowl, pizza…), 6 sauces légères, 11 desserts simples, 6 gâteaux et desserts de la semaine, des petits-déjeuners, des collations et plus de 130 aliments. On peut ajouter ses propres recettes et aliments.

---

## Tutoriels

| Planifier ta semaine | Courses et cuisine |
|---|---|
| ![Planifier ta semaine](docs/tutos/1-planifier-sa-semaine.gif) | ![Courses et cuisine](docs/tutos/2-courses-et-cuisine.gif) |
| **Ta journée et le resto** | **Bilan et objectif** |
| ![Ta journée et le resto](docs/tutos/3-aujourdhui-et-resto.gif) | ![Bilan et objectif](docs/tutos/4-bilan-et-objectif.gif) |
| ![Premiers pas](docs/tutos/5-premiers-pas.gif) | ![Tes rappels du jour](docs/tutos/6-rappels-du-jour.gif) |
| **Ta semaine et les recettes** | **Produits du commerce** |
| ![Ta semaine et les recettes](docs/tutos/7-semaine-et-recettes.gif) | ![Produits du commerce](docs/tutos/8-produits-du-commerce.gif) |
| **Importer une recette** | **Une recette dans ton assiette** |
| ![Importer une recette](docs/tutos/9-importer-une-recette.gif) | ![Une recette dans ton assiette](docs/tutos/10-assiette-avec-recette.gif) |

Ces vidéos sont aussi dans l'app : **Plus > Aide et tutoriels**.

## Installer l'app sur son téléphone

Gamelle n'est pas dans l'App Store ni le Play Store : c'est une app web qu'on ajoute à l'écran d'accueil. Elle s'ouvre alors en plein écran, avec son icône, et marche hors ligne. Les mêmes étapes sont dans l'app : **Plus > Installer sur ton téléphone**.

**iPhone ou iPad (Safari obligatoire)**
1. Ouvre l'adresse de l'app dans **Safari**.
2. Touche **Partager** (le carré avec une flèche vers le haut). S'il n'apparaît pas, touche d'abord **⋯**.
3. Touche **Sur l'écran d'accueil**, laisse **Ouvrir en tant qu'app web** activé, puis **Ajouter**.
4. Ouvre Gamelle depuis l'icône et connecte-toi dans **Plus > Compte et synchronisation**.

**Android (Chrome)**
1. Ouvre l'adresse de l'app dans **Chrome**.
2. Menu **⋮** > **Installer l'application** (ou **Ajouter à l'écran d'accueil**) > **Installer**.
3. Ouvre Gamelle depuis l'icône et connecte-toi.

**Ordinateur (Chrome ou Edge)** : icône d'installation à droite de la barre d'adresse. Gamelle s'ouvre dans sa propre fenêtre, comme un programme.

---

## Installation

Tu as besoin d'un compte [GitHub](https://github.com) et d'un projet [Supabase](https://supabase.com). Si Fonte est déjà en place, Gamelle s'installe dans le **même projet Supabase** : même compte, mais des données séparées, et pas de deuxième projet à créer.

### 1. Mettre les fichiers sur GitHub

1. Sur GitHub, clique sur **+** puis **New repository**. Nom : `gamelle`, visibilité **Public**, puis **Create repository**.
2. Sur la page du dépôt vide, clique sur **uploading an existing file**.
3. Glisse **le contenu** du dossier `gamelle` (les dossiers `css`, `js`, `icons`… et les fichiers `index.html`, `sw.js`…), pas le dossier lui-même. Puis **Commit changes**.

### 2. Mettre le site en ligne

1. Dans le dépôt, **Settings > Pages**.
2. Source : **Deploy from a branch** ; Branch : **main**, dossier **/ (root)**, puis **Save**.
3. Une à deux minutes plus tard, l'app est en ligne à l'adresse `https://TON-PSEUDO.github.io/gamelle/`.

### 3. Préparer la base de données

1. Dans Supabase, ouvre le projet de Fonte, puis **SQL Editor > New query**.
2. Colle tout le contenu de `supabase/schema.sql` et clique sur **Run**.
3. Le résultat doit afficher 1 ligne (`gamelle`) avec `rls_active = true`.

Le script ne touche à aucune table de Fonte. Il ajoute seulement une table `gamelle`.

### 4. Vérifier `config.js`

Le fichier contient l'adresse du projet et la clé **publique** (Project Settings > API Keys > *Publishable key*). Ce sont les mêmes que dans le `config.js` de Fonte. Ne mets jamais la clé *secret* ou *service_role*.

### 5. Se connecter et installer

1. Ouvre l'adresse de l'app, va dans **Plus > Compte et synchronisation** et connecte-toi avec ton compte Fonte.
2. Installe-la sur ton téléphone : voir [Installer l'app sur son téléphone](#installer-lapp-sur-son-téléphone).

### Mettre à jour

Remplace les fichiers modifiés sur GitHub (**Add file > Upload files**). À chaque nouvelle version, le numéro dans `sw.js` (`VERSION`) et dans `js/app.js` (`APP_VERSION`) doit changer : c'est ce qui déclenche la mise à jour sur les appareils.

---

## Premiers pas

1. **Plus > Profil et objectif** : sexe, âge, taille, activité et objectif. L'app en déduit les calories et protéines du jour.
2. **Plus > Préférences des menus** : temps de cuisine en semaine, versions maison par semaine, matériel, aliments à éviter, et ton rythme de commandes d'avant (panier moyen et nombre par semaine) pour le compteur d'économies.
3. **Semaine > Proposer la semaine**. Les midis qui suivent un plat du soir affichent « Gamelle proposée » : **Garder** l'ajoute, **Tout garder** les ajoute toutes. Touche un repas pour le changer, composer une assiette, ajouter un dessert, le remplacer par une commande ou un repas libre, ou ouvrir la recette.
4. **Courses > Ce que j'ai** : coche ce qu'il y a à la maison. **Qu'est-ce que je cuisine ?** propose des recettes et une assiette avec.
5. **Courses** : coche en rayon. En rentrant, **Ranger les articles cochés** met tout en réserve : le reste d'un paquet sera déduit des listes suivantes.
6. Le soir, **Cuisiner** ouvre le mode pas à pas. À la fin, le plat est marqué « cuisiné » et ses ingrédients sortent des réserves.

---

## Comment sont faits les calculs

- **Nutrition** : valeurs de la table Ciqual 2020 de l'Anses pour les ingrédients crus, sauf le skyr, la whey, le lait de coco allégé et le fromage frais type Philadelphia (moyennes d'étiquettes). Ce sont des ordres de grandeur.
- **Objectif** : métabolisme de base (formule de Mifflin-St Jeor) multiplié par le niveau d'activité, puis déficit ou surplus selon l'objectif. Protéines en g par kg de poids (1,8 par défaut), lipides à 28 % des calories, le reste en glucides.
- **Prix** : estimations moyennes en grande surface en France, modifiables dans **Plus > Prix des ingrédients**. Un repas coûte ce qu'on en mange ; la liste de courses arrondit aux paquets.
- **Économies** : sur les jours passés où des repas sont notés, chaque commande évitée par rapport à ton rythme d'avant compte pour la différence entre le panier moyen et le prix moyen d'un repas maison. Le compteur ne descend pas sous 0 €.

Gamelle donne des estimations et ne remplace pas l'avis d'un médecin ou d'un diététicien.

---

## Organisation du code

Pas de dépendance ni d'étape de compilation : du HTML, du CSS et des modules JavaScript.

| Fichier | Rôle |
| --- | --- |
| `js/data/ingredients.js` | Ingrédients : valeurs nutritionnelles, prix, conditionnements |
| `js/data/recipes.js` | Recettes de base (avec variantes Monsieur Cuisine) |
| `js/food.js` | Ingrédients et recettes fusionnés avec ceux de l'utilisateur, calculs par portion |
| `js/plan.js` | Planning, gamelle du lendemain, générateur de semaine, économies |
| `js/shop.js` | Liste de courses et réserves |
| `js/store.js`, `js/sync.js` | Stockage sur l'appareil et synchronisation Supabase |
| `js/views/` | Écrans |

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE) : utilisation et modification libres, sans usage commercial. Composants et données tiers : voir [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
