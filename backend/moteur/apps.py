from django.apps import AppConfig


class MoteurConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "moteur"
    verbose_name = "Moteur (recherche, score, panier, équité)"

    def ready(self):
        from . import services  # noqa: F401  (branche l'invalidation de l'index de recherche)
