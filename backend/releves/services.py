"""Accès aux offres courantes, historique des prix et alertes."""
import statistics
from collections import defaultdict
from datetime import timedelta

from django.conf import settings
from django.db.models import Count, OuterRef, Subquery
from django.utils import timezone

from moteur.scoring import Offre

from .models import Alerte, Notification, RelevePrix


def _releves_courants():
    """Dernier relevé de chaque couple (produit, point de vente), points de vente validés."""
    dernier = (RelevePrix.objects
               .filter(produit=OuterRef("produit"), point_vente=OuterRef("point_vente"))
               .order_by("-date_releve", "-id").values("id")[:1])
    return (RelevePrix.objects
            .filter(id=Subquery(dernier), point_vente__valide=True)
            .select_related("point_vente", "point_vente__quartier")
            .annotate(n_confirmations=Count("confirmations")))


def vers_offre(r: RelevePrix) -> Offre:
    pv = r.point_vente
    return Offre(releve_id=r.id, produit_id=r.produit_id, point_vente_id=pv.id, point_vente=pv.nom,
                 type_pv=pv.type, taille_pv=pv.taille, quartier=pv.quartier.nom, lat=pv.lat, lon=pv.lon,
                 prix=r.prix, quantite=r.quantite, source=r.source,
                 n_confirmations=getattr(r, "n_confirmations", 0),
                 date_releve=r.date_releve, disponible=r.disponible,
                 photo_pv=pv.photo.url if pv.photo else "")


def offres_courantes(produit_ids=None) -> list[Offre]:
    qs = _releves_courants()
    if produit_ids is not None:
        qs = qs.filter(produit_id__in=list(produit_ids))
    return [vers_offre(r) for r in qs]


def prix_unitaires_courants(produit_id: int) -> list[float]:
    return sorted(o.prix / o.quantite for o in offres_courantes([produit_id]) if o.disponible)


def est_vraisemblable(produit_id: int, prix_unitaire: float, facteur: float = 5.0):
    """Refuse un prix 5 fois supérieur ou inférieur à la médiane actuelle.
    Retourne (ok, médiane)."""
    pu = prix_unitaires_courants(produit_id)
    if not pu:
        return True, None
    med = statistics.median(pu)
    return med / facteur <= prix_unitaire <= med * facteur, med


def historique(produit_id: int, jours: int | None = None, maintenant=None) -> dict:
    """Prix unitaires par jour sur la période, prix repère (médiane) et position du meilleur
    prix actuel par rapport à ce repère."""
    jours = jours or settings.BERTOUAPRIX["HISTORIQUE_JOURS"]
    maintenant = maintenant or timezone.now()
    debut = maintenant - timedelta(days=jours)
    releves = (RelevePrix.objects
               .filter(produit_id=produit_id, date_releve__gte=debut, date_releve__lte=maintenant,
                       point_vente__valide=True)
               .only("prix", "quantite", "date_releve"))
    par_jour = defaultdict(list)
    tous = []
    for r in releves:
        pu = r.prix / r.quantite
        par_jour[timezone.localtime(r.date_releve).date()].append(pu)
        tous.append(pu)
    serie = [{"jour": j.isoformat(), "prix_min": round(min(v)), "prix_moyen": round(sum(v) / len(v)),
              "prix_max": round(max(v)), "n": len(v)} for j, v in sorted(par_jour.items())]
    repere = round(statistics.median(tous)) if tous else None
    actuels = prix_unitaires_courants(produit_id)
    meilleur = round(actuels[0]) if actuels else None
    ecart = round(100 * (meilleur - repere) / repere, 1) if (repere and meilleur is not None) else None
    return {"produit_id": produit_id, "jours": jours, "serie": serie, "prix_repere": repere,
            "meilleur_prix_actuel": meilleur, "ecart_repere_pct": ecart}


def declencher_alertes(releve: RelevePrix) -> int:
    """Crée une notification pour chaque alerte active satisfaite par ce relevé."""
    if not releve.disponible or not releve.point_vente.valide:
        return 0
    pu = releve.prix_unitaire
    n = 0
    for a in Alerte.objects.filter(produit_id=releve.produit_id, active=True, prix_cible__gte=pu):
        _, cree = Notification.objects.get_or_create(
            alerte=a, releve=releve,
            defaults={"utilisateur_id": a.utilisateur_id,
                      "message": (f"{releve.produit.nom} à {round(pu)} FCFA chez {releve.point_vente.nom} "
                                  f"(votre seuil : {a.prix_cible} FCFA)")})
        n += cree
    return n


def bonnes_affaires(categorie_id=None, limite: int = 10, maintenant=None) -> list[dict]:
    """Produits dont le meilleur prix actuel est le plus en dessous du prix repère
    (médiane des 30 derniers jours). Alimente la rubrique « Bonnes affaires » de l'accueil."""
    from catalogue.models import Produit
    maintenant = maintenant or timezone.now()
    debut = maintenant - timedelta(days=settings.BERTOUAPRIX["HISTORIQUE_JOURS"])
    produits = Produit.objects.select_related("categorie")
    if categorie_id:
        produits = produits.filter(categorie_id=categorie_id)
    produits = {p.id: p for p in produits}
    meilleures: dict[int, Offre] = {}
    nb_offres: dict[int, int] = defaultdict(int)
    for o in offres_courantes(produits.keys()):
        if not o.disponible:
            continue
        nb_offres[o.produit_id] += 1
        if o.produit_id not in meilleures or o.prix / o.quantite < meilleures[o.produit_id].prix / meilleures[o.produit_id].quantite:
            meilleures[o.produit_id] = o
    pu_30j = defaultdict(list)
    for p_id, prix, qte in (RelevePrix.objects
                            .filter(produit_id__in=produits.keys(), date_releve__gte=debut, point_vente__valide=True)
                            .values_list("produit_id", "prix", "quantite")):
        pu_30j[p_id].append(prix / qte)
    res = []
    for p_id, o in meilleures.items():
        p = produits[p_id]
        meilleur = o.prix / o.quantite
        repere = statistics.median(pu_30j[p_id]) if pu_30j[p_id] else meilleur
        res.append({"produit_id": p_id, "produit": p.nom, "image": p.image.url if p.image else None,
                    "categorie_id": p.categorie_id,
                    "categorie": p.categorie.nom, "unite": p.unite_ref,
                    "meilleur_prix": round(meilleur), "prix_repere": round(repere),
                    "economie": max(0, round(repere - meilleur)),
                    "remise_pct": max(0, round(100 * (repere - meilleur) / repere)) if repere else 0,
                    "point_vente": o.point_vente, "quartier": o.quartier, "nb_offres": nb_offres[p_id]})
    res.sort(key=lambda d: (-d["remise_pct"], d["produit"]))
    return res[:limite]
