from rest_framework import serializers

from .models import Annonce, PhotoAnnonce


class PhotoAnnonceSerializer(serializers.ModelSerializer):
    class Meta:
        model = PhotoAnnonce
        fields = ["id", "image", "ordre"]
        read_only_fields = ["ordre"]


class AnnonceSerializer(serializers.ModelSerializer):
    photos = PhotoAnnonceSerializer(many=True, read_only=True)
    quartier_nom = serializers.CharField(source="quartier.nom", read_only=True)
    type_bien_libelle = serializers.CharField(source="get_type_bien_display", read_only=True)
    periode_libelle = serializers.CharField(source="get_periode_display", read_only=True)
    est_auteur = serializers.SerializerMethodField()
    # booléens : valeur par défaut explicite (un formulaire qui omet la case ne doit pas forcer False)
    meuble = serializers.BooleanField(default=False)
    eau_electricite_incluses = serializers.BooleanField(default=False)
    parking = serializers.BooleanField(default=False)
    gardiennage = serializers.BooleanField(default=False)
    active = serializers.BooleanField(default=True)

    class Meta:
        model = Annonce
        fields = ["id", "titre", "type_bien", "type_bien_libelle", "description", "quartier", "quartier_nom",
                  "lat", "lon", "loyer", "periode", "periode_libelle", "caution_mois", "pieces", "chambres",
                  "surface_m2", "meuble", "eau_electricite_incluses", "parking", "gardiennage", "disponible_le",
                  "telephone", "photos", "valide", "active", "est_auteur", "cree_le"]
        read_only_fields = ["valide", "cree_le"]
        extra_kwargs = {"lat": {"required": False}, "lon": {"required": False}}

    def get_est_auteur(self, obj):
        u = self.context.get("request").user if self.context.get("request") else None
        return bool(u and u.is_authenticated and obj.auteur_id == u.id)

    def validate(self, attrs):
        q = attrs.get("quartier") or getattr(self.instance, "quartier", None)
        if q and "lat" not in attrs and not self.instance:
            attrs["lat"], attrs["lon"] = q.lat, q.lon      # position par défaut : centre du quartier
        return attrs
