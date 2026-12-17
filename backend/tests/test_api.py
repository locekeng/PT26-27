import pytest

from catalogue.models import PointVente, Produit
from releves.models import Notification, RelevePrix

pytestmark = pytest.mark.django_db


def pid(nom):
    return Produit.objects.get(nom=nom).id


def test_recherche_faute_et_synonyme(client):
    r = client.get("/api/recherche/", {"q": "maquero", "quartier_id": 2})
    assert r.status_code == 200
    res = r.json()["resultats"]
    assert res[0]["produit"] == "Poisson maquereau congelé" and res[0]["offres"]
    o = res[0]["offres"][0]
    assert 0 <= o["score"] <= 1 and o["cout_rendu"] >= o["prix_unitaire"]
    assert client.get("/api/recherche/", {"q": "bobolo"}).json()["resultats"][0]["produit"] == "Bâton de manioc"


def test_recherche_quartier_inconnu(client):
    assert client.get("/api/recherche/", {"q": "riz", "quartier_id": 999}).status_code == 400


def test_offres_et_historique(client):
    p = pid("Riz parfumé sac 25 kg")
    offres = client.get(f"/api/produits/{p}/offres/", {"quartier_id": 1}).json()
    assert offres and all(o["distance_km"] is not None for o in offres)
    h = client.get(f"/api/produits/{p}/historique/").json()
    assert h["jours"] == 30 and h["serie"] and h["prix_repere"] > 0


def test_lecture_publique_ecriture_protegee(client):
    assert client.get("/api/produits/").status_code == 200
    assert client.post("/api/releves/", {}).status_code == 401
    assert client.post("/api/produits/", {"nom": "X"}).status_code == 401


def test_inscription_puis_profil(client):
    r = client.post("/api/auth/inscription/", {"username": "awa", "password": "Mangue-Bertoua-77",
                                                "role": "consommateur"})
    assert r.status_code == 201
    r = client.post("/api/auth/inscription/", {"username": "pirate", "password": "Mangue-Bertoua-77",
                                                "role": "admin"})
    assert r.status_code == 400
    jeton = client.post("/api/auth/jeton/", {"username": "awa", "password": "Mangue-Bertoua-77"}).json()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {jeton['access']}")
    assert client.get("/api/auth/moi/").json()["role"] == "consommateur"


def test_releve_consommateur_puis_confirmation(connecte):
    c = connecte("client1")
    r = c.post("/api/releves/", {"produit": pid("Riz parfumé sac 25 kg"), "point_vente": 1, "prix": 18000})
    assert r.status_code == 201, r.content
    assert r.json()["source"] == "utilisateur" and r.json()["disponible"] is True
    rid = r.json()["id"]
    assert c.post(f"/api/releves/{rid}/confirmer/").status_code == 400   # pas son propre relevé
    c2 = connecte("client2")
    assert c2.post(f"/api/releves/{rid}/confirmer/").json()["confirmations"] == 1


def test_prix_invraisemblable_refuse(connecte):
    c = connecte("client1")
    r = c.post("/api/releves/", {"produit": pid("Riz parfumé sac 25 kg"), "point_vente": 1, "prix": 500000})
    assert r.status_code == 400


def test_commercant_limite_a_ses_points_de_vente(connecte):
    c = connecte("commercant1")
    mien = PointVente.objects.get(proprietaire__username="commercant1").id
    autre = PointVente.objects.get(proprietaire__username="commercant2").id
    p = pid("Sel iodé 1 kg")
    assert c.post("/api/releves/", {"produit": p, "point_vente": autre, "prix": 250}).status_code == 400
    r = c.post("/api/releves/", {"produit": p, "point_vente": mien, "prix": 250})
    assert r.status_code == 201 and r.json()["source"] == "commercant"


def test_point_vente_commercant_attend_validation(connecte, client):
    c = connecte("commercant1")
    r = c.post("/api/points-vente/", {"nom": "Ma nouvelle boutique", "type": "boutique", "taille": "petit",
                                      "quartier": 1, "lat": 4.578, "lon": 13.684})
    assert r.status_code == 201 and r.json()["valide"] is False
    client.credentials()
    noms = [pv["nom"] for pv in client.get("/api/points-vente/").json()]
    assert "Ma nouvelle boutique" not in noms


def test_alerte_declenche_notification(connecte):
    c = connecte("client3")
    p = pid("Huile de palme raffinée 1 L")
    assert c.post("/api/alertes/", {"produit": p, "prix_cible": 1200}).status_code == 201
    pv = PointVente.objects.get(proprietaire__username="commercant4")
    RelevePrix.objects.create(produit_id=p, point_vente=pv, prix=1150, quantite=1, source="commercant",
                              date_releve=RelevePrix.objects.latest("date_releve").date_releve)
    notifs = c.get("/api/notifications/", {"non_lues": 1}).json()
    assert len(notifs) == 1 and "1150 FCFA" in notifs[0]["message"]
    assert c.post("/api/notifications/tout_lire/").json()["marquees"] == 1
    assert Notification.objects.filter(utilisateur__username="client3", lue=False).count() == 0


def test_panier_deux_modes(client):
    lignes = [{"produit_id": pid(n), "quantite": 1} for n in
              ("Riz parfumé sac 25 kg", "Huile de palme raffinée 1 L", "Sucre en morceaux 1 kg")]
    r = client.post("/api/panier/", {"lignes": lignes, "quartier_id": 2}, format="json")
    assert r.status_code == 200, r.content
    d = r.json()
    cm = d["cout_minimal"]
    assert cm["cout_total"] == cm["cout_produits"] + cm["cout_deplacement"] and len(cm["lignes"]) == 3
    if d["une_boutique"]:
        assert len(d["une_boutique"]["points_visites"]) == 1
        assert d["une_boutique"]["cout_total"] >= cm["cout_total"]


def test_equite_reservee_admin(client, connecte):
    assert client.get("/api/statistiques/equite/").status_code == 401
    d = connecte("admin").get("/api/statistiques/equite/").json()
    assert d["produits"] > 0 and d["ratio_apres"] >= d["ratio_avant"]


def test_documentation_api(client):
    assert client.get("/api/schema/").status_code == 200


def test_bonnes_affaires(client):
    d = client.get("/api/bonnes-affaires/", {"limite": 5}).json()
    assert 0 < len(d) <= 5
    assert all(x["meilleur_prix"] + x["economie"] >= x["prix_repere"] - 1 for x in d)
    assert [x["remise_pct"] for x in d] == sorted((x["remise_pct"] for x in d), reverse=True)
