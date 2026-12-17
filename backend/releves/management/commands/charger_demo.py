from django.core.management.base import BaseCommand, CommandError

from catalogue.models import Produit
from releves.demo import MOT_DE_PASSE_DEMO, charger_demo


class Command(BaseCommand):
    help = "Charge le jeu de démonstration FICTIF du prototype dans une base vide."

    def add_arguments(self, parser):
        parser.add_argument("--graine", type=int, default=42)
        parser.add_argument("--jours", type=int, default=60, help="Profondeur de l'historique")

    def handle(self, *args, graine, jours, **opts):
        if Produit.objects.exists():
            raise CommandError("La base contient déjà des produits : la démonstration exige une base vide.")
        n = charger_demo(n_jours_historique=jours, graine=graine)
        self.stdout.write(self.style.SUCCESS(f"Démonstration chargée : {n} relevés de prix, annonces de location et coins sympas (données FICTIVES)."))
        self.stdout.write(f"Comptes : admin, enqueteur1, client1, commercant1… mot de passe « {MOT_DE_PASSE_DEMO} »")
