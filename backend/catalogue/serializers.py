from rest_framework import serializers

from .models import Categorie, PointVente, Produit, Quartier, Synonyme


class CategorieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categorie
        fields = ["id", "nom"]


class QuartierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Quartier
        fields = ["id", "nom", "lat", "lon"]


class ProduitSerializer(serializers.ModelSerializer):
    categorie_nom = serializers.CharField(source="categorie.nom", read_only=True)
    synonymes = serializers.SlugRelatedField(many=True, read_only=True, slug_field="terme")

    class Meta:
        model = Produit
        fields = ["id", "nom", "categorie", "categorie_nom", "unite_ref", "synonymes"]


class SynonymeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Synonyme
        fields = ["id", "produit", "terme"]


class PointVenteSerializer(serializers.ModelSerializer):
    quartier_nom = serializers.CharField(source="quartier.nom", read_only=True)

    class Meta:
        model = PointVente
        fields = ["id", "nom", "type", "taille", "quartier", "quartier_nom", "lat", "lon", "telephone",
                  "proprietaire", "valide"]
        read_only_fields = ["proprietaire", "valide"]
