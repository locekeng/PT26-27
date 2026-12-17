"""Annonces de location : logements surtout, mais aussi locaux, terrains, véhicules et matériel."""
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from catalogue.images import valider_image
from catalogue.models import AvecImageOptimisee


class Annonce(models.Model):
    class TypeBien(models.TextChoices):
        MAISON = "maison", "maison"
        APPARTEMENT = "appartement", "appartement"
        STUDIO = "studio", "studio"
        CHAMBRE = "chambre", "chambre"
        LOCAL = "local", "local commercial"
        TERRAIN = "terrain", "terrain"
        VEHICULE = "vehicule", "véhicule"
        MATERIEL = "materiel", "matériel et événementiel"

    class Periode(models.TextChoices):
        MOIS = "mois", "par mois"
        SEMAINE = "semaine", "par semaine"
        JOUR = "jour", "par jour"
        NUIT = "nuit", "par nuit"

    titre = models.CharField(max_length=140)
    type_bien = models.CharField("type de bien", max_length=20, choices=TypeBien.choices)
    description = models.TextField(blank=True)
    quartier = models.ForeignKey("catalogue.Quartier", on_delete=models.PROTECT, related_name="annonces")
    lat = models.FloatField()
    lon = models.FloatField()
    loyer = models.PositiveIntegerField("loyer (FCFA)", validators=[MinValueValidator(1)])
    periode = models.CharField(max_length=10, choices=Periode.choices, default=Periode.MOIS)
    caution_mois = models.PositiveSmallIntegerField("caution (en mois)", null=True, blank=True,
                                                    validators=[MaxValueValidator(24)])
    pieces = models.PositiveSmallIntegerField(null=True, blank=True)
    chambres = models.PositiveSmallIntegerField(null=True, blank=True)
    surface_m2 = models.PositiveIntegerField("surface (m²)", null=True, blank=True)
    meuble = models.BooleanField("meublé", default=False)
    eau_electricite_incluses = models.BooleanField(default=False)
    parking = models.BooleanField(default=False)
    gardiennage = models.BooleanField(default=False)
    disponible_le = models.DateField(null=True, blank=True)
    telephone = models.CharField(max_length=30, blank=True)
    auteur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="annonces")
    # Publiée seulement après validation par un administrateur (lutte contre les fausses annonces)
    valide = models.BooleanField(default=False)
    active = models.BooleanField(default=True)
    cree_le = models.DateTimeField(auto_now_add=True)
    maj_le = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-cree_le"]
        indexes = [models.Index(fields=["type_bien", "quartier", "periode"])]

    def __str__(self):
        return self.titre


class PhotoAnnonce(AvecImageOptimisee):
    champs_image = ("image",)
    annonce = models.ForeignKey(Annonce, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField(upload_to="locations/", validators=[valider_image])
    ordre = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["ordre", "id"]
