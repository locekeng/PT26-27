"""Catalogue : produits, appellations locales, quartiers et points de vente."""
from django.conf import settings
from django.core.files.base import ContentFile
from django.db import models

from .images import optimiser, valider_image


class AvecImageOptimisee(models.Model):
    """Optimise les images nouvellement envoyées et supprime le fichier qu'elles remplacent."""
    champs_image: tuple = ()

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        anciens = {}
        if self.pk:
            ancien = type(self).objects.filter(pk=self.pk).first()
            anciens = {n: getattr(ancien, n).name for n in self.champs_image} if ancien else {}
        for nom in self.champs_image:
            f = getattr(self, nom)
            if f and not getattr(f, "_committed", True):
                _remplacer(f, nom)
        super().save(*args, **kwargs)
        for nom, chemin in anciens.items():
            if chemin and chemin != getattr(self, nom).name:
                getattr(self, nom).storage.delete(chemin)


def _remplacer(f, prefixe):
    contenu = optimiser(f.file, prefixe)
    f.save(contenu.name, contenu, save=False)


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


class Produit(AvecImageOptimisee):
    champs_image = ("image",)

    class Unite(models.TextChoices):
        KG = "kg", "kilogramme"
        L = "L", "litre"
        PIECE = "piece", "pièce"
        SAC25 = "sac25kg", "sac de 25 kg"

    nom = models.CharField(max_length=150, unique=True)
    categorie = models.ForeignKey(Categorie, on_delete=models.PROTECT, related_name="produits")
    unite_ref = models.CharField("unité de comparaison", max_length=20, choices=Unite.choices)
    image = models.ImageField(upload_to="produits/", blank=True, validators=[valider_image])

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


class PointVente(AvecImageOptimisee):
    champs_image = ("photo",)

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
    photo = models.ImageField("photo (vitrine, logo)", upload_to="points_vente/", blank=True,
                              validators=[valider_image])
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


class ImageProposee(AvecImageOptimisee):
    """Photo d'un produit proposée par un commerçant ; publiée après validation par un admin."""
    champs_image = ("image",)

    class Statut(models.TextChoices):
        EN_ATTENTE = "en_attente", "en attente"
        ACCEPTEE = "acceptee", "acceptée"
        REFUSEE = "refusee", "refusée"

    produit = models.ForeignKey(Produit, on_delete=models.CASCADE, related_name="images_proposees")
    auteur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="images_proposees")
    image = models.ImageField(upload_to="propositions/", validators=[valider_image])
    statut = models.CharField(max_length=12, choices=Statut.choices, default=Statut.EN_ATTENTE)
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-cree_le"]
        verbose_name = "image proposée"
        verbose_name_plural = "images proposées"

    def accepter(self):
        """Copie la proposition comme image officielle du produit."""
        self.image.open("rb")
        self.produit.image.save(f"produit-{self.produit_id}.webp", ContentFile(self.image.read()), save=False)
        self.image.close()
        models.Model.save(self.produit)          # déjà optimisée : pas de nouveau traitement
        self.statut = self.Statut.ACCEPTEE
        models.Model.save(self)
