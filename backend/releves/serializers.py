from django.utils import timezone
from rest_framework import serializers

from comptes.permissions import est_admin

from .models import Alerte, Notification, RelevePrix
from .services import est_vraisemblable


class ReleveSerializer(serializers.ModelSerializer):
    produit_nom = serializers.CharField(source="produit.nom", read_only=True)
    point_vente_nom = serializers.CharField(source="point_vente.nom", read_only=True)
    # default explicite : sinon DRF met False quand un formulaire omet la case
    disponible = serializers.BooleanField(default=True)
    date_releve = serializers.DateTimeField(required=False,
                                            help_text="Réservé aux enquêteurs ; sinon, l'heure actuelle.")

    class Meta:
        model = RelevePrix
        fields = ["id", "produit", "produit_nom", "point_vente", "point_vente_nom", "prix", "quantite",
                  "disponible", "source", "contributeur", "date_releve"]
        read_only_fields = ["source", "contributeur"]

    def validate(self, attrs):
        u = self.context["request"].user
        pv = attrs["point_vente"]
        if u.role == "commercant" and not est_admin(u) and pv.proprietaire_id != u.id:
            raise serializers.ValidationError("Un commerçant ne saisit des prix que pour ses points de vente.")
        if not pv.valide and pv.proprietaire_id != u.id and not est_admin(u):
            raise serializers.ValidationError("Point de vente en attente de validation.")
        if "date_releve" in attrs:
            if u.source_releve != "terrain":
                attrs.pop("date_releve")
            elif attrs["date_releve"] > timezone.now():
                raise serializers.ValidationError("La date du relevé est dans le futur.")
        ok, med = est_vraisemblable(attrs["produit"].id, attrs["prix"] / attrs.get("quantite", 1))
        if not ok:
            raise serializers.ValidationError(
                f"Prix invraisemblable (médiane actuelle : {med:.0f} FCFA par unité).")
        return attrs

    def create(self, data):
        u = self.context["request"].user
        data.setdefault("date_releve", timezone.now())
        return RelevePrix.objects.create(contributeur=u, source=u.source_releve, **data)


class AlerteSerializer(serializers.ModelSerializer):
    produit_nom = serializers.CharField(source="produit.nom", read_only=True)
    active = serializers.BooleanField(default=True)

    class Meta:
        model = Alerte
        fields = ["id", "produit", "produit_nom", "prix_cible", "active", "cree_le"]


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "message", "lue", "cree_le", "alerte", "releve"]
        read_only_fields = ["message", "cree_le", "alerte", "releve"]
