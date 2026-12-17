from moteur.basket import panier_optimal


def test_regroupe_si_deplacement_cher():
    prix = {(1, 10): 100, (1, 20): 90, (2, 10): 100, (2, 20): 120}
    sol = panier_optimal({1: 1, 2: 1}, prix, cout_visite=1000)
    assert sol["points_visites"] in ([10], [20]) and sol["cout_produits"] in (200, 210)


def test_separe_si_deplacement_gratuit():
    prix = {(1, 10): 100, (1, 20): 90, (2, 10): 100, (2, 20): 120}
    sol = panier_optimal({1: 1, 2: 1}, prix, cout_visite=0)
    assert sol["affectation"] == {1: 20, 2: 10} and sol["cout_total"] == 190


def test_produit_introuvable():
    assert panier_optimal({3: 1}, {(1, 10): 100}) is None
