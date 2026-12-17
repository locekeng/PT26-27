from django.contrib import admin, messages
from django.utils.html import format_html

from .models import Categorie, ImageProposee, PointVente, Produit, Quartier, Synonyme


def vignette(champ, taille=56):
    def afficher(_admin, obj):   # méthode de ModelAdmin
        f = getattr(obj, champ)
        if not f:
            return "—"
        return format_html('<img src="{}" style="height:{}px;width:{}px;object-fit:cover;border-radius:8px">',
                           f.url, taille, taille)
    afficher.short_description = "aperçu"
    return afficher


class SynonymeInline(admin.TabularInline):
    model = Synonyme
    extra = 1


@admin.register(Produit)
class ProduitAdmin(admin.ModelAdmin):
    list_display = ["apercu", "nom", "categorie", "unite_ref"]
    list_display_links = ["apercu", "nom"]
    list_filter = ["categorie"]
    search_fields = ["nom", "synonymes__terme"]
    inlines = [SynonymeInline]
    readonly_fields = ["grand_apercu"]
    fields = ["nom", "categorie", "unite_ref", "image", "grand_apercu"]
    apercu = vignette("image")
    grand_apercu = vignette("image", 180)


@admin.register(PointVente)
class PointVenteAdmin(admin.ModelAdmin):
    list_display = ["apercu", "nom", "type", "taille", "quartier", "proprietaire", "valide"]
    list_display_links = ["apercu", "nom"]
    list_filter = ["valide", "type", "taille", "quartier"]
    list_editable = ["valide"]
    search_fields = ["nom"]
    readonly_fields = ["grand_apercu"]
    apercu = vignette("photo")
    grand_apercu = vignette("photo", 180)


@admin.register(ImageProposee)
class ImageProposeeAdmin(admin.ModelAdmin):
    list_display = ["apercu", "produit", "auteur", "statut", "cree_le"]
    list_filter = ["statut"]
    actions = ["accepter", "refuser"]
    apercu = vignette("image", 72)

    @admin.action(description="Accepter : devient l'image du produit")
    def accepter(self, request, queryset):
        n = 0
        for p in queryset.filter(statut=ImageProposee.Statut.EN_ATTENTE):
            p.accepter()
            n += 1
        self.message_user(request, f"{n} image(s) publiée(s).", messages.SUCCESS)

    @admin.action(description="Refuser")
    def refuser(self, request, queryset):
        n = queryset.update(statut=ImageProposee.Statut.REFUSEE)
        self.message_user(request, f"{n} image(s) refusée(s).")


admin.site.register(Categorie)
admin.site.register(Quartier)
