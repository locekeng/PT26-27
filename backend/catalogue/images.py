"""Traitement des images envoyées : contrôle, redimensionnement, compression.

Les fichiers sont rangés dans MEDIA_ROOT (disque, ou stockage objet en production) ;
la base MySQL garde leur chemin. C'est la pratique recommandée par Django : la base reste
légère et les images sont servies directement, avec mise en cache, par le serveur web.
"""
import io
import uuid

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

TAILLE_MAX_OCTETS = 5 * 1024 * 1024     # 5 Mo à l'envoi
COTE_MAX_PX = 800                       # assez pour un écran de téléphone
FORMATS_ACCEPTES = {"JPEG", "PNG", "WEBP"}


def valider_image(fichier):
    if fichier.size > TAILLE_MAX_OCTETS:
        raise ValidationError("Image trop lourde (5 Mo au maximum).")
    try:
        img = Image.open(fichier)
        img.verify()
    except (UnidentifiedImageError, OSError):
        raise ValidationError("Le fichier n'est pas une image lisible.")
    finally:
        fichier.seek(0)
    if img.format not in FORMATS_ACCEPTES:
        raise ValidationError("Formats acceptés : JPEG, PNG ou WebP.")


def optimiser(fichier, prefixe: str) -> ContentFile:
    """Redresse (EXIF), réduit à 800 px de côté et recompresse en WebP (≈ 30 à 80 Ko)."""
    img = ImageOps.exif_transpose(Image.open(fichier))
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGBA" if "transparency" in img.info else "RGB")
    img.thumbnail((COTE_MAX_PX, COTE_MAX_PX))
    sortie = io.BytesIO()
    img.save(sortie, "WEBP", quality=80, method=4)
    return ContentFile(sortie.getvalue(), name=f"{prefixe}-{uuid.uuid4().hex[:12]}.webp")
