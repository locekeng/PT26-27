"""Ajoute les annonces et lieux de démonstration à une base qui a déjà les données Alimentation.

Utile après une mise à jour : `charger_demo` exige une base vide, celle-ci ne touche pas aux prix.
"""
import random

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from catalogue.models import Quartier
from commun.demo_univers import charger_univers
from lieux.models import Lieu
from locations.models import Annonce


class Command(BaseCommand):
    help = "Charge les annonces de location et les coins sympas de démonstration (données fictives)."

    def add_arguments(self, parser):
        parser.add_argument("--graine", type=int, default=42)

    def handle(self, *args, graine, **opts):
        if not Quartier.objects.exists():
            raise CommandError("Aucun quartier : lancez d'abord `charger_demo` ou importez les quartiers.")
        if Annonce.objects.exists() or Lieu.objects.exists():
            raise CommandError("Des annonces ou des lieux existent déjà : rien n'a été ajouté.")
        with transaction.atomic():
            n_annonces, n_lieux = charger_univers(random.Random(graine))
        self.stdout.write(self.style.SUCCESS(f"{n_annonces} annonces et {n_lieux} lieux fictifs ajoutés."))
