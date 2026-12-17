"""Jeu de données de DÉMONSTRATION (repris du prototype).

ATTENTION : les points de vente, les prix et les coordonnées ci-dessous sont
FICTIFS ou APPROXIMATIFS. Ils servent uniquement à développer et à tester.
Ils doivent être remplacés par les relevés de terrain du Niveau 2
(commande `importer_releves`) avant toute analyse présentée comme réelle.
"""
import random
from datetime import timedelta

from django.contrib.auth.hashers import make_password
from django.db import transaction
from django.utils import timezone

from catalogue.models import Categorie, PointVente, Produit, Quartier, Synonyme
from commun.demo_univers import charger_univers
from comptes.models import Utilisateur
from moteur.search import normaliser

from .models import Confirmation, RelevePrix

MOT_DE_PASSE_DEMO = "bertoua-demo-2027"   # comptes de démonstration uniquement

# Centre approximatif de Bertoua : 4.5785 N, 13.6846 E
QUARTIERS = [
    ("Centre commercial", 4.5785, 13.6846),
    ("Tigaza", 4.5850, 13.6930),
    ("Nkolbikon", 4.5700, 13.6760),
    ("Kpokolota", 4.5900, 13.6750),
    ("Mokolo", 4.5650, 13.6950),
    ("Ekombitié", 4.5960, 13.6880),
    ("Bonis", 4.5600, 13.6800),
    ("Enia", 4.5820, 13.7020),
]

CATEGORIES = ["Céréales et féculents", "Huiles et condiments", "Produits frais",
              "Protéines", "Hygiène et ménage", "Énergie", "Boissons et lait"]

# (nom, catégorie, unité de référence, quantité vendue, prix de base FCFA, synonymes)
PRODUITS = [
    ("Riz parfumé sac 25 kg", 0, "sac25kg", 1, 18500, ["riz", "rice", "sac de riz", "riz 25kg", "riz long grain"]),
    ("Riz au détail", 0, "kg", 1, 750, ["riz kilo", "riz vrac", "rice kg"]),
    ("Farine de blé", 0, "kg", 1, 700, ["farine", "flour", "farine boulangerie"]),
    ("Spaghetti paquet 500 g", 0, "piece", 1, 400, ["spaghetti", "pâtes", "macaroni", "pasta"]),
    ("Bâton de manioc", 0, "piece", 1, 100, ["baton de manioc", "miondo", "bobolo", "chikwangue"]),
    ("Plantain régime", 0, "piece", 1, 3500, ["plantain", "banane plantain", "régime de plantain"]),
    ("Macabo", 0, "kg", 1, 450, ["macabo", "cocoyam", "taro"]),
    ("Huile de palme raffinée 1 L", 1, "L", 1, 1300, ["huile", "huile raffinée", "oil", "huile de cuisine", "huile diamaor"]),
    ("Huile de palme rouge 1 L", 1, "L", 1, 900, ["huile rouge", "palm oil", "mbanga"]),
    ("Sucre en morceaux 1 kg", 1, "kg", 1, 900, ["sucre", "sugar", "sucre morceaux"]),
    ("Sel iodé 1 kg", 1, "kg", 1, 250, ["sel", "salt"]),
    ("Cube d'assaisonnement (boîte de 100)", 1, "piece", 1, 2500, ["cube", "maggi", "jumbo", "bouillon cube"]),
    ("Tomate (tas)", 2, "piece", 1, 500, ["tomate", "tomato", "tas de tomates"]),
    ("Oignon", 2, "kg", 1, 800, ["oignon", "onion", "oignons"]),
    ("Arachide décortiquée (seau)", 2, "piece", 1, 2000, ["arachide", "pistache", "groundnut", "peanut"]),
    ("Piment frais (tas)", 2, "piece", 1, 200, ["piment", "pepper", "pili pili"]),
    ("Poisson maquereau congelé", 3, "kg", 1, 1800, ["maquereau", "poisson", "mackerel", "poisson congelé", "kanga"]),
    ("Poisson fumé", 3, "piece", 1, 1500, ["poisson fumé", "smoked fish", "machoiron fumé"]),
    ("Viande de bœuf", 3, "kg", 1, 3000, ["viande", "boeuf", "beef", "viande de boeuf"]),
    ("Poulet de chair", 3, "piece", 1, 3500, ["poulet", "chicken", "poulet de chair"]),
    ("Œufs (plateau de 30)", 3, "piece", 1, 2700, ["oeufs", "œufs", "eggs", "plateau d'oeufs"]),
    ("Sardine boîte 125 g", 3, "piece", 1, 450, ["sardine", "sardines", "boîte de sardine"]),
    ("Savon de ménage (morceau)", 4, "piece", 1, 250, ["savon", "soap", "savon de lessive"]),
    ("Lessive en poudre 1 kg", 4, "kg", 1, 1200, ["lessive", "omo", "détergent", "washing powder"]),
    ("Gaz domestique 12,5 kg (recharge)", 5, "piece", 1, 6500, ["gaz", "bouteille de gaz", "gas", "recharge gaz"]),
    ("Pétrole lampant 1 L", 5, "L", 1, 700, ["pétrole", "petrole", "kerosene", "pétrole lampant"]),
    ("Charbon de bois (sac)", 5, "piece", 1, 4000, ["charbon", "charcoal", "sac de charbon"]),
    ("Lait en poudre 400 g", 6, "piece", 1, 2200, ["lait", "lait en poudre", "milk", "nido"]),
    ("Eau minérale 1,5 L", 6, "L", 1.5, 400, ["eau", "water", "eau minérale", "supermont"]),
    ("Café moulu 250 g", 6, "piece", 1, 1500, ["café", "coffee", "café moulu"]),
]

