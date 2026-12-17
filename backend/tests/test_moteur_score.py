from datetime import datetime

from moteur.fairness import ratio_equite, reclasser_equitable
from moteur.scoring import Offre, fiabilite, fraicheur, noter_offres, normaliser_poids

NOW = datetime(2026, 12, 16, 12, 0)


def offre(i, prix, taille="grand", lat=4.5785, lon=13.6846, date="2026-12-16T08:00", source="terrain", conf=0):
    return Offre(i, 1, i, f"PV{i}", "boutique", taille, "Q", lat, lon, prix, 1, source, conf, date)


def test_poids_normalises():
    w = normaliser_poids({"prix": 1, "distance": 1, "fiabilite": 0, "fraicheur": 0})
    assert abs(sum(w.values()) - 1) < 1e-9 and w["prix"] == 0.5


def test_fraicheur_demi_vie():
    assert abs(fraicheur("2026-12-09T12:00", NOW) - 0.5) < 1e-6


def test_fiabilite_bornee():
    assert fiabilite("utilisateur", 0) == 0.6
    assert fiabilite("utilisateur", 50) == 1.0


def test_moins_cher_premier_si_poids_prix_seul():
    o = noter_offres([offre(1, 1000), offre(2, 800), offre(3, 900)], None, NOW,
                     {"prix": 1, "distance": 0, "fiabilite": 0, "fraicheur": 0})
    assert [x.point_vente_id for x in o] == [2, 3, 1]


def test_proximite_peut_l_emporter():
    loin = offre(1, 950, lat=4.62)
    pres = offre(2, 1000)
    o = noter_offres([loin, pres], (4.5785, 13.6846), NOW, {"prix": 0.3, "distance": 0.7})
    assert o[0].point_vente_id == 2


def test_offre_indisponible_exclue():
    o = offre(1, 500)
    o.disponible = False
    assert noter_offres([o, offre(2, 600)], None, NOW)[0].point_vente_id == 2


def test_reclassement_equitable_ameliore_exposition():
    cl = noter_offres([offre(1, 800), offre(2, 810), offre(3, 820), offre(4, 830), offre(5, 840),
                       offre(6, 845, "petit"), offre(7, 850, "petit")], None, NOW)
    petit = lambda o: o.taille_pv == "petit"
    avant = ratio_equite(cl, petit)
    apres = ratio_equite(reclasser_equitable(cl, petit, tolerance=0.5), petit)
    assert apres > avant


def test_cout_transport_aller_retour():
    from moteur.scoring import Transport
    t = Transport(forfait=150, par_km=50, aller_retour=True)
    assert t.cout(None) == 0 and t.cout(0) == 300 and t.cout(2) == 500


def test_offre_lointaine_moins_chere_perd_au_cout_rendu():
    from moteur.scoring import Transport
    # 50 FCFA moins cher mais à environ 4,9 km : le trajet coûte bien plus que l'économie
    loin = offre(1, 950, lat=4.6225)
    pres = offre(2, 1000)
    o = noter_offres([loin, pres], (4.5785, 13.6846), NOW, {"prix": 1, "distance": 0, "fiabilite": 0,
                                                             "fraicheur": 0}, Transport(150, 50))
    assert o[0].point_vente_id == 2
    assert o[1].cout_transport > 0
    assert abs(o[1].cout_rendu - o[1].prix_unitaire - o[1].cout_transport) < 1e-6


def test_sans_transport_comportement_du_prototype():
    o = noter_offres([offre(1, 950, lat=4.6225), offre(2, 1000)], (4.5785, 13.6846), NOW,
                     {"prix": 1, "distance": 0, "fiabilite": 0, "fraicheur": 0})
    assert o[0].point_vente_id == 1
