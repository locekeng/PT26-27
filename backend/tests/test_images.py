import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from catalogue.models import ImageProposee, PointVente, Produit

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def media_temporaire(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path


def image_png(cote=2000, nom="photo.png"):
    buf = io.BytesIO()
    Image.new("RGB", (cote, cote // 2), (0, 142, 204)).save(buf, "PNG")
    return SimpleUploadedFile(nom, buf.getvalue(), content_type="image/png")


def test_commercant_envoie_photo_de_sa_boutique(connecte):
    c = connecte("commercant1")
    pv = PointVente.objects.get(proprietaire__username="commercant1")
    r = c.patch(f"/api/points-vente/{pv.id}/", {"photo": image_png()}, format="multipart")
    assert r.status_code == 200, r.content
    pv.refresh_from_db()
    assert pv.photo.name.endswith(".webp")
    with Image.open(pv.photo.path) as img:                 # réduite à 800 px de côté
        assert max(img.size) == 800
    ancien = pv.photo.path
    c.patch(f"/api/points-vente/{pv.id}/", {"photo": image_png(300)}, format="multipart")
    pv.refresh_from_db()
    assert pv.photo.path != ancien and not __import__("os").path.exists(ancien)   # ancien fichier supprimé


def test_pas_de_photo_sur_la_boutique_d_un_autre(connecte):
    c = connecte("commercant1")
    autre = PointVente.objects.get(proprietaire__username="commercant2")
    assert c.patch(f"/api/points-vente/{autre.id}/", {"photo": image_png()}, format="multipart").status_code == 403


def test_fichier_non_image_refuse(connecte):
    c = connecte("commercant1")
    pv = PointVente.objects.get(proprietaire__username="commercant1")
    faux = SimpleUploadedFile("x.png", b"pas une image", content_type="image/png")
    assert c.patch(f"/api/points-vente/{pv.id}/", {"photo": faux}, format="multipart").status_code == 400


def test_proposition_puis_validation_admin(connecte):
    produit = Produit.objects.get(nom="Sel iodé 1 kg")
    c = connecte("commercant1")
    r = c.post("/api/images-proposees/", {"produit": produit.id, "image": image_png()}, format="multipart")
    assert r.status_code == 201, r.content
    assert r.json()["statut"] == "en_attente"
    produit.refresh_from_db()
    assert not produit.image                                   # pas publiée avant validation
    ImageProposee.objects.get(pk=r.json()["id"]).accepter()
    produit.refresh_from_db()
    assert produit.image and produit.image.name.endswith(".webp")


def test_consommateur_ne_propose_pas(connecte):
    c = connecte("client1")
    r = c.post("/api/images-proposees/", {"produit": 1, "image": image_png()}, format="multipart")
    assert r.status_code == 403


def test_admin_met_image_produit(connecte):
    c = connecte("admin")
    p = Produit.objects.first()
    r = c.patch(f"/api/produits/{p.id}/", {"image": image_png(500)}, format="multipart")
    assert r.status_code == 200 and r.json()["image"].endswith(".webp")


def test_tableau_de_bord_affiche_les_apercus(client):
    from comptes.models import Utilisateur
    client.force_login(Utilisateur.objects.get(username="admin"))
    for url in ("/admin/catalogue/produit/", "/admin/catalogue/pointvente/", "/admin/catalogue/imageproposee/",
                "/admin/catalogue/produit/1/change/"):
        assert client.get(url).status_code == 200, url
