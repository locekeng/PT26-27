from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from releves.importation import decoder, importer_csv


class Command(BaseCommand):
    help = "Importe un fichier CSV de relevés de terrain (modèle : data/modele_releves.csv)."

    def add_arguments(self, parser):
        parser.add_argument("fichier", type=Path)
        parser.add_argument("--essai", action="store_true", help="Tout vérifier sans rien enregistrer")
        parser.add_argument("--partiel", action="store_true",
                            help="Enregistrer les lignes valides même s'il y a des erreurs")
        parser.add_argument("--creer-produits", action="store_true",
                            help="Créer les produits inconnus (catégorie « À classer »)")

    def handle(self, *args, fichier, essai, partiel, creer_produits, **opts):
        if not fichier.exists():
            raise CommandError(f"Fichier introuvable : {fichier}")
        r = importer_csv(decoder(fichier.read_bytes()), creer_produits=creer_produits, essai=essai,
                         partiel=partiel)
        for n, msg in r.erreurs:
            self.stderr.write(f"  ligne {n} : {msg}")
        for pv in r.points_vente_crees:
            self.stdout.write(f"  point de vente créé : {pv}")
        for p in r.produits_crees:
            self.stdout.write(f"  produit créé : {p}")
        style = self.style.SUCCESS if r.enregistre else self.style.WARNING
        self.stdout.write(style(r.resume()))
