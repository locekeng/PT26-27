"""Recherche de produits.

Deux moteurs sont fournis pour pouvoir les comparer :
- `recherche_exacte` : reproduit l'existant (recherche par mot exact dans le nom) ;
- `recherche_approximative` : normalisation (accents, casse, pluriels, unités),
  dictionnaire de synonymes (appellations locales, anglais) et similarité floue
  (tolérance aux fautes de frappe), dans l'esprit du moteur sémantique de
  Siciliani et al. (2023).
"""
import re
import unicodedata
from dataclasses import dataclass

from rapidfuzz import fuzz

UNITES = {
    "kilo": "kg", "kilos": "kg", "kgs": "kg", "kilogramme": "kg", "kilogrammes": "kg",
    "litre": "l", "litres": "l", "gramme": "g", "grammes": "g", "gr": "g",
}
MOTS_VIDES = {"de", "du", "des", "la", "le", "les", "un", "une", "en", "au", "aux", "a", "d", "l", "prix", "cherche", "acheter"}


def normaliser(texte: str) -> str:
    """Minuscules, sans accents, ponctuation retirée, unités et pluriels simplifiés."""
    t = unicodedata.normalize("NFKD", texte.lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    t = t.replace("œ", "oe")
    t = re.sub(r"(\d)\s*(kg|g|l)\b", r"\1 \2", t)        # 25kg -> 25 kg
    t = re.sub(r"[^a-z0-9 ]+", " ", t)
    mots = []
    for m in t.split():
        m = UNITES.get(m, m)
        if m in MOTS_VIDES:
            continue
        if len(m) > 3 and m.endswith("s") and not m.endswith("ss"):
            m = m[:-1]                                     # pluriel simple
        mots.append(m)
    return " ".join(mots)


@dataclass
class Resultat:
    produit_id: int
    nom: str
    score: float


class IndexProduits:
    def __init__(self, produits: list[tuple[int, str]], synonymes: list[tuple[int, str]]):
        self.noms = {pid: nom for pid, nom in produits}
        self.termes: dict[int, list[str]] = {pid: [normaliser(nom)] for pid, nom in produits}
        for pid, terme in synonymes:
            self.termes.setdefault(pid, []).append(normaliser(terme))

    def recherche_exacte(self, requete: str, k: int = 5) -> list[Resultat]:
        """Existant : la requête doit apparaître telle quelle dans le nom du produit."""
        q = requete.strip().lower()
        res = [Resultat(pid, nom, 1.0) for pid, nom in self.noms.items() if q and q in nom.lower()]
        return res[:k]

    def recherche_approximative(self, requete: str, k: int = 5, seuil: float = 60.0) -> list[Resultat]:
        q = normaliser(requete)
        if not q:
            return []
        res = []
        for pid, termes in self.termes.items():
            meilleur = 0.0
            for t in termes:
                if q == t:
                    s = 100.0
                else:
                    # token_set_ratio : ordre des mots indifférent ; ratio : fautes de frappe
                    s = max(fuzz.token_set_ratio(q, t), fuzz.ratio(q, t), fuzz.partial_ratio(q, t) * 0.9)
                    if t.startswith(q) or q.startswith(t):
                        s = max(s, 92.0)
                meilleur = max(meilleur, s)
            # léger bonus au nom officiel pour départager les ex aequo
            if meilleur >= seuil:
                bonus = 0.5 if fuzz.token_set_ratio(q, termes[0]) >= meilleur else 0.0
                res.append(Resultat(pid, self.noms[pid], meilleur + bonus))
        res.sort(key=lambda r: (-r.score, len(r.nom)))
        if res:
            # on écarte les résultats très en dessous du meilleur (bruit de la similarité floue)
            res = [r for r in res if r.score >= res[0].score - 20]
        return res[:k]
