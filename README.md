# PT26-27

Collaboration sur le projet tutoré année 2026-2027 UBe.

## BertouaPrix — application Django + React (MySQL)

Plateforme de recherche des offres prix-produit dans la ville de Bertoua (projet tutoré 2026-2027).
Ce dossier remplace le prototype FastAPI (`../plateforme/`), dont la logique métier est reprise.

> **Données de démonstration FICTIVES.** `charger_demo` remplit la base avec des points de vente,
> prix et coordonnées inventés. Les remplacer par les relevés de terrain du Niveau 2
> (`importer_releves`) avant toute analyse présentée comme réelle.

```
app-django/
├── backend/            Django 5 + Django REST Framework
│   ├── bertouaprix/    configuration (settings, urls)
│   ├── comptes/        utilisateurs et rôles (consommateur, commerçant, enquêteur, admin), JWT
│   ├── catalogue/      catégories, produits, synonymes locaux, quartiers, points de vente
│   ├── releves/        relevés de prix datés, confirmations, alertes, notifications, import CSV
│   ├── moteur/         recherche tolérante, score, panier optimal (PuLP), équité — sans dépendance à Django
│   └── tests/          51 tests (pytest)
├── frontend/           React 19 + Vite, application web progressive (hors connexion)
└── data/modele_releves.csv   modèle du fichier de relevés terrain
```

## 1. Back-end

Prérequis : Python 3.11+, MySQL 8 (ou MariaDB 10.6+).

```sql
-- dans MySQL, une seule fois
CREATE DATABASE bertouaprix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'bertouaprix'@'localhost' IDENTIFIED BY 'votre-mot-de-passe';
GRANT ALL ON bertouaprix.* TO 'bertouaprix'@'localhost';
GRANT ALL ON test_bertouaprix.* TO 'bertouaprix'@'localhost';   -- pour les tests
```

```bash
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows : .venv\Scripts\activate
pip install -r requirements.txt
cp .env.exemple .env                                    # puis renseigner MYSQL_PASSWORD, etc.
python manage.py migrate
python manage.py charger_demo                           # jeu de démonstration FICTIF
python manage.py runserver
```

Base déjà remplie avant l'arrivée des univers Locations et Coins sympas ? Après `migrate`, ajoutez seulement
leurs données fictives (les prix ne sont pas touchés) :

```bash
python manage.py charger_demo_univers
```

- API : http://127.0.0.1:8000/api/ — documentation interactive : http://127.0.0.1:8000/api/docs/
- Administration : http://127.0.0.1:8000/admin/ (validation des points de vente, catalogue, synonymes)
- Comptes de démonstration : `admin`, `enqueteur1`, `client1`, `commercant1`…, mot de passe `bertoua-demo-2027`.

Sans variable `MYSQL_DATABASE`, Django se replie sur SQLite (pratique pour un essai rapide).

**Windows** : `pip install mysqlclient` télécharge une version précompilée. Sous Linux, installer
d'abord `default-libmysqlclient-dev pkg-config` (Debian/Ubuntu).

**PuLP** doit rester en version 2.x (`pulp<3`) : la 3 a changé d'API et ne fournit plus le solveur CBC.

### Import des relevés de terrain (Niveau 2)

```bash
python manage.py importer_releves releves.csv --essai     # vérifie tout, n'enregistre rien
python manage.py importer_releves releves.csv             # importe (tout ou rien)
python manage.py importer_releves releves.csv --partiel   # importe les lignes valides malgré des erreurs
```

- Séparateur `,` ou `;` (Excel), encodage UTF-8 ou Windows-1252, dates `2026-12-18T09:30` ou `18/12/2026 09:30`.
- Le produit est reconnu par son nom ou une appellation locale (« bobolo », « kanga »…). Sinon, une
  suggestion est donnée ; `--creer-produits` l'ajoute dans la catégorie « À classer ».
- Le quartier doit exister dans l'administration. Un point de vente inconnu est créé.
- Colonnes facultatives `lat`, `lon` : position GPS du point de vente (sinon, centre du quartier).
- Relancer l'import ne crée pas de doublons.

### Images (produits et points de vente)

