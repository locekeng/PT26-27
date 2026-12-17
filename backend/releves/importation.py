"""Import des relevés de terrain du Niveau 2 (fichier CSV).

Colonnes obligatoires (modèle : data/modele_releves.csv) :
    produit, point_vente, type_point_vente, taille, quartier, prix_fcfa, quantite,
    unite, disponible, date_releve, enqueteur
Colonnes facultatives : lat, lon (position du point de vente), telephone.

Règles :
- le produit est retrouvé par son nom ou une appellation locale (accents et casse ignorés) ;
  sinon la ligne est en erreur, avec une suggestion, sauf option creer_produits ;
- le quartier doit exister (il porte les coordonnées par défaut) ;
- un point de vente inconnu est créé ; sans lat/lon, il est placé au centre du quartier ;
- une ligne identique déjà importée (produit, point de vente, date, prix) est ignorée,
  ce qui permet de relancer l'import sans doublons ;
- par défaut, tout ou rien : s'il y a une erreur, rien n'est enregistré.
"""
import csv
import io
from dataclasses import dataclass, field
from datetime import datetime

from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from catalogue.models import Categorie, PointVente, Produit, Quartier, Synonyme
from comptes.models import Utilisateur
from moteur.search import normaliser
from moteur.services import index

from .models import RelevePrix

COLONNES = ["produit", "point_vente", "type_point_vente", "taille", "quartier", "prix_fcfa",
            "quantite", "unite", "disponible", "date_releve", "enqueteur"]
UNITES = {"kg": "kg", "kilo": "kg", "l": "L", "litre": "L", "piece": "piece", "pièce": "piece",
          "unite": "piece", "sac25kg": "sac25kg", "sac 25 kg": "sac25kg"}
TYPES = {"marche": "marche", "marché": "marche", "boutique": "boutique", "supermarche": "supermarche",
         "supermarché": "supermarche", "grossiste": "grossiste"}
FORMATS_DATE = ["%Y-%m-%dT%H:%M", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d",
                "%d/%m/%Y %H:%M", "%d/%m/%Y"]
VRAI = {"1", "oui", "o", "true", "vrai", "yes", "x"}
FAUX = {"0", "non", "n", "false", "faux", "no", ""}


class _Annuler(Exception):
    pass


@dataclass
class Rapport:
    lignes: int = 0
    importees: int = 0
    doublons: int = 0
    points_vente_crees: list = field(default_factory=list)
    produits_crees: list = field(default_factory=list)
    erreurs: list = field(default_factory=list)   # (n° de ligne, message)
    enregistre: bool = False

    def resume(self) -> str:
        etat = "enregistré" if self.enregistre else "RIEN N'A ÉTÉ ENREGISTRÉ"
        return (f"{self.lignes} lignes lues, {self.importees} relevés importés, {self.doublons} doublons ignorés, "
                f"{len(self.points_vente_crees)} points de vente créés, {len(self.erreurs)} erreurs — {etat}.")


def decoder(contenu: bytes) -> str:
    for enc in ("utf-8-sig", "cp1252"):
        try:
            return contenu.decode(enc)
        except UnicodeDecodeError:
            continue
    raise ValueError("Encodage du fichier non reconnu (enregistrer en UTF-8).")


def _lecteur(texte: str) -> csv.DictReader:
    premiere = texte.splitlines()[0] if texte.strip() else ""
    sep = max([",", ";", "\t"], key=premiere.count)
    lecteur = csv.DictReader(io.StringIO(texte), delimiter=sep)
    lecteur.fieldnames = [slugify(c).replace("-", "_") for c in (lecteur.fieldnames or [])]
    return lecteur


def _date(s: str) -> datetime:
    s = s.strip()
    for f in FORMATS_DATE:
        try:
            d = datetime.strptime(s, f)
            return timezone.make_aware(d) if timezone.is_naive(d) else d
        except ValueError:
            continue
    raise ValueError(f"date « {s} » illisible (format attendu : 2026-12-18T09:30 ou 18/12/2026 09:30)")


def _nombre(s: str, nom: str) -> float:
    try:
        return float(s.strip().replace(" ", "").replace("\u202f", "").replace(",", "."))
    except ValueError:
        raise ValueError(f"{nom} « {s} » n'est pas un nombre")


