from django.contrib import admin

from catalogue.admin import vignette

from .models import Annonce, PhotoAnnonce


class PhotoInline(admin.TabularInline):
    model = PhotoAnnonce
    extra = 1
    readonly_fields = ["apercu"]
    apercu = vignette("image", 72)


@admin.register(Annonce)
class AnnonceAdmin(admin.ModelAdmin):
    list_display = ["titre", "type_bien", "quartier", "loyer", "periode", "auteur", "valide", "active", "cree_le"]
    list_filter = ["valide", "active", "type_bien", "quartier", "periode"]
    list_editable = ["valide"]
    search_fields = ["titre", "description", "auteur__username"]
    inlines = [PhotoInline]
