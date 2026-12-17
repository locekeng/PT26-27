import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from lieux.models import Lieu
from locations.models import Annonce

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def media_temporaire(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path


def png():
    b = io.BytesIO()
    Image.new("RGB", (1200, 900), (180, 83, 42)).save(b, "PNG")
    return SimpleUploadedFile("p.png", b.getvalue(), content_type="image/png")


# ---------- Locations ----------

def test_liste_et_filtres_annonces(client):
    toutes = client.get("/api/locations/annonces/").json()
    assert len(toutes) == Annonce.objects.filter(valide=True, active=True).count() > 0
    maisons = client.get("/api/locations/annonces/", {"type_bien": "maison", "tri": "prix"}).json()
    assert maisons and all(a["type_bien"] == "maison" for a in maisons)
    assert [a["loyer"] for a in maisons] == sorted(a["loyer"] for a in maisons)
    budget = client.get("/api/locations/annonces/", {"loyer_max": 30000, "periode": "mois"}).json()
    assert all(a["loyer"] <= 30000 and a["periode"] == "mois" for a in budget)
    proches = client.get("/api/locations/annonces/", {"tri": "distance", "quartier_id": 1}).json()
    assert [a["distance_km"] for a in proches] == sorted(a["distance_km"] for a in proches)


def test_publication_annonce_moderee_puis_photo(connecte, client):
    c = connecte("client1")
    r = c.post("/api/locations/annonces/", {"titre": "Studio près du marché", "type_bien": "studio",
                                            "quartier": 2, "loyer": 35000, "periode": "mois", "chambres": 1},
               format="json")
    assert r.status_code == 201, r.content
    d = r.json()
    assert d["valide"] is False and d["lat"] and d["est_auteur"] is True
    # invisible du public tant qu'elle n'est pas validée, visible de son auteur
    assert all(a["id"] != d["id"] for a in client.get("/api/locations/annonces/").json())
    assert c.get(f"/api/locations/annonces/{d['id']}/").status_code == 200
    p = c.post(f"/api/locations/annonces/{d['id']}/photos/", {"image": png()}, format="multipart")
    assert p.status_code == 201 and p.json()["image"].endswith(".webp")
    autre = connecte("client2")
    assert autre.patch(f"/api/locations/annonces/{d['id']}/", {"loyer": 1}, format="json").status_code == 404


def test_loyer_median_du_quartier(client):
    q = 3
    for loyer in (20000, 30000, 40000):
        Annonce.objects.create(titre="t", type_bien="chambre", quartier_id=q, lat=4.5, lon=13.6, loyer=loyer,
                               periode="semaine", auteur_id=1, valide=True)
    d = client.get("/api/locations/annonces/", {"type_bien": "chambre", "periode": "semaine", "quartier": q}).json()
    assert d[0]["loyer_median_quartier"] == 30000
    assert {a["ecart_median_pct"] for a in d} == {-33, 0, 33}


def test_retrait_annonce_garde_l_historique(connecte):
    c = connecte("client1")
    a = Annonce.objects.filter(auteur__username="client1").first() or Annonce.objects.create(
        titre="x", type_bien="chambre", quartier_id=1, lat=4.5, lon=13.6, loyer=10000, auteur_id=c.get("/api/auth/moi/").json()["id"], valide=True)
    assert c.delete(f"/api/locations/annonces/{a.id}/").status_code == 204
    a.refresh_from_db()
    assert a.active is False


# ---------- Coins sympas ----------

def test_lieux_tries_par_note_et_filtres(client):
    d = client.get("/api/lieux/").json()
    notes = [l["note_moyenne"] or 0 for l in d]
    assert d and notes == sorted(notes, reverse=True)
    sport = client.get("/api/lieux/", {"type": "sport"}).json()
    assert sport and all(l["type"] == "sport" for l in sport)
    wifi = client.get("/api/lieux/", {"equipement": "wifi"}).json()
    assert wifi and all("wifi" in l["equipements"] for l in wifi)


def test_avis_unique_par_personne(connecte):
    c = connecte("client5")
    lieu = Lieu.objects.first()
    r1 = c.post(f"/api/lieux/{lieu.id}/avis/", {"note": 4, "commentaire": "Bien"}, format="json")
    r2 = c.post(f"/api/lieux/{lieu.id}/avis/", {"note": 2}, format="json")
    assert r1.status_code in (200, 201) and r2.status_code == 200
    d = c.get(f"/api/lieux/{lieu.id}/").json()
    assert d["mon_avis"]["note"] == 2
    assert c.post(f"/api/lieux/{lieu.id}/avis/", {"note": 6}, format="json").status_code == 400


def test_commercant_ajoute_son_restaurant(connecte, client):
    c = connecte("commercant3")
    r = c.post("/api/lieux/", {"nom": "Restaurant de commercant3", "type": "restaurant", "quartier": 1,
                               "equipements": ["wifi", "terrasse"], "prix_min": 1500, "prix_max": 4000},
               format="json")
    assert r.status_code == 201 and r.json()["valide"] is False
    assert c.post(f"/api/lieux/{r.json()['id']}/avis/", {"note": 5}, format="json").status_code == 400
    assert connecte("client1").post("/api/lieux/", {"nom": "x", "type": "parc", "quartier": 1},
                                    format="json").status_code == 403


@pytest.mark.django_db
def test_commande_demo_univers_refuse_si_deja_charge():
    from django.core.management import CommandError, call_command
    with pytest.raises(CommandError):
        call_command("charger_demo_univers")     # la démonstration complète contient déjà des annonces