# Points de vente fictifs : (nom, type, taille, indice du quartier, facteur de prix)
POINTS_VENTE = [
    ("Marché central (étals)", "marche", "petit", 0, 0.95),
    ("Marché de Tigaza (étals)", "marche", "petit", 1, 0.93),
    ("Marché de Nkolbikon (étals)", "marche", "petit", 2, 0.94),
    ("Grossiste Démo Centre", "grossiste", "grand", 0, 0.88),
    ("Supermarché Démo", "supermarche", "grand", 0, 1.10),
    ("Supermarché Démo 2", "supermarche", "grand", 3, 1.08),
    ("Boutique Démo Tigaza", "boutique", "petit", 1, 1.03),
    ("Boutique Démo Nkolbikon", "boutique", "petit", 2, 1.02),
    ("Boutique Démo Kpokolota", "boutique", "petit", 3, 1.05),
    ("Boutique Démo Mokolo", "boutique", "petit", 4, 1.00),
    ("Boutique Démo Ekombitié", "boutique", "petit", 5, 1.04),
    ("Boutique Démo Bonis", "boutique", "petit", 6, 1.01),
    ("Boutique Démo Enia", "boutique", "petit", 7, 1.06),
    ("Dépôt Démo Mokolo", "grossiste", "grand", 4, 0.90),
]

SOURCES = ["terrain", "commercant", "utilisateur"]


@transaction.atomic
def charger_demo(n_jours_historique: int = 60, graine: int = 42, aujourd_hui=None) -> int:
    """Remplit une base vide avec le jeu de démonstration (reproductible). Retourne le nombre de relevés."""
    rng = random.Random(graine)
    aujourd_hui = (aujourd_hui or timezone.now()).replace(second=0, microsecond=0)
    cats = [Categorie.objects.create(nom=n) for n in CATEGORIES]
    quartiers = [Quartier.objects.create(nom=n, lat=la, lon=lo) for n, la, lo in QUARTIERS]
    produits = []
    for nom, cat, unite, _q, _p, syns in PRODUITS:
        p = Produit.objects.create(nom=nom, categorie=cats[cat], unite_ref=unite)
        # dédoublonnage insensible aux accents et ligatures (la collation MySQL confond « oeufs » et « œufs »)
        uniques = {normaliser(s): s for s in reversed(syns)}
        Synonyme.objects.bulk_create([Synonyme(produit=p, terme=s) for s in uniques.values()])
        produits.append(p)

    hache = make_password(MOT_DE_PASSE_DEMO)   # haché une seule fois : le chargement reste rapide

    def compte(nom, role, quartier, **extra):
        return Utilisateur.objects.create(username=nom, role=role, quartier=quartier, password=hache, **extra)

    compte("admin", "admin", quartiers[0], is_staff=True, is_superuser=True)
    enqueteur = compte("enqueteur1", "enqueteur", quartiers[0])
    compte("enqueteur2", "enqueteur", quartiers[1])
    consommateurs = [compte(f"client{i}", "consommateur", rng.choice(quartiers)) for i in range(1, 37)]

    pvs = []
    for v, (nom, typ, taille, qi, _f) in enumerate(POINTS_VENTE, start=1):
        _, la, lo = QUARTIERS[qi]
        proprio = compte(f"commercant{v}", "commercant", quartiers[qi])
        pvs.append(PointVente.objects.create(
            nom=nom, type=typ, taille=taille, quartier=quartiers[qi], proprietaire=proprio,
            lat=la + rng.uniform(-0.002, 0.002), lon=lo + rng.uniform(-0.002, 0.002)))

    n = 0
    for pv, (_nom, typ, _t, _qi, facteur) in zip(pvs, POINTS_VENTE):
        for p, (_n, cat, _u, qte, prix_base, _s) in zip(produits, PRODUITS):
            proba = 0.85 if typ in ("supermarche", "grossiste") else 0.7
            if typ == "marche" and cat in (4, 5):
                proba = 0.3
            if rng.random() > proba:
                continue
            n_releves = rng.randint(1, 5)
            jours = sorted(rng.sample(range(n_jours_historique), n_releves), reverse=True)
            tendance = rng.uniform(-0.05, 0.10)
            for j in jours:
                drift = 1 + tendance * (1 - j / n_jours_historique)
                bruit = rng.gauss(1, 0.04)
                prix = max(25, int(round(prix_base * facteur * drift * bruit / 25.0)) * 25)
                source = rng.choices(SOURCES, weights=[0.4, 0.3, 0.3])[0]
                contrib = (enqueteur if source == "terrain" else
                           pv.proprietaire if source == "commercant" else rng.choice(consommateurs))
                r = RelevePrix.objects.create(
                    produit=p, point_vente=pv, contributeur=contrib, prix=prix, quantite=qte, source=source,
                    disponible=rng.random() > 0.05,
                    date_releve=aujourd_hui - timedelta(days=j, hours=rng.randint(0, 10)))
                n += 1
                Confirmation.objects.bulk_create(
                    [Confirmation(releve=r, utilisateur=u)
                     for u in rng.sample(consommateurs, rng.randint(0, 4)) if u != contrib])
    charger_univers(rng, aujourd_hui)
    return n
