"""Données de DÉMONSTRATION FICTIVES pour les univers Locations et Coins sympas.

Les annonces, lieux, loyers et avis ci-dessous sont inventés : ils servent à développer
et à présenter les écrans. Ils doivent être remplacés par des données réelles.
"""
import random
from datetime import timedelta

from django.utils import timezone

from catalogue.models import Quartier
from comptes.models import Utilisateur
from lieux.models import Avis, Lieu
from locations.models import Annonce

# (type, titre, loyer bas, loyer haut, période, chambres, pièces, surface)
MODELES_ANNONCES = [
    ("chambre", "Chambre propre avec douche interne", 10000, 20000, "mois", 1, 1, 14),
    ("chambre", "Chambre meublée pour étudiant", 15000, 25000, "mois", 1, 1, 12),
    ("studio", "Studio moderne, cuisine équipée", 25000, 45000, "mois", 1, 2, 28),
    ("studio", "Studio meublé à la nuitée", 10000, 18000, "nuit", 1, 2, 25),
    ("appartement", "Appartement deux chambres, salon spacieux", 50000, 90000, "mois", 2, 4, 70),
    ("appartement", "Appartement trois chambres avec balcon", 80000, 130000, "mois", 3, 5, 95),
    ("maison", "Maison familiale avec cour", 80000, 150000, "mois", 3, 6, 140),
    ("maison", "Villa quatre chambres, clôturée", 150000, 250000, "mois", 4, 7, 220),
    ("local", "Local commercial en bordure de route", 30000, 80000, "mois", None, 1, 30),
    ("terrain", "Terrain clôturé pour stockage", 20000, 50000, "mois", None, None, 500),
    ("vehicule", "Pick-up avec chauffeur", 25000, 40000, "jour", None, None, None),
    ("materiel", "Chaises, bâches et sonorisation pour cérémonies", 5000, 25000, "jour", None, None, None),
]

# (nom, type, prix bas, prix haut, horaires, équipements, description)
LIEUX = [
    ("Le Jardin Démo", "restaurant", 2500, 7000, "tous les jours, 11 h – 23 h", ["terrasse", "wifi", "parking"],
     "Cuisine camerounaise et plats du jour servis en terrasse ombragée."),
    ("Saveurs de l'Est Démo", "restaurant", 2000, 5000, "lun.–sam., 10 h – 22 h", ["livraison", "paiement_mobile"],
     "Ndolè, poulet DG et poissons braisés, à emporter ou sur place."),
    ("Chez Maman Démo", "maquis", 1000, 3500, "tous les jours, 17 h – 1 h", ["musique", "terrasse"],
     "Poisson braisé, soya et ambiance du soir."),
    ("Grillades du Carrefour Démo", "maquis", 1000, 3000, "tous les jours, 16 h – minuit", ["paiement_mobile"],
     "Brochettes et plantain mûr à la braise, près du carrefour."),
    ("Café des Lettres Démo", "cafe", 500, 2500, "lun.–sam., 7 h – 20 h", ["wifi", "climatisation"],
     "Café, viennoiseries et coin calme pour travailler."),
    ("Pâtisserie Démo", "cafe", 300, 4000, "tous les jours, 7 h – 21 h", ["climatisation", "enfants"],
     "Gâteaux d'anniversaire sur commande et beignets chauds le matin."),
    ("Lounge Démo", "lounge", 2000, 10000, "jeu.–dim., 18 h – 3 h", ["musique", "climatisation", "parking"],
     "Cocktails, chicha et soirées à thème le week-end."),
    ("Parc municipal Démo", "parc", None, None, "tous les jours, 6 h – 19 h", ["enfants"],
     "Allées ombragées, aire de jeux et pelouse pour les familles."),
    ("Espace vert du Lac Démo", "parc", 0, 500, "tous les jours, 7 h – 18 h", ["enfants", "parking"],
     "Promenade au bord de l'eau, idéal le dimanche."),
    ("Fitness Club Démo", "sport", 10000, 25000, "lun.–sam., 6 h – 21 h", ["vestiaires", "coach", "climatisation"],
     "Musculation, cardio et cours collectifs. Prix : abonnement mensuel."),
    ("Salle Énergie Démo", "sport", 7000, 15000, "lun.–ven., 6 h – 20 h", ["vestiaires", "coach"],
     "Salle de quartier, boxe et renforcement. Prix : abonnement mensuel."),
    ("Piscine de l'Hôtel Démo", "piscine", 2000, 3500, "tous les jours, 9 h – 18 h", ["vestiaires", "enfants", "parking"],
     "Bassin extérieur ouvert au public, entrée à la journée."),
    ("Espace Jeux Démo", "loisirs", 1000, 5000, "mer.–dim., 14 h – 22 h", ["enfants", "climatisation"],
     "Jeux vidéo, baby-foot et anniversaires pour enfants."),
    ("Centre culturel Démo", "culture", 0, 3000, "mar.–sam., 9 h – 18 h", ["wifi", "climatisation"],
     "Bibliothèque, expositions et concerts le vendredi soir."),
]
COMMENTAIRES = ["Très bon accueil.", "Un peu d'attente le soir, mais ça vaut le coup.", "Propre et bien situé.",
                "Prix corrects pour la qualité.", "J'y retourne régulièrement.", "Ambiance agréable en famille.", ""]


def charger_univers(rng: random.Random, maintenant=None) -> tuple[int, int]:
    maintenant = maintenant or timezone.now()
    quartiers = list(Quartier.objects.all())
    clients = list(Utilisateur.objects.filter(role="consommateur"))
    commercants = list(Utilisateur.objects.filter(role="commercant"))
    annonces = []
    for i in range(48):
        t, titre, bas, haut, periode, ch, pieces, surf = rng.choice(MODELES_ANNONCES)
        q = rng.choice(quartiers)
        loyer = int(round(rng.uniform(bas, haut) / 2500)) * 2500
        a = Annonce(titre=titre, type_bien=t, quartier=q, lat=q.lat + rng.uniform(-.004, .004),
                    lon=q.lon + rng.uniform(-.004, .004), loyer=loyer, periode=periode,
                    caution_mois=rng.choice([1, 2, 3]) if periode == "mois" else None,
                    chambres=ch, pieces=pieces, surface_m2=surf, meuble=rng.random() < .35,
                    eau_electricite_incluses=rng.random() < .3, parking=rng.random() < .4,
                    gardiennage=rng.random() < .25,
                    disponible_le=(maintenant + timedelta(days=rng.randint(0, 40))).date(),
                    description=f"Annonce de démonstration (fictive) à {q.nom}. Visite sur rendez-vous.",
                    auteur=rng.choice(clients + commercants), valide=True)
        annonces.append(a)
    Annonce.objects.bulk_create(annonces)
    for nom, typ, pmin, pmax, horaires, eq, desc in LIEUX:
        q = rng.choice(quartiers)
        lieu = Lieu.objects.create(nom=nom, type=typ, quartier=q, lat=q.lat + rng.uniform(-.003, .003),
                                   lon=q.lon + rng.uniform(-.003, .003), prix_min=pmin, prix_max=pmax,
                                   horaires=horaires, equipements=eq, description=desc, valide=True)
        base = rng.uniform(3.2, 4.8)
        Avis.objects.bulk_create([
            Avis(lieu=lieu, auteur=u, note=max(1, min(5, round(rng.gauss(base, .8)))),
                 commentaire=rng.choice(COMMENTAIRES))
            for u in rng.sample(clients, rng.randint(2, 9))])
    return len(annonces), len(LIEUX)
