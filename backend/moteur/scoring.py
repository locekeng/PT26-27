"""Score multicritère des offres (inspiré de Lo et al., 2026 et de Zhang, 2008).

S(o,u) = w1 * cout_norm + w2 * proximite + w3 * fiabilite + w4 * fraicheur,
avec des critères ramenés entre 0 et 1 et des poids de somme 1.

Par rapport au prototype, le critère « prix » porte sur le COÛT RENDU :
prix de la quantité demandée + coût du trajet en moto-taxi jusqu'au point de vente.
Une offre un peu moins chère mais lointaine peut ainsi coûter plus cher au total.

Ce module ne dépend pas de Django : il est testable seul.
"""
import math
from dataclasses import dataclass, field
from datetime import datetime

POIDS_DEFAUT = {"prix": 0.45, "distance": 0.25, "fiabilite": 0.15, "fraicheur": 0.15}
POIDS_SOURCE = {"terrain": 1.0, "commercant": 0.7, "utilisateur": 0.6}
DEMI_VIE_FRAICHEUR_JOURS = 7.0
DISTANCE_MAX_KM = 6.0


def haversine_km(lat1, lon1, lat2, lon2) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


@dataclass
class Transport:
    """Tarif du déplacement : forfait + prix au kilomètre, éventuellement aller-retour."""
    forfait: float = 150.0
    par_km: float = 50.0
    aller_retour: bool = True

    def cout(self, distance_km: float | None) -> float:
        if distance_km is None:
            return 0.0
        trajet = self.forfait + self.par_km * distance_km
        return trajet * (2 if self.aller_retour else 1)


def fiabilite(source: str, n_confirmations: int) -> float:
    """Indice de confiance d'un relevé : poids de la source + confirmations (saturation à 5)."""
    base = POIDS_SOURCE.get(source, 0.5)
    return min(1.0, base + (1 - base) * min(n_confirmations, 5) / 5)


def _date(d) -> datetime:
    return d if isinstance(d, datetime) else datetime.fromisoformat(d)


def fraicheur(date_releve, maintenant: datetime) -> float:
    age_j = max(0.0, (maintenant - _date(date_releve)).total_seconds() / 86400)
    return 0.5 ** (age_j / DEMI_VIE_FRAICHEUR_JOURS)


def normaliser_poids(poids: dict | None) -> dict:
    p = dict(POIDS_DEFAUT)
    if poids:
        p.update({k: max(0.0, float(v)) for k, v in poids.items() if k in p})
    total = sum(p.values()) or 1.0
    return {k: v / total for k, v in p.items()}


@dataclass
class Offre:
    releve_id: int
    produit_id: int
    point_vente_id: int
    point_vente: str
    type_pv: str
    taille_pv: str
    quartier: str
    lat: float
    lon: float
    prix: int
    quantite: float
    source: str
    n_confirmations: int
    date_releve: object  # datetime ou chaîne ISO 8601
    disponible: bool = True
    photo_pv: str = ""          # URL de la photo du point de vente, s'il y en a une
    prix_unitaire: float = 0.0
    distance_km: float | None = None
    cout_transport: float = 0.0
    cout_rendu: float = 0.0
    criteres: dict = field(default_factory=dict)
    score: float = 0.0


def noter_offres(offres: list[Offre], position: tuple[float, float] | None,
                 maintenant: datetime, poids: dict | None = None,
                 transport: Transport | None = None, quantite: float = 1.0) -> list[Offre]:
    """Calcule le score de chaque offre disponible et les trie par score décroissant.

    transport : tarif de déplacement ; None = coût de transport ignoré (comme le prototype).
    quantite  : quantité voulue (en unité de référence), pour le coût rendu.
    """
    w = normaliser_poids(poids)
    offres = [o for o in offres if o.disponible]
    if not offres:
        return []
    for o in offres:
        o.prix_unitaire = o.prix / o.quantite
        o.distance_km = (haversine_km(position[0], position[1], o.lat, o.lon)
                         if position is not None else None)
        o.cout_transport = transport.cout(o.distance_km) if transport else 0.0
        o.cout_rendu = o.prix_unitaire * quantite + o.cout_transport
    cmin = min(o.cout_rendu for o in offres)
    cmax = max(o.cout_rendu for o in offres)
    for o in offres:
        c_prix = 1.0 if cmax == cmin else (cmax - o.cout_rendu) / (cmax - cmin)
        c_dist = 0.5 if o.distance_km is None else max(0.0, 1 - o.distance_km / DISTANCE_MAX_KM)
        c_fiab = fiabilite(o.source, o.n_confirmations)
        c_frai = fraicheur(o.date_releve, maintenant)
        o.criteres = {"prix": round(c_prix, 3), "distance": round(c_dist, 3),
                      "fiabilite": round(c_fiab, 3), "fraicheur": round(c_frai, 3)}
        o.score = sum(w[k] * o.criteres[k] for k in w)
    offres.sort(key=lambda o: (-o.score, o.cout_rendu))
    return offres


def trier_par_prix(offres: list[Offre]) -> list[Offre]:
    """Classement de l'existant : le moins cher d'abord, sans autre critère."""
    offres = [o for o in offres if o.disponible]
    for o in offres:
        o.prix_unitaire = o.prix / o.quantite
    return sorted(offres, key=lambda o: o.prix_unitaire)
