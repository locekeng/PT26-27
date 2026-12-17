from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import LimitOffsetPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from catalogue.models import Produit

from .models import Alerte, Confirmation, Notification, RelevePrix
from .serializers import AlerteSerializer, NotificationSerializer, ReleveSerializer
from .services import historique


class Pagination(LimitOffsetPagination):
    default_limit = 50
    max_limit = 500


class ReleveViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin,
                    viewsets.GenericViewSet):
    """Relevés de prix (jamais modifiés ni supprimés par l'API : l'historique est conservé).
    Filtres : ?produit=, ?point_vente=, ?mes=1."""
    serializer_class = ReleveSerializer
    pagination_class = Pagination

    def get_queryset(self):
        qs = RelevePrix.objects.select_related("produit", "point_vente").filter(point_vente__valide=True)
        p = self.request.query_params
        if p.get("produit"):
            qs = qs.filter(produit_id=p["produit"])
        if p.get("point_vente"):
            qs = qs.filter(point_vente_id=p["point_vente"])
        if p.get("mes") and self.request.user.is_authenticated:
            qs = RelevePrix.objects.filter(contributeur=self.request.user).select_related("produit", "point_vente")
        return qs

    @extend_schema(request=None, responses={200: dict})
    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated])
    def confirmer(self, request, pk=None):
        """Confirmer qu'un prix est exact (augmente sa fiabilité dans le score)."""
        r = get_object_or_404(RelevePrix, pk=pk)
        if r.contributeur_id == request.user.id:
            return Response({"detail": "On ne confirme pas son propre relevé."}, status=status.HTTP_400_BAD_REQUEST)
        Confirmation.objects.get_or_create(releve=r, utilisateur=request.user)
        return Response({"releve_id": r.id, "confirmations": r.confirmations.count()})


class HistoriqueView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(parameters=[OpenApiParameter("jours", int, description="Défaut : 30")],
                   responses={200: dict})
    def get(self, request, produit_id: int):
        """Historique des prix unitaires (par jour), prix repère et écart du meilleur prix actuel."""
        get_object_or_404(Produit, pk=produit_id)
        jours = min(int(request.query_params.get("jours", 30)), 365)
        return Response(historique(produit_id, jours))


class AlerteViewSet(viewsets.ModelViewSet):
    """Mes alertes de prix."""
    serializer_class = AlerteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Alerte.objects.filter(utilisateur=self.request.user).select_related("produit")

    def perform_create(self, serializer):
        serializer.save(utilisateur=self.request.user)


class NotificationViewSet(mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """Mes notifications. PATCH {"lue": true} pour en marquer une comme lue. ?non_lues=1."""
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Notification.objects.filter(utilisateur=self.request.user)
        if self.request.query_params.get("non_lues"):
            qs = qs.filter(lue=False)
        return qs

    @extend_schema(request=None, responses={200: dict})
    @action(detail=False, methods=["post"])
    def tout_lire(self, request):
        n = self.get_queryset().filter(lue=False).update(lue=True)
        return Response({"marquees": n})




class BonnesAffairesView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(parameters=[OpenApiParameter("categorie", int), OpenApiParameter("limite", int)],
                   responses={200: dict})
    def get(self, request):
        """Produits les plus en dessous de leur prix repère sur 30 jours."""
        from .services import bonnes_affaires
        cat = request.query_params.get("categorie")
        limite = min(int(request.query_params.get("limite", 10)), 50)
        return Response(bonnes_affaires(int(cat) if cat else None, limite))