- **Tableau de bord** (`/admin/`) : image de chaque produit, photo de chaque point de vente, avec aperçu ;
  rubrique « Images proposées » pour accepter ou refuser les photos envoyées par les commerçants
  (action « Accepter : devient l'image du produit »).
- **Espace commerçant** : photo de sa boutique (publiée tout de suite) et propositions de photos de
  produits (publiées après validation).
- Chaque image est contrôlée (JPEG, PNG ou WebP, 5 Mo au plus), redressée, réduite à 800 px et
  recompressée en WebP (quelques dizaines de Ko) : adapté aux téléphones et aux petits forfaits.
- Les fichiers sont rangés dans `backend/media/` (variable `DJANGO_MEDIA_ROOT`) et MySQL garde leur
  chemin. C'est la pratique recommandée avec Django : la base reste légère et rapide à sauvegarder,
  et le serveur web (nginx) sert les images directement. En production, sauvegarder aussi ce dossier.

### Tests

```bash
python -m pytest            # 51 tests ; sur MySQL si .env est configuré, sinon SQLite
```

## 2. Front-end

Prérequis : Node.js 20+.

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173 (les appels /api sont relayés vers Django sur le port 8000)
npm run build        # version de production dans dist/ (service worker inclus)
```

Écrans : accueil (carrousel, bonnes affaires, catégories, types de points de vente), recherche,
fiche produit (offres classées, carte, profils « équilibré / moins cher / plus proche », courbe
30 jours, alerte), panier optimal (« coût minimal » et « une seule boutique »), alertes et
notifications, connexion et inscription, espace commerçant (points de vente, publication des prix).

Thème bleu (#008ECC) et blanc repris de la maquette Figma fournie, animations légères (apparition au défilement, survol des cartes,
carrousel, tracé de la courbe), désactivées si le téléphone demande de réduire les animations.

### Trois univers

| Univers | Adresse | Palette | Particularités |
| --- | --- | --- | --- |
| Alimentation | `/` | bleu #008ECC (maquette) | comparaison des prix, panier optimal, alertes |
| Locations | `/locations` | terre cuite #B4572F sur sable | maisons, studios, locaux, véhicules, matériel ; écart au loyer médian du quartier |
| Coins sympas | `/coins-sympas` | émeraude #12876A | restaurants, maquis, parcs, sport ; notes en étoiles et avis |

Les couleurs passent de l'une à l'autre en fondu quand on change d'univers. Les listes déroulantes (quartier, filtres,
formulaires) sont dessinées pour l'application : recherche intégrée au-delà de 7 choix, navigation au clavier.
Les icônes sont des tracés au trait faits pour l'application, sans emoji.

## 3. Principaux points d'accès de l'API

| Méthode | Chemin | Rôle |
| --- | --- | --- |
| POST | `/api/auth/inscription/`, `/api/auth/jeton/`, `/api/auth/jeton/rafraichir/` | comptes et jetons JWT |
| GET | `/api/recherche/?q=&quartier_id=&quantite=&w_prix=…` | recherche tolérante + offres classées |
| GET | `/api/produits/{id}/offres/`, `/api/produits/{id}/historique/` | offres, historique 30 jours, prix repère |
| GET | `/api/bonnes-affaires/` | produits sous leur prix repère |
| POST | `/api/panier/` | paniers « coût minimal » et « une seule boutique » |
| POST | `/api/releves/`, `/api/releves/{id}/confirmer/` | publier ou confirmer un prix |
| CRUD | `/api/alertes/`, `/api/notifications/` | alertes de prix dans l'application |
| CRUD | `/api/points-vente/`, `/api/produits/`, `/api/quartiers/`… | catalogue |
| GET | `/api/statistiques/equite/` | exposition des petits vendeurs (admin) |
| CRUD | `/api/locations/annonces/?type_bien=&quartier=&loyer_max=&tri=` | annonces de location (publiées après validation) |
| GET | `/api/locations/annonces/reperes/` | loyer médian par type de bien, quartier et durée |
| POST | `/api/locations/annonces/{id}/photos/` | ajouter une photo (8 au plus) |
| CRUD | `/api/lieux/?type=restaurant,maquis&note_min=&equipement=` | coins sympas (restaurants, parcs, sport…) |
| POST | `/api/lieux/{id}/avis/` | noter un lieu (une note par personne, modifiable) |

## 4. Choix à signaler dans le rapport

- **Coût rendu** : le score compare le prix de la quantité voulue + l'aller-retour en moto-taxi
  (forfait 150 FCFA + 50 FCFA/km par trajet, valeurs PROVISOIRES à remplacer par des tarifs relevés,
  variables `BP_TRANSPORT_*`). Le panier optimal utilise le même coût de trajet par point de vente visité.
- **Relevés jamais écrasés** : l'offre courante est le dernier relevé d'un couple (produit, point de
  vente) ; l'historique et le prix repère (médiane sur 30 jours) en découlent.
- **Contrôle de vraisemblance** : un prix 5 fois supérieur ou inférieur à la médiane actuelle est refusé.
- **Points de vente des commerçants** : visibles après validation par un administrateur.
- **Équité** : le reclassement du prototype (Ghazalbash et al., 2026) est appliqué par défaut
  (`equitable=false` pour le désactiver).
