from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import RelevePrix
from .services import declencher_alertes


@receiver(post_save, sender=RelevePrix)
def releve_enregistre(sender, instance, created, **kwargs):
    if created:
        declencher_alertes(instance)
