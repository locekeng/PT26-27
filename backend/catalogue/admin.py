from django.contrib import admin

from .models import Categorie, PointVente, Produit, Quartier, Synonyme


class SynonymeInline(admin.TabularInline):
    model = Synonyme
    extra = 1


@admin.register(Produit)
class ProduitAdmin(admin.ModelAdmin):
    list_display = ["nom", "categorie", "unite_ref"]
    list_filter = ["categorie"]
    search_fields = ["nom", "synonymes__terme"]
    inlines = [SynonymeInline]


@admin.register(PointVente)
class PointVenteAdmin(admin.ModelAdmin):
    list_display = ["nom", "type", "taille", "quartier", "proprietaire", "valide"]
    list_filter = ["valide", "type", "taille", "quartier"]
    list_editable = ["valide"]
    search_fields = ["nom"]


admin.site.register(Categorie)
admin.site.register(Quartier)
