from moteur.search import IndexProduits, normaliser

INDEX = IndexProduits(
    [(1, "Riz parfumé sac 25 kg"), (2, "Huile de palme raffinée 1 L"), (3, "Poisson maquereau congelé"),
     (4, "Bâton de manioc")],
    [(1, "riz"), (2, "huile"), (3, "maquereau"), (3, "kanga"), (4, "miondo"), (4, "bobolo")])


def test_normaliser_accents_unites_pluriels():
    assert normaliser("Bâtons de MANIOC") == "baton manioc"
    assert normaliser("riz 25kg") == "riz 25 kg"
    assert normaliser("2 kilos") == "2 kg"


def test_recherche_exacte_echoue_sur_faute():
    assert INDEX.recherche_exacte("maquero") == []


def test_recherche_approximative_faute_de_frappe():
    assert INDEX.recherche_approximative("maquero")[0].produit_id == 3


def test_recherche_approximative_synonyme_local():
    assert INDEX.recherche_approximative("bobolo")[0].produit_id == 4
    assert INDEX.recherche_approximative("kanga")[0].produit_id == 3


def test_recherche_approximative_unite_collee():
    assert INDEX.recherche_approximative("riz 25kg")[0].produit_id == 1


def test_requete_vide():
    assert INDEX.recherche_approximative("  ") == []
