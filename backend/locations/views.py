import statistics
from collections import defaultdict

from django.db.models import Q
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from commun.vues import (ProprietaireOuLecture, ajouter_photo, distance, position_depuis,
                         supprimer_photo)
from comptes.permissions import est_admin

from .models import Annonce, PhotoAnnonce
from .serializers import AnnonceSerializer, PhotoAnnonceSerializer

FILTRES = [OpenApiParameter(n, t, description=d) for n, t, d in [
    ("type_bien", str, "maison, appartement, studio, chambre, local, terrain, vehicule, materiel"),
    ("quartier", int, "identifiant du quartier"), ("periode", str, "mois, semaine, jour, nuit"),
    ("loyer_min", int, ""), ("loyer_max", int, ""), ("chambres_min", int, ""),
    ("meuble", bool, ""), ("q", str, "texte libre"), ("tri", str, "recent (défaut), prix, prix_desc, distance"),
    ("quartier_id", int, "position de l'utilisateur, pour la distance"), ("mes", bool, "mes annonces")]]


def medianes_loyers():
    """Loyer médian par (type de bien, quartier, période), sur les annonces publiées."""
    groupes = defaultdict(list)
    for t, q, p, l in Annonce.objects.filter(valide=True, active=True).values_list(
            "type_bien", "quartier_id", "periode", "loyer"):
        groupes[t, q, p].append(l)
    return {k: (statistics.median(v), len(v)) for k, v in groupes.items()}


class AnnonceViewSet(viewsets.ModelViewSet):
    """Annonces de location. Une annonce est visible de tous après validation par un administrateur."""
    serializer_class = AnnonceSerializer
    permission_classes = [ProprietaireOuLecture]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    champ_auteur = "auteur"

    def get_queryset(self):
        u, p = self.request.user, self.request.query_params
        qs = Annonce.objects.select_related("quartier").prefetch_related("photos")
        if p.get("mes") and u.is_authenticated:
            return qs.filter(auteur=u)
        if self.action != "list" and u.is_authenticated:
            return qs if est_admin(u) else qs.filter(Q(valide=True, active=True) | Q(auteur=u))
        qs = qs.filter(valide=True, active=True)
        for champ in ("type_bien", "periode"):
            if p.get(champ):
                qs = qs.filter(**{champ: p[champ]})
        if p.get("quartier"):
            qs = qs.filter(quartier_id=p["quartier"])
        if p.get("loyer_min"):
            qs = qs.filter(loyer__gte=p["loyer_min"])
        if p.get("loyer_max"):
            qs = qs.filter(loyer__lte=p["loyer_max"])
        if p.get("chambres_min"):
            qs = qs.filter(chambres__gte=p["chambres_min"])
        if p.get("meuble") in ("1", "true"):
            qs = qs.filter(meuble=True)
        if p.get("q"):
            qs = qs.filter(Q(titre__icontains=p["q"]) | Q(description__icontains=p["q"]))
        return qs

    @extend_schema(parameters=FILTRES)
    def list(self, request, *args, **kwargs):
        annonces = list(self.get_queryset())
        pos = position_depuis(request.query_params)
        tri = request.query_params.get("tri", "recent")
        if tri == "prix":
            annonces.sort(key=lambda a: a.loyer)
        elif tri == "prix_desc":
            annonces.sort(key=lambda a: -a.loyer)
        elif tri == "distance" and pos:
            annonces.sort(key=lambda a: distance(pos, a))
        return Response(self._enrichir(annonces, pos))

    def retrieve(self, request, *args, **kwargs):
        return Response(self._enrichir([self.get_object()], position_depuis(request.query_params))[0])

    def _enrichir(self, annonces, pos):
        med = medianes_loyers()
        sortie = []
        for a, d in zip(annonces, self.get_serializer(annonces, many=True).data):
            m, n = med.get((a.type_bien, a.quartier_id, a.periode), (None, 0))
            d["loyer_median_quartier"] = round(m) if m and n >= 3 else None   # repère seulement si assez d'annonces
            d["ecart_median_pct"] = round(100 * (a.loyer - m) / m) if d["loyer_median_quartier"] else None
            d["distance_km"] = distance(pos, a)
            sortie.append(d)
        return sortie

    def perform_create(self, serializer):
        serializer.save(auteur=self.request.user, valide=est_admin(self.request.user))

    def perform_destroy(self, instance):
        instance.active = False                 # retrait de la publication ; l'historique reste pour les repères
        instance.save(update_fields=["active"])

    @extend_schema(request={"multipart/form-data": {"type": "object", "properties": {"image": {"type": "string", "format": "binary"}}}},
                   responses={201: PhotoAnnonceSerializer})
    @action(detail=True, methods=["post"], url_path="photos", parser_classes=[MultiPartParser, FormParser])
    def ajouter_photo(self, request, pk=None):
        """Ajouter une photo (8 au maximum)."""
        return ajouter_photo(request, self.get_object(), PhotoAnnonce, "annonce", PhotoAnnonceSerializer)

    @action(detail=True, methods=["delete"], url_path=r"photos/(?P<photo_id>\d+)")
    def supprimer_photo(self, request, pk=None, photo_id=None):
        return supprimer_photo(self.get_object(), photo_id)

    @extend_schema(responses={200: dict})
    @action(detail=False, methods=["get"], permission_classes=[])
    def reperes(self, request):
        """Loyers médians publiés, par type de bien et quartier (mois)."""
        return Response([{"type_bien": t, "quartier_id": q, "periode": p, "loyer_median": round(m), "annonces": n}
                         for (t, q, p), (m, n) in sorted(medianes_loyers().items())])
