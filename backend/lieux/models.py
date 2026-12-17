"""Coins sympas : restaurants, maquis, cafés, parcs, salles de sport, loisirs… et avis."""
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from catalogue.images import valider_image
from catalogue.models import AvecImageOptimisee

EQUIPEMENTS = {
    "wifi": "Wi-Fi", "parking": "parking", "climatisation": "climatisation", "terrasse": "terrasse",
    "livraison": "livraison", "enfants": "adapté aux enfants", "musique": "musique live",
    "paiement_mobile": "paiement mobile", "vestiaires": "vestiaires", "coach": "coach",
}


class Lieu(models.Model):
    class Type(models.TextChoices):
        RESTAURANT = "restaurant", "restaurant"
        MAQUIS = "maquis", "maquis et grillades"
        CAFE = "cafe", "café et pâtisserie"
        LOUNGE = "lounge", "bar et lounge"
        PARC = "parc", "parc et espace vert"
        SPORT = "sport", "salle de sport"
        PISCINE = "piscine", "piscine"
        LOISIRS = "loisirs", "loisirs"
        CULTURE = "culture", "culture"

    nom = models.CharField(max_length=140)
    type = models.CharField(max_length=20, choices=Type.choices)
    description = models.TextField(blank=True)
    quartier = models.ForeignKey("catalogue.Quartier", on_delete=models.PROTECT, related_name="lieux")
    lat = models.FloatField()
    lon = models.FloatField()
    indication = models.CharField("comment s'y rendre", max_length=200, blank=True)
    telephone = models.CharField(max_length=30, blank=True)
    horaires = models.CharField(max_length=200, blank=True, help_text="ex. « tous les jours, 10 h – 23 h »")
    prix_min = models.PositiveIntegerField("prix indicatif bas (FCFA)", null=True, blank=True)
    prix_max = models.PositiveIntegerField("prix indicatif haut (FCFA)", null=True, blank=True)
    equipements = models.JSONField(default=list, blank=True)
    proprietaire = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
                                     related_name="lieux")
    valide = models.BooleanField(default=False)
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["nom"]
        verbose_name = "lieu"

    def __str__(self):
        return self.nom


class PhotoLieu(AvecImageOptimisee):
    champs_image = ("image",)
    lieu = models.ForeignKey(Lieu, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField(upload_to="lieux/", validators=[valider_image])
    ordre = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["ordre", "id"]


class Avis(models.Model):
    lieu = models.ForeignKey(Lieu, on_delete=models.CASCADE, related_name="avis")
    auteur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="avis")
    note = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    commentaire = models.TextField(blank=True, max_length=1000)
    cree_le = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-cree_le"]
        unique_together = [("lieu", "auteur")]
        verbose_name_plural = "avis"
