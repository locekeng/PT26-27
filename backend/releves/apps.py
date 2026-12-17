from django.apps import AppConfig


class RelevesConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "releves"
    verbose_name = "Relevés de prix"

    def ready(self):
        from . import signals  # noqa: F401
