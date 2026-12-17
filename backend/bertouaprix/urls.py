from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from catalogue.views import (CategorieViewSet, ImageProposeeViewSet, PointVenteViewSet, ProduitViewSet,
                             QuartierViewSet, SynonymeViewSet)
from lieux.views import LieuViewSet
from locations.views import AnnonceViewSet
from moteur.views import EquiteView, OffresProduitView, PanierView, RechercheView
from releves.views import (AlerteViewSet, BonnesAffairesView, HistoriqueView, NotificationViewSet,
                            ReleveViewSet)

admin.site.site_header = "Administration BertouaPrix"

router = DefaultRouter()
router.register("categories", CategorieViewSet)
router.register("quartiers", QuartierViewSet)
router.register("produits", ProduitViewSet, basename="produit")
router.register("synonymes", SynonymeViewSet)
router.register("points-vente", PointVenteViewSet, basename="pointvente")
router.register("releves", ReleveViewSet, basename="releve")
router.register("images-proposees", ImageProposeeViewSet, basename="imageproposee")
router.register("locations/annonces", AnnonceViewSet, basename="annonce")
router.register("lieux", LieuViewSet, basename="lieu")
router.register("alertes", AlerteViewSet, basename="alerte")
router.register("notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("comptes.urls")),
    path("api/recherche/", RechercheView.as_view(), name="recherche"),
    path("api/produits/<int:produit_id>/offres/", OffresProduitView.as_view(), name="offres-produit"),
    path("api/produits/<int:produit_id>/historique/", HistoriqueView.as_view(), name="historique"),
    path("api/panier/", PanierView.as_view(), name="panier"),
    path("api/bonnes-affaires/", BonnesAffairesView.as_view(), name="bonnes-affaires"),
    path("api/statistiques/equite/", EquiteView.as_view(), name="equite"),
    path("api/", include(router.urls)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]

# En développement, Django sert lui-même les images ; en production, c'est le serveur web (nginx).
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
