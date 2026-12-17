"""Catalogue : produits, appellations locales, quartiers et points de vente."""
from django.conf import settings
from django.db import models


class Categorie(models.Model):
    nom = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ["nom"]
        verbose_name = "catégorie"

    def __str__(self):
        return self.nom


class Quartier(models.Model):
    nom = models.CharField(max_length=100, unique=True)
    lat = models.FloatField()
    lon = models.FloatField()

    class Meta:
        ordering = ["nom"]

    def __str__(self):
        return self.nom


class Produit(models.Model):
    class Unite(models.TextChoices):
        KG = "kg", "kilogramme"
        L = "L", "litre"
        PIECE = "piece", "pièce"
        SAC25 = "sac25kg", "sac de 25 kg"

    nom = models.CharField(max_length=150, unique=True)
    categorie = models.ForeignKey(Categorie, on_delete=models.PROTECT, related_name="produits")
    unite_ref = models.CharField("unité de comparaison", max_length=20, choices=Unite.choices)

    class Meta:
        ordering = ["nom"]

    def __str__(self):
        return self.nom


class Synonyme(models.Model):
    """Appellation locale, anglaise ou abréviation d'un produit (ex. « bobolo »)."""
    produit = models.ForeignKey(Produit, on_delete=models.CASCADE, related_name="synonymes")
    terme = models.CharField(max_length=100)

    class Meta:
        unique_together = [("produit", "terme")]

    def __str__(self):
        return f"{self.terme} → {self.produit}"


class PointVente(models.Model):
    class Type(models.TextChoices):
        MARCHE = "marche", "marché"
        BOUTIQUE = "boutique", "boutique"
        SUPERMARCHE = "supermarche", "supermarché"
        GROSSISTE = "grossiste", "grossiste"

    class Taille(models.TextChoices):
        PETIT = "petit", "petit vendeur"
        GRAND = "grand", "grand vendeur"

    nom = models.CharField(max_length=150)
    type = models.CharField(max_length=20, choices=Type.choices)
    taille = models.CharField(max_length=10, choices=Taille.choices)
    quartier = models.ForeignKey(Quartier, on_delete=models.PROTECT, related_name="points_vente")
    lat = models.FloatField()
    lon = models.FloatField()
    telephone = models.CharField(max_length=30, blank=True)
    proprietaire = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                     on_delete=models.SET_NULL, related_name="points_vente")
    # Un point de vente créé par un commerçant n'apparaît qu'après validation par un admin.
    valide = models.BooleanField(default=True)

    class Meta:
        ordering = ["nom"]
        unique_together = [("nom", "quartier")]
        verbose_name = "point de vente"
        verbose_name_plural = "points de vente"

    def __str__(self):
        return f"{self.nom} ({self.quartier})"
