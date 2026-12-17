from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Utilisateur


class UtilisateurSerializer(serializers.ModelSerializer):
    class Meta:
        model = Utilisateur
        fields = ["id", "username", "first_name", "last_name", "email", "telephone", "role", "quartier"]
        read_only_fields = ["id", "username", "role"]


class InscriptionSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    role = serializers.ChoiceField(
        choices=[Utilisateur.Role.CONSOMMATEUR, Utilisateur.Role.COMMERCANT],
        default=Utilisateur.Role.CONSOMMATEUR,
        help_text="Les rôles enquêteur et admin sont attribués par un administrateur.")

    class Meta:
        model = Utilisateur
        fields = ["id", "username", "password", "first_name", "last_name", "email", "telephone",
                  "role", "quartier"]

    def validate(self, attrs):
        validate_password(attrs["password"], Utilisateur(**{k: v for k, v in attrs.items() if k != "password"}))
        return attrs

    def create(self, data):
        pwd = data.pop("password")
        u = Utilisateur(**data)
        u.set_password(pwd)
        u.save()
        return u
