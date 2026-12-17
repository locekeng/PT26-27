from django.contrib import admin

from catalogue.admin import vignette

from .models import Avis, Lieu, PhotoLieu


class PhotoInline(admin.TabularInline):
    model = PhotoLieu
    extra = 1
    readonly_fields = ["apercu"]
    apercu = vignette("image", 72)


@admin.register(Lieu)
class LieuAdmin(admin.ModelAdmin):
    list_display = ["nom", "type", "quartier", "proprietaire", "valide"]
    list_filter = ["valide", "type", "quartier"]
    list_editable = ["valide"]
    search_fields = ["nom", "description"]
    inlines = [PhotoInline]


@admin.register(Avis)
class AvisAdmin(admin.ModelAdmin):
    list_display = ["lieu", "auteur", "note", "cree_le"]
    list_filter = ["note"]
    search_fields = ["lieu__nom", "commentaire"]
