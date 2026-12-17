from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from catalogue.models import Produit, Quartier
from comptes.permissions import EstAdmin

from . import services
from .serializers import (OffreSortieSerializer, OffresSerializer, PanierSerializer,
                          RechercheSerializer)


def _position(d):
    try:
        return services.position(d.get("quartier_id"), d.get("lat"), d.get("lon"))
    except Quartier.DoesNotExist:
        raise ValidationError({"quartier_id": "Quartier inconnu."})


class RechercheView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(parameters=[RechercheSerializer], responses={200: dict})
    def get(self, request):
        """Recherche tolérante (fautes, appellations locales) puis offres classées par score.
        Position : ?quartier_id= ou ?lat=&lon= ; poids : ?w_prix=&w_distance=..."""
        s = RechercheSerializer(data=request.query_params)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        pos = _position(d)
        resultats = []
        trouves = services.index().recherche_approximative(d["q"], k=5)
        images = {p.id: (p.image.url if p.image else None)
                  for p in Produit.objects.filter(id__in=[t.produit_id for t in trouves])}
        for t in trouves:
            offres = services.offres_notees(t.produit_id, pos, s.poids(), d["equitable"], d["quantite"])
            resultats.append({"produit_id": t.produit_id, "produit": t.nom, "image": images.get(t.produit_id),
                              "pertinence": round(t.score, 1),
                              "offres": OffreSortieSerializer(offres[:d["k"]], many=True).data})
        return Response({"requete": d["q"], "position": pos, "resultats": resultats})


class OffresProduitView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(parameters=[OffresSerializer], responses={200: OffreSortieSerializer(many=True)})
    def get(self, request, produit_id: int):
        """Toutes les offres courantes d'un produit, classées par score."""
        get_object_or_404(Produit, pk=produit_id)
        s = OffresSerializer(data=request.query_params)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        offres = services.offres_notees(produit_id, _position(d), None, d["equitable"], d["quantite"])
        return Response(OffreSortieSerializer(offres, many=True).data)


def _formater(sol, besoins, r, noms_p):
    if sol is None:
        return None
    pvs = r["points_vente"]
    return {
        "lignes": [{"produit_id": p, "produit": noms_p[p], "point_vente_id": v,
                    "point_vente": pvs[v].point_vente, "quantite": besoins[p],
                    "prix_unitaire": round(r["prix"][p, v], 1),
                    "sous_total": round(r["prix"][p, v] * besoins[p])}
                   for p, v in sol["affectation"].items()],
        "points_visites": [{"id": v, "nom": pvs[v].point_vente, "quartier": pvs[v].quartier,
                            "lat": pvs[v].lat, "lon": pvs[v].lon, "cout_trajet": round(r["cout_visite"][v])}
                           for v in sol["points_visites"]],
        "cout_produits": round(sol["cout_produits"]),
        "cout_deplacement": round(sol["cout_deplacement"]),
        "cout_total": round(sol["cout_total"]),
    }


class PanierView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(request=PanierSerializer, responses={200: dict})
    def post(self, request):
        """Panier optimal (PuLP) : « coût minimal » et « une seule boutique », trajets compris."""
        s = PanierSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        besoins = {}
        for l in d["lignes"]:
            besoins[l["produit_id"]] = besoins.get(l["produit_id"], 0) + l["quantite"]
        noms_p = dict(Produit.objects.filter(id__in=besoins).values_list("id", "nom"))
        inconnus = set(besoins) - set(noms_p)
        if inconnus:
            raise ValidationError({"lignes": f"Produits inconnus : {sorted(inconnus)}"})
        r = services.panier(besoins, _position(d))
        if r["cout_minimal"] is None:
            return Response({"detail": "Au moins un produit n'est disponible dans aucun point de vente."},
                            status=status.HTTP_422_UNPROCESSABLE_ENTITY)
        cm = _formater(r["cout_minimal"], besoins, r, noms_p)
        ub = _formater(r["une_boutique"], besoins, r, noms_p)
        return Response({"cout_minimal": cm, "une_boutique": ub,
                         "economie_vs_une_boutique": (ub["cout_total"] - cm["cout_total"]) if ub else None})


class EquiteView(APIView):
    permission_classes = [EstAdmin]

    @extend_schema(responses={200: dict})
    def get(self, request):
        """Exposition des petits vendeurs (1 = proportionnelle) avant et après correction."""
        return Response(services.statistiques_equite())
