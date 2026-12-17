from rest_framework import generics, permissions

from .serializers import InscriptionSerializer, UtilisateurSerializer


class InscriptionView(generics.CreateAPIView):
    """Créer un compte consommateur ou commerçant."""
    serializer_class = InscriptionSerializer
    permission_classes = [permissions.AllowAny]


class MoiView(generics.RetrieveUpdateAPIView):
    """Profil de l'utilisateur connecté."""
    serializer_class = UtilisateurSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user
