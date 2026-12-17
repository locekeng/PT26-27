from rest_framework import serializers

POIDS = ("prix", "distance", "fiabilite", "fraicheur")


class PositionSerializer(serializers.Serializer):
    quartier_id = serializers.IntegerField(required=False)
    lat = serializers.FloatField(required=False, min_value=-90, max_value=90)
    lon = serializers.FloatField(required=False, min_value=-180, max_value=180)


class RechercheSerializer(PositionSerializer):
    q = serializers.CharField(min_length=1, max_length=100)
    quantite = serializers.FloatField(required=False, default=1, min_value=0.001)
    equitable = serializers.BooleanField(required=False, default=True)
    k = serializers.IntegerField(required=False, default=10, min_value=1, max_value=50)
    w_prix = serializers.FloatField(required=False, min_value=0)
    w_distance = serializers.FloatField(required=False, min_value=0)
    w_fiabilite = serializers.FloatField(required=False, min_value=0)
    w_fraicheur = serializers.FloatField(required=False, min_value=0)

    def poids(self):
        d = self.validated_data
        return {k: d[f"w_{k}"] for k in POIDS if f"w_{k}" in d}


class OffresSerializer(PositionSerializer):
    quantite = serializers.FloatField(required=False, default=1, min_value=0.001)
    equitable = serializers.BooleanField(required=False, default=True)


class LignePanierSerializer(serializers.Serializer):
    produit_id = serializers.IntegerField()
    quantite = serializers.FloatField(default=1, min_value=0.001)


class PanierSerializer(PositionSerializer):
    lignes = LignePanierSerializer(many=True, allow_empty=False)


class OffreSortieSerializer(serializers.Serializer):
    releve_id = serializers.IntegerField()
    point_vente_id = serializers.IntegerField()
    point_vente = serializers.CharField()
    photo_pv = serializers.CharField()
    type = serializers.CharField(source="type_pv")
    taille = serializers.CharField(source="taille_pv")
    quartier = serializers.CharField()
    lat = serializers.FloatField()
    lon = serializers.FloatField()
    prix = serializers.IntegerField()
    quantite = serializers.FloatField()
    prix_unitaire = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()
    cout_transport = serializers.SerializerMethodField()
    cout_rendu = serializers.SerializerMethodField()
    source = serializers.CharField()
    confirmations = serializers.IntegerField(source="n_confirmations")
    date_releve = serializers.DateTimeField()
    criteres = serializers.DictField()
    score = serializers.SerializerMethodField()

    def get_prix_unitaire(self, o):
        return round(o.prix_unitaire, 1)

    def get_distance_km(self, o):
        return None if o.distance_km is None else round(o.distance_km, 2)

    def get_cout_transport(self, o):
        return round(o.cout_transport)

    def get_cout_rendu(self, o):
        return round(o.cout_rendu)

    def get_score(self, o):
        return round(o.score, 3)
