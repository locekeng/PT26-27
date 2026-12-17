from django.db.models import Q
from rest_framework import mixins, permissions, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.exceptions import PermissionDenied

from comptes.permissions import AdminOuLecture, est_admin

from .models import Categorie, ImageProposee, PointVente, Produit, Quartier, Synonyme
from .serializers import (CategorieSerializer, ImageProposeeSerializer, PointVenteSerializer,
                          ProduitSerializer, QuartierSerializer, SynonymeSerializer)


class CategorieViewSet(viewsets.ModelViewSet):
    queryset = Categorie.objects.all()
    serializer_class = CategorieSerializer
    permission_classes = [AdminOuLecture]


class QuartierViewSet(viewsets.ModelViewSet):
    queryset = Quartier.objects.all()
    serializer_class = QuartierSerializer
    permission_classes = [AdminOuLecture]


class ProduitViewSet(viewsets.ModelViewSet):
    """Catalogue. Filtre : ?categorie=<id>. Image : envoi en multipart (admin)."""
    serializer_class = ProduitSerializer
    permission_classes = [AdminOuLecture]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = Produit.objects.select_related("categorie").prefetch_related("synonymes")
        cat = self.request.query_params.get("categorie")
        return qs.filter(categorie_id=cat) if cat else qs


class SynonymeViewSet(viewsets.ModelViewSet):
    queryset = Synonyme.objects.all()
    serializer_class = SynonymeSerializer
    permission_classes = [AdminOuLecture]


class PeutGererPointVente(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        u = request.user
        return u.is_authenticated and (est_admin(u) or u.role in ("commercant", "enqueteur"))

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return est_admin(request.user) or obj.proprietaire_id == request.user.id


class PointVenteViewSet(viewsets.ModelViewSet):
    """Points de vente. Un commerçant crée les siens ; ils sont visibles après validation
    par un administrateur. Filtre : ?mes=1 pour ses propres points de vente."""
    serializer_class = PointVenteSerializer
    permission_classes = [PeutGererPointVente]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        u = self.request.user
        qs = PointVente.objects.select_related("quartier")
        if est_admin(u):
            pass
        elif u.is_authenticated:
            qs = qs.filter(Q(valide=True) | Q(proprietaire=u))
        else:
            qs = qs.filter(valide=True)
        if self.request.query_params.get("mes") and u.is_authenticated:
            qs = qs.filter(proprietaire=u)
        return qs

    def perform_create(self, serializer):
        u = self.request.user
        valide = est_admin(u) or u.role == "enqueteur"
        serializer.save(proprietaire=u if u.role == "commercant" else None, valide=valide)

    def perform_update(self, serializer):
        if not est_admin(self.request.user) and "valide" in self.request.data:
            raise PermissionDenied("Seul un administrateur valide un point de vente.")
        serializer.save()


class PeutProposerImage(permissions.BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return u.is_authenticated and (est_admin(u) or u.role in ("commercant", "enqueteur"))


class ImageProposeeViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    """Photos de produits proposées par les commerçants (multipart : produit, image).
    Elles deviennent l'image du produit après validation dans le tableau de bord."""
    serializer_class = ImageProposeeSerializer
    permission_classes = [PeutProposerImage]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        qs = ImageProposee.objects.select_related("produit")
        return qs if est_admin(self.request.user) else qs.filter(auteur=self.request.user)

    def perform_create(self, serializer):
        serializer.save(auteur=self.request.user)
