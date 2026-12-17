import pytest

from catalogue.models import PointVente
from releves.importation import decoder, importer_csv
from releves.models import RelevePrix

pytestmark = pytest.mark.django_db

ENTETE = "produit;point_vente;type_point_vente;taille;quartier;prix_fcfa;quantite;unite;disponible;date_releve;enqueteur;lat;lon\n"


def test_import_point_virgule_synonyme_et_doublon():
    csv = (ENTETE
           + "bobolo;Étal Mama Rose;marché;petit;Tigaza;100;1;piece;oui;18/12/2026 09:30;Jean B.;4.5851;13.6931\n"
           + "Riz parfumé sac 25 kg;Étal Mama Rose;marche;petit;Tigaza;18 000;1;sac25kg;1;2026-12-18T09:40;Jean B.;;\n")
    avant = RelevePrix.objects.count()
    r = importer_csv(csv)
    assert r.enregistre and r.importees == 2 and not r.erreurs, r.erreurs
    assert RelevePrix.objects.count() == avant + 2
    pv = PointVente.objects.get(nom="Étal Mama Rose")
    assert pv.valide and abs(pv.lat - 4.5851) < 1e-6
    assert RelevePrix.objects.filter(point_vente=pv, source="terrain").count() == 2
    r2 = importer_csv(csv)                     # relancer l'import ne crée pas de doublon
    assert r2.importees == 0 and r2.doublons == 2


def test_tout_ou_rien_avec_suggestion():
    csv = (ENTETE
           + "Sel iodé 1 kg;Boutique X;boutique;petit;Mokolo;250;1;kg;1;2026-12-18;A;;\n"
           + "maquero congele;Boutique X;boutique;petit;Mokolo;1800;1;kg;1;2026-12-18;A;;\n"
           + "Sel iodé 1 kg;Boutique Y;boutique;petit;Quartier inconnu;250;1;kg;1;2026-12-18;A;;\n")
    avant = RelevePrix.objects.count()
    r = importer_csv(csv)
    assert not r.enregistre and RelevePrix.objects.count() == avant
    lignes = dict(r.erreurs)
    assert "maquereau" in lignes[3].lower() and "quartier" in lignes[4]
    r = importer_csv(csv, partiel=True)
    assert r.enregistre and r.importees == 1


def test_colonnes_manquantes_et_encodage():
    r = importer_csv("produit,prix\nriz,100\n")
    assert r.erreurs and "colonnes manquantes" in r.erreurs[0][1]
    assert decoder("Bâton".encode("cp1252")) == "Bâton"
