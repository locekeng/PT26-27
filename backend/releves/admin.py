from django.contrib import admin

from .models import Alerte, Confirmation, Notification, RelevePrix


@admin.register(RelevePrix)
class ReleveAdmin(admin.ModelAdmin):
    list_display = ["produit", "point_vente", "prix", "quantite", "source", "disponible", "date_releve"]
    list_filter = ["source", "disponible", "point_vente__quartier", "produit__categorie"]
    search_fields = ["produit__nom", "point_vente__nom"]
    date_hierarchy = "date_releve"
    raw_id_fields = ["contributeur"]


admin.site.register(Confirmation)
admin.site.register(Alerte)
admin.site.register(Notification)
