import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from releves.demo import MOT_DE_PASSE_DEMO, charger_demo


@pytest.fixture(scope="session")
def django_db_setup(django_db_setup, django_db_blocker):
    """Le jeu de démonstration est chargé une fois ; chaque test tourne dans une transaction annulée."""
    with django_db_blocker.unblock():
        charger_demo(aujourd_hui=timezone.now())


@pytest.fixture()
def client(db):
    return APIClient()


def _connecte(client, identifiant):
    r = client.post("/api/auth/jeton/", {"username": identifiant, "password": MOT_DE_PASSE_DEMO})
    assert r.status_code == 200, r.content
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {r.json()['access']}")
    return client


@pytest.fixture()
def connecte(client):
    return lambda identifiant: _connecte(client, identifiant)
