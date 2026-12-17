from rest_framework import serializers

from .models import EQUIPEMENTS, Avis, Lieu, PhotoLieu


class PhotoLieuSerializer(serializers.ModelSerializer):
    class Meta:
        model = PhotoLieu
        fields = ["id", "image", "ordre"]
        read_only_fields = ["ordre"]


class AvisSerializer(serializers.ModelSerializer):
    auteur_nom = serializers.SerializerMethodField()

    class Meta:
        model = Avis
        fields = ["id", "note", "commentaire", "auteur_nom", "cree_le"]
        read_only_fields = ["cree_le"]

    def get_auteur_nom(self, obj):
        u = obj.auteur
        return (u.first_name or u.username)[:30]


class LieuSerializer(serializers.ModelSerializer):
    photos = PhotoLieuSerializer(many=True, read_only=True)
    quartier_nom = serializers.CharField(source="quartier.nom", read_only=True)
    type_libelle = serializers.CharField(source="get_type_display", read_only=True)
    note_moyenne = serializers.FloatField(read_only=True, default=None)
    nb_avis = serializers.IntegerField(read_only=True, default=0)
    equipements = serializers.ListField(child=serializers.ChoiceField(choices=list(EQUIPEMENTS)), required=False)

    class Meta:
        model = Lieu
        fields = ["id", "nom", "type", "type_libelle", "description", "quartier", "quartier_nom", "lat", "lon",
                  "indication", "telephone", "horaires", "prix_min", "prix_max", "equipements", "photos",
                  "note_moyenne", "nb_avis", "valide", "cree_le"]
        read_only_fields = ["valide", "cree_le"]
        extra_kwargs = {"lat": {"required": False}, "lon": {"required": False}}

    def validate(self, attrs):
        q = attrs.get("quartier")
        if q and "lat" not in attrs and not self.instance:
            attrs["lat"], attrs["lon"] = q.lat, q.lon
        pmin, pmax = attrs.get("prix_min"), attrs.get("prix_max")
        if pmin and pmax and pmin > pmax:
            raise serializers.ValidationError("Le prix bas dépasse le prix haut.")
        return attrs
