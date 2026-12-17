"""Briques communes aux univers Locations et Coins sympas."""
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response

from catalogue.models import Quartier
from comptes.permissions import est_admin
from moteur.scoring import haversine_km


class ProprietaireOuLecture(permissions.BasePermission):
    """Lecture pour tous ; modification par l'auteur (champ `champ_auteur`) ou un admin."""

    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS or request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return est_admin(request.user) or getattr(obj, view.champ_auteur + "_id") == request.user.id


def position_depuis(params):
    """(lat, lon) depuis ?lat=&lon= ou ?quartier_id=, sinon None."""
    try:
        if params.get("lat") and params.get("lon"):
            return float(params["lat"]), float(params["lon"])
        if params.get("quartier_id"):
            q = Quartier.objects.filter(pk=params["quartier_id"]).first()
            return (q.lat, q.lon) if q else None
    except ValueError:
        return None
    return None


def distance(pos, obj):
    return None if pos is None else round(haversine_km(pos[0], pos[1], obj.lat, obj.lon), 2)


def ajouter_photo(request, objet, modele_photo, champ, serializer_photo, max_photos=8):
    """Ajoute une photo (multipart, champ « image ») à une annonce ou un lieu."""
    if objet.photos.count() >= max_photos:
        return Response({"detail": f"{max_photos} photos au maximum."}, status=status.HTTP_400_BAD_REQUEST)
    s = serializer_photo(data=request.data)
    s.is_valid(raise_exception=True)
    s.save(**{champ: objet, "ordre": objet.photos.count()})
    return Response(s.data, status=status.HTTP_201_CREATED)


def supprimer_photo(objet, photo_id):
    photo = get_object_or_404(objet.photos, pk=photo_id)
    photo.image.delete(save=False)
    photo.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
