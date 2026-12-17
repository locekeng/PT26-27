from django.contrib.auth.models import AbstractUser
from django.db import models


class Utilisateur(AbstractUser):
    class Role(models.TextChoices):
        CONSOMMATEUR = "consommateur", "Consommateur"
        COMMERCANT = "commercant", "Commerçant"
        ENQUETEUR = "enqueteur", "Enquêteur"
        ADMIN = "admin", "Administrateur"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CONSOMMATEUR)
    quartier = models.ForeignKey("catalogue.Quartier", null=True, blank=True,
                                 on_delete=models.SET_NULL, related_name="habitants")
    telephone = models.CharField(max_length=30, blank=True)

    class Meta:
        verbose_name = "utilisateur"

    @property
    def est_admin(self) -> bool:
        return self.is_superuser or self.role == self.Role.ADMIN

    @property
    def source_releve(self) -> str:
        """Source attribuée aux relevés saisis par cet utilisateur."""
        if self.role in (self.Role.ENQUETEUR, self.Role.ADMIN) or self.is_superuser:
            return "terrain"
        if self.role == self.Role.COMMERCANT:
            return "commercant"
        return "utilisateur"
