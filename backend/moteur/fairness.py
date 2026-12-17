"""Équité d'exposition des vendeurs (inspiré de Ghazalbash et al., 2026).

L'exposition d'une offre au rang r vaut 1 / log2(r + 1) : les premiers rangs sont
beaucoup plus vus. On compare la part d'exposition reçue par les petits vendeurs
(marchés, boutiques) à leur part dans les offres disponibles.
"""
import math


def exposition(rang: int) -> float:
    return 1.0 / math.log2(rang + 1)


def part_exposition(classement, est_protege, k: int = 5) -> float:
    top = classement[:k]
    if not top:
        return 0.0
    tot = sum(exposition(i + 1) for i in range(len(top)))
    prot = sum(exposition(i + 1) for i, o in enumerate(top) if est_protege(o))
    return prot / tot


def ratio_equite(classement, est_protege, k: int = 5) -> float:
    """Part d'exposition des petits vendeurs / leur part dans l'ensemble des offres.
    1 = exposition proportionnelle ; < 1 = sous-exposition."""
    if not classement:
        return 1.0
    part_offres = sum(1 for o in classement if est_protege(o)) / len(classement)
    if part_offres == 0:
        return 1.0
    return part_exposition(classement, est_protege, k) / part_offres


def reclasser_equitable(classement, est_protege, k: int = 5, part_min: float | None = None,
                        tolerance: float = 0.10):
    """Réordonne le top-k pour garantir qu'au moins `part_min` des k premières places
    reviennent à des petits vendeurs, sans promouvoir une offre dont le score est
    inférieur de plus de `tolerance` à celui qu'elle remplace.
    Par défaut, `part_min` = part des petits vendeurs dans l'ensemble des offres
    (représentation proportionnelle)."""
    res = list(classement)
    if not res:
        return res
    if part_min is None:
        part_min = sum(1 for o in res if est_protege(o)) / len(res)
    besoin = math.ceil(part_min * min(k, len(res)))
    for pos in range(min(k, len(res))):
        nb_prot = sum(1 for o in res[:pos] if est_protege(o))
        places_restantes = min(k, len(res)) - pos
        if est_protege(res[pos]) or nb_prot + places_restantes > besoin:
            continue
        # chercher le meilleur petit vendeur plus bas dans la liste
        for j in range(pos + 1, len(res)):
            if est_protege(res[j]) and res[pos].score - res[j].score <= tolerance:
                res.insert(pos, res.pop(j))
                break
    return res