class _Correspondances:
    def __init__(self):
        self.produits = {normaliser(n): pid for pid, n in Produit.objects.values_list("id", "nom")}
        for pid, terme in Synonyme.objects.values_list("produit_id", "terme"):
            self.produits.setdefault(normaliser(terme), pid)
        self.quartiers = {normaliser(q.nom): q for q in Quartier.objects.all()}
        self.enqueteurs: dict[str, Utilisateur] = {}

    def produit(self, nom: str, unite: str, creer: bool, rapport: Rapport) -> Produit:
        pid = self.produits.get(normaliser(nom))
        if pid:
            return Produit.objects.get(pk=pid)
        if creer:
            u = UNITES.get(unite.strip().lower())
            if not u:
                raise ValueError(f"unité « {unite} » inconnue ({', '.join(sorted(set(UNITES.values())))})")
            cat, _ = Categorie.objects.get_or_create(nom="À classer")
            p = Produit.objects.create(nom=nom.strip(), categorie=cat, unite_ref=u)
            self.produits[normaliser(nom)] = p.id
            rapport.produits_crees.append(p.nom)
            return p
        sugg = index().recherche_approximative(nom, k=1)
        aide = f" Vouliez-vous dire « {sugg[0].nom} » ?" if sugg else ""
        raise ValueError(f"produit « {nom} » inconnu du catalogue.{aide}")

    def quartier(self, nom: str) -> Quartier:
        q = self.quartiers.get(normaliser(nom))
        if not q:
            raise ValueError(f"quartier « {nom} » inconnu : l'ajouter d'abord dans l'administration")
        return q

    def enqueteur(self, nom: str):
        nom = nom.strip()
        if not nom:
            return None
        if nom not in self.enqueteurs:
            identifiant = ("enq-" + slugify(nom))[:150]
            u, cree = Utilisateur.objects.get_or_create(
                username=identifiant, defaults={"role": "enqueteur", "first_name": nom[:150]})
            if cree:
                u.set_unusable_password()
                u.save()
            self.enqueteurs[nom] = u
        return self.enqueteurs[nom]


def _point_vente(ligne, quartier, rapport) -> PointVente:
    nom = ligne["point_vente"].strip()
    pv = PointVente.objects.filter(nom__iexact=nom, quartier=quartier).first()
    if pv:
        return pv
    typ = TYPES.get(ligne["type_point_vente"].strip().lower())
    if not typ:
        raise ValueError(f"type de point de vente « {ligne['type_point_vente']} » inconnu")
    taille = ligne["taille"].strip().lower()
    if taille not in ("petit", "grand"):
        raise ValueError("taille attendue : petit ou grand")
    lat, lon = (ligne.get("lat") or "").strip(), (ligne.get("lon") or "").strip()
    pv = PointVente.objects.create(
        nom=nom, type=typ, taille=taille, quartier=quartier, valide=True,
        lat=_nombre(lat, "lat") if lat else quartier.lat, lon=_nombre(lon, "lon") if lon else quartier.lon,
        telephone=(ligne.get("telephone") or "").strip())
    rapport.points_vente_crees.append(f"{nom} ({quartier.nom})" + ("" if lat else " — position = centre du quartier"))
    return pv


def importer_csv(texte: str, creer_produits: bool = False, essai: bool = False,
                 partiel: bool = False) -> Rapport:
    """Importe le CSV. essai=True : tout vérifier sans rien enregistrer.
    partiel=True : enregistrer les lignes valides même s'il y a des erreurs."""
    rapport = Rapport()
    lecteur = _lecteur(texte)
    manquantes = [c for c in COLONNES if c not in (lecteur.fieldnames or [])]
    if manquantes:
        rapport.erreurs.append((1, f"colonnes manquantes : {', '.join(manquantes)}"))
        return rapport
    try:
        with transaction.atomic():
            corr = _Correspondances()
            for n, ligne in enumerate(lecteur, start=2):
                if not any((v or "").strip() for v in ligne.values()):
                    continue
                rapport.lignes += 1
                try:
                    with transaction.atomic():
                        produit = corr.produit(ligne["produit"], ligne["unite"], creer_produits, rapport)
                        quartier = corr.quartier(ligne["quartier"])
                        pv = _point_vente(ligne, quartier, rapport)
                        prix = _nombre(ligne["prix_fcfa"], "prix_fcfa")
                        qte = _nombre(ligne["quantite"] or "1", "quantite")
                        if prix <= 0 or qte <= 0:
                            raise ValueError("prix et quantité doivent être positifs")
                        dispo = ligne["disponible"].strip().lower()
                        if dispo not in VRAI | FAUX:
                            raise ValueError("disponible attendu : 1 ou 0")
                        date = _date(ligne["date_releve"])
                        if RelevePrix.objects.filter(produit=produit, point_vente=pv, date_releve=date,
                                                     prix=round(prix)).exists():
                            rapport.doublons += 1
                            continue
                        RelevePrix.objects.create(
                            produit=produit, point_vente=pv, prix=round(prix), quantite=qte,
                            disponible=dispo in VRAI, date_releve=date, source="terrain",
                            contributeur=corr.enqueteur(ligne["enqueteur"]))
                        rapport.importees += 1
                except ValueError as e:
                    rapport.erreurs.append((n, str(e)))
            if essai or (rapport.erreurs and not partiel):
                raise _Annuler
            rapport.enregistre = True
    except _Annuler:
        rapport.enregistre = False
    return rapport
