from django.db.models import Avg, Count, Q
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from commun.vues import (ProprietaireOuLecture, ajouter_photo, distance, position_depuis,
                         supprimer_photo)
from comptes.permissions import est_admin

from .models import EQUIPEMENTS, Avis, Lieu, PhotoLieu
from .serializers import AvisSerializer, LieuSerializer, PhotoLieuSerializer

FILTRES = [OpenApiParameter(n, t, description=d) for n, t, d in [
    ("type", str, "restaurant, maquis, cafe, lounge, parc, sport, piscine, loisirs, culture"),
    ("quartier", int, ""), ("q", str, "texte libre"), ("note_min", float, ""), ("prix_max", int, ""),
    ("equipement", str, "ex. wifi"), ("tri", str, "note (défaut), distance, prix, nom"),
    ("quartier_id", int, "position de l'utilisateur"), ("mes", bool, "mes lieux")]]


class PeutAjouterLieu(ProprietaireOuLecture):
    def has_permission(self, request, view):
        if view.action == "create":
            u = request.user
            return u.is_authenticated and (est_admin(u) or u.role in ("commercant", "enqueteur"))
        return super().has_permission(request, view)


class LieuViewSet(viewsets.ModelViewSet):
    """Coins sympas. Ajoutés par un commerçant (son établissement), un enquêteur ou un admin ;
    ceux d'un commerçant sont visibles après validation."""
    serializer_class = LieuSerializer
    permission_classes = [PeutAjouterLieu]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    champ_auteur = "proprietaire"

    def get_queryset(self):
        u, p = self.request.user, self.request.query_params
        qs = (Lieu.objects.select_related("quartier").prefetch_related("photos")
              .annotate(note_moyenne=Avg("avis__note"), nb_avis=Count("avis")))
        if p.get("mes") and u.is_authenticated:
            return qs.filter(proprietaire=u)
        if self.action != "list" and u.is_authenticated:
            return qs if est_admin(u) else qs.filter(Q(valide=True) | Q(proprietaire=u))
        qs = qs.filter(valide=True)
        if p.get("type"):
            qs = qs.filter(type__in=p["type"].split(","))
        if p.get("quartier"):
            qs = qs.filter(quartier_id=p["quartier"])
        if p.get("q"):
            qs = qs.filter(Q(nom__icontains=p["q"]) | Q(description__icontains=p["q"]))
        if p.get("note_min"):
            qs = qs.filter(note_moyenne__gte=float(p["note_min"]))
        if p.get("prix_max"):
            qs = qs.filter(Q(prix_min__lte=p["prix_max"]) | Q(prix_min__isnull=True))
        return qs

    @extend_schema(parameters=FILTRES)
    def list(self, request, *args, **kwargs):
        lieux = list(self.get_queryset())
        eq = request.query_params.get("equipement")
        if eq:                                   # filtré en Python : portable entre MySQL et SQLite
            lieux = [l for l in lieux if eq in (l.equipements or [])]
        pos = position_depuis(request.query_params)
        tri = request.query_params.get("tri", "note")
        if tri == "distance" and pos:
            lieux.sort(key=lambda l: distance(pos, l))
        elif tri == "prix":
            lieux.sort(key=lambda l: (l.prix_min is None, l.prix_min or 0))
        elif tri == "nom":
            lieux.sort(key=lambda l: l.nom)
        else:
            lieux.sort(key=lambda l: (-(l.note_moyenne or 0), -l.nb_avis))
        data = self.get_serializer(lieux, many=True).data
        for l, d in zip(lieux, data):
            d["distance_km"] = distance(pos, l)
        return Response(data)

    def retrieve(self, request, *args, **kwargs):
        lieu = self.get_object()
        d = self.get_serializer(lieu).data
        d["distance_km"] = distance(position_depuis(request.query_params), lieu)
        d["avis"] = AvisSerializer(lieu.avis.select_related("auteur")[:30], many=True).data
        u = request.user
        mien = lieu.avis.filter(auteur=u).first() if u.is_authenticated else None
        d["mon_avis"] = AvisSerializer(mien).data if mien else None
        return Response(d)

    def perform_create(self, serializer):
        u = self.request.user
        serializer.save(proprietaire=u if u.role == "commercant" else None,
                        valide=est_admin(u) or u.role == "enqueteur")

    @extend_schema(request=AvisSerializer, responses={200: AvisSerializer})
    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated])
    def avis(self, request, pk=None):
        """Donner ou modifier son avis (une note de 1 à 5 par personne et par lieu)."""
        lieu = self.get_object()
        if lieu.proprietaire_id == request.user.id:
            return Response({"detail": "On ne note pas son propre établissement."}, status=status.HTTP_400_BAD_REQUEST)
        existant = Avis.objects.filter(lieu=lieu, auteur=request.user).first()
        s = AvisSerializer(existant, data=request.data)
        s.is_valid(raise_exception=True)
        s.save(lieu=lieu, auteur=request.user)
        return Response(s.data, status=status.HTTP_200_OK if existant else status.HTTP_201_CREATED)

    @extend_schema(request={"multipart/form-data": {"type": "object", "properties": {"image": {"type": "string", "format": "binary"}}}},
                   responses={201: PhotoLieuSerializer})
    @action(detail=True, methods=["post"], url_path="photos", parser_classes=[MultiPartParser, FormParser])
    def ajouter_photo(self, request, pk=None):
        return ajouter_photo(request, self.get_object(), PhotoLieu, "lieu", PhotoLieuSerializer)

    @action(detail=True, methods=["delete"], url_path=r"photos/(?P<photo_id>\d+)")
    def supprimer_photo(self, request, pk=None, photo_id=None):
        return supprimer_photo(self.get_object(), photo_id)

    @extend_schema(responses={200: dict})
    @action(detail=False, methods=["get"], permission_classes=[])
    def equipements(self, request):
        return Response(EQUIPEMENTS)
