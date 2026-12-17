"""Panier optimal (programmation linéaire en nombres entiers, PuLP).

Pour une liste de produits, on choisit dans quel point de vente acheter chacun,
en minimisant : coût des produits + coût de déplacement par point de vente visité
(par exemple un trajet en moto-taxi). C'est un petit problème de localisation /
affectation, proche de ceux de Venkatesh et al. (2026) et de Lo et al. (2026).
"""
import pulp


def panier_optimal(besoins: dict[int, float], prix: dict[tuple[int, int], float],
                   cout_visite: dict[int, float] | float = 300.0, max_points: int | None = None):
    """
    besoins : {produit_id: quantité}
    prix    : {(produit_id, point_vente_id): prix unitaire FCFA} pour les offres disponibles
    cout_visite : coût fixe (FCFA) de chaque point de vente visité
    Retourne un dict avec l'affectation, le coût des produits, le coût de déplacement,
    ou None si un produit n'est disponible nulle part.
    """
    pvs = sorted({v for (_p, v) in prix})
    if isinstance(cout_visite, (int, float)):
        cout_visite = {v: float(cout_visite) for v in pvs}
    for p in besoins:
        if not any((p, v) in prix for v in pvs):
            return None
    pb = pulp.LpProblem("panier_optimal", pulp.LpMinimize)
    x = {(p, v): pulp.LpVariable(f"x_{p}_{v}", cat="Binary") for (p, v) in prix if p in besoins}
    y = {v: pulp.LpVariable(f"y_{v}", cat="Binary") for v in pvs}
    pb += (pulp.lpSum(prix[p, v] * besoins[p] * x[p, v] for (p, v) in x)
           + pulp.lpSum(cout_visite[v] * y[v] for v in pvs))
    for p in besoins:
        pb += pulp.lpSum(x[p, v] for v in pvs if (p, v) in x) == 1
    for (p, v) in x:
        pb += x[p, v] <= y[v]
    if max_points:
        pb += pulp.lpSum(y.values()) <= max_points
    pb.solve(pulp.PULP_CBC_CMD(msg=False))
    if pulp.LpStatus[pb.status] != "Optimal":
        return None
    affect = {p: v for (p, v) in x if x[p, v].value() > 0.5}
    cout_produits = sum(prix[p, v] * besoins[p] for p, v in affect.items())
    visites = sorted(set(affect.values()))
    cout_depl = sum(cout_visite[v] for v in visites)
    return {"affectation": affect, "cout_produits": cout_produits,
            "cout_deplacement": cout_depl, "cout_total": cout_produits + cout_depl,
            "points_visites": visites}
