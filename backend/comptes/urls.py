from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import InscriptionView, MoiView

urlpatterns = [
    path("inscription/", InscriptionView.as_view(), name="inscription"),
    path("jeton/", TokenObtainPairView.as_view(), name="jeton"),
    path("jeton/rafraichir/", TokenRefreshView.as_view(), name="jeton-rafraichir"),
    path("moi/", MoiView.as_view(), name="moi"),
]
