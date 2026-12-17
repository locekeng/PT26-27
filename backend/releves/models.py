"""Relevés de prix, confirmations, alertes et notifications.

Modèle orienté objets (Berti et al., 2023) : chaque relevé de prix est un ÉVÉNEMENT daté
lié à un produit, un point de vente et un contributeur. Les relevés ne sont jamais
écrasés ; l'offre « courante » est le relevé le plus récent pour un couple
(produit, point de vente). L'historique des prix en découle directement.
"""
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class RelevePrix(models.Model):
    class Source(models.TextChoices):
        TERRAIN = "terrain", "relevé de terrain"
        COMMERCANT = "commercant", "commerçant"
        UTILISATEUR = "utilisateur", "utilisateur"

    produit = models.ForeignKey("catalogue.Produit", on_delete=models.CASCADE, related_name="releves")
    point_vente = models.ForeignKey("catalogue.PointVente", on_delete=models.CASCADE, related_name="releves")
    contributeur = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                     on_delete=models.SET_NULL, related_name="releves")
    prix = models.PositiveIntegerField("prix (FCFA)", validators=[MinValueValidator(1)])
    quantite = models.FloatField("quantité (en unité de référence)", default=1,
                                 validators=[MinValueValidator(0.001)])
    source = models.CharField(max_length=20, choices=Source.choices)
    disponible = models.BooleanField(default=True)
    date_releve = models.DateTimeField(db_index=True)
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date_releve"]
        indexes = [models.Index(fields=["produit", "point_vente", "-date_releve"])]
        verbose_name = "relevé de prix"
        verbose_name_plural = "relevés de prix"

    @property
    def prix_unitaire(self) -> float:
        return self.prix / self.quantite

    def __str__(self):
        return f"{self.produit} @ {self.point_vente.nom} : {self.prix} FCFA ({self.date_releve:%d/%m/%Y})"


class Confirmation(models.Model):
    """Un autre utilisateur confirme qu'un relevé est exact (renforce sa fiabilité)."""
    releve = models.ForeignKey(RelevePrix, on_delete=models.CASCADE, related_name="confirmations")
    utilisateur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    date_confirm = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("releve", "utilisateur")]


class Alerte(models.Model):
    """« Préviens-moi quand ce produit passe sous tel prix unitaire. »"""
    utilisateur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alertes")
    produit = models.ForeignKey("catalogue.Produit", on_delete=models.CASCADE, related_name="alertes")
    prix_cible = models.PositiveIntegerField("prix unitaire cible (FCFA)")
    active = models.BooleanField(default=True)
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-cree_le"]


class Notification(models.Model):
    """Notification dans l'application (remplace WhatsApp, hors périmètre)."""
    utilisateur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                                    related_name="notifications")
    alerte = models.ForeignKey(Alerte, null=True, blank=True, on_delete=models.SET_NULL)
    releve = models.ForeignKey(RelevePrix, null=True, blank=True, on_delete=models.CASCADE)
    message = models.CharField(max_length=300)
    lue = models.BooleanField(default=False)
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-cree_le"]
        unique_together = [("alerte", "releve")]
