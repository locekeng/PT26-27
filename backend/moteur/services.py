"""Pont entre la logique métier (modules purs) et la base Django."""
from django.conf import settings
from django.db.models.signals import post_delete, post_save
from django.utils import timezone

from catalogue.models import Produit, Quartier, Synonyme
from releves.services import offres_courantes

from .basket import panier_optimal
from .fairness import ratio_equite, reclasser_equitable
from .scoring import Transport, haversine_km, noter_offres
from .search import IndexProduits

_INDEX: dict = {}


def index() -> IndexProduits:
    """Index de recherche gardé en mémoire, reconstruit quand le catalogue change."""
    if "idx" not in _INDEX:
        produits = list(Produit.objects.values_list("id", "nom"))
        syns = list(Synonyme.objects.values_list("produit_id", "terme"))
        _INDEX["idx"] = IndexProduits(produits, syns)
    return _INDEX["idx"]


def invalider_index(**_kwargs):
    _INDEX.clear()


for _m in (Produit, Synonyme):
    post_save.connect(invalider_index, sender=_m, dispatch_uid=f"idx_save_{_m.__name__}")
    post_delete.connect(invalider_index, sender=_m, dispatch_uid=f"idx_del_{_m.__name__}")


def transport() -> Transport:
    c = settings.BERTOUAPRIX
    return Transport(c["TRANSPORT_FORFAIT_FCFA"], c["TRANSPORT_PAR_KM_FCFA"], c["TRANSPORT_ALLER_RETOUR"])


def position(quartier_id=None, lat=None, lon=None):
    if lat is not None and lon is not None:
        return (float(lat), float(lon))
    if quartier_id:
        q = Quartier.objects.get(pk=quartier_id)
        return (q.lat, q.lon)
    return None


def petit_vendeur(o) -> bool:
    return o.taille_pv == "petit"


def offres_notees(produit_id, pos=None, poids=None, equitable=True, quantite=1.0, maintenant=None):
    offres = noter_offres(offres_courantes([produit_id]), pos, maintenant or timezone.now(), poids,
                          transport(), quantite)
    if equitable:
        offres = reclasser_equitable(offres, petit_vendeur)
    return offres


def panier(besoins: dict[int, float], pos=None):
    """Calcule les deux paniers : « coût minimal » (plusieurs points de vente possibles)
    et « une seule boutique ». Le coût de chaque point de vente visité est le coût du
    trajet depuis la position ; sans position, un forfait aller-retour."""
    t = transport()
    prix, pvs = {}, {}
    for o in offres_courantes(besoins.keys()):
        if o.disponible:
            prix[o.produit_id, o.point_vente_id] = o.prix / o.quantite
            pvs[o.point_vente_id] = o
    if pos is not None:
        cout_visite = {v: t.cout(haversine_km(pos[0], pos[1], o.lat, o.lon)) for v, o in pvs.items()}
    else:
        cout_visite = {v: t.cout(0.0) for v in pvs}
    return {
        "cout_minimal": panier_optimal(besoins, prix, cout_visite),
        "une_boutique": panier_optimal(besoins, prix, cout_visite, max_points=1),
        "prix": prix, "points_vente": pvs, "cout_visite": cout_visite,
    }


def statistiques_equite(k: int = 5, maintenant=None) -> dict:
    """Ratio d'équité moyen (petits vendeurs) avant et après correction, sur tout le catalogue."""
    maintenant = maintenant or timezone.now()
    avant, apres = [], []
    toutes = offres_courantes()
    par_produit: dict[int, list] = {}
    for o in toutes:
        par_produit.setdefault(o.produit_id, []).append(o)
    for offres in par_produit.values():
        cl = noter_offres(offres, None, maintenant)
        if cl:
            avant.append(ratio_equite(cl, petit_vendeur, k))
            apres.append(ratio_equite(reclasser_equitable(cl, petit_vendeur, k), petit_vendeur, k))
    moy = lambda v: round(sum(v) / len(v), 3) if v else None  # noqa: E731
    return {"produits": len(avant), "k": k, "ratio_avant": moy(avant), "ratio_apres": moy(apres),
            "offres_courantes": len(toutes)}
