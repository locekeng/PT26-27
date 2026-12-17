import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, jetons } from './api'

const Ctx = createContext(null)
const lireLocal = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut } catch { return defaut } }

export function Fournisseur({ children }) {
  const [utilisateur, setUtilisateur] = useState(null)
  const [quartierId, setQuartierId] = useState(() => lireLocal('bp_quartier', ''))
  const [panier, setPanier] = useState(() => lireLocal('bp_panier', []))   // [{produit_id, produit, quantite}]
  const [quartiers, setQuartiers] = useState([])
  const [categories, setCategories] = useState([])
  const [toast, setToast] = useState(null)

  useEffect(() => { localStorage.setItem('bp_quartier', JSON.stringify(quartierId)) }, [quartierId])
  useEffect(() => { localStorage.setItem('bp_panier', JSON.stringify(panier)) }, [panier])
  useEffect(() => {
    api('/quartiers/').then(setQuartiers).catch(() => {})
    api('/categories/').then(setCategories).catch(() => {})
    if (jetons.lire()) api('/auth/moi/').then(setUtilisateur).catch(() => jetons.ecrire(null))
  }, [])

  const notifier = useCallback((message, type = 'ok') => {
    setToast({ message, type, id: Date.now() })
    setTimeout(() => setToast(null), 3200)
  }, [])

  const connexion = async (username, password) => {
    jetons.ecrire(await api('/auth/jeton/', { methode: 'POST', corps: { username, password } }))
    const u = await api('/auth/moi/')
    setUtilisateur(u)
    if (u.quartier && !quartierId) setQuartierId(u.quartier)
    return u
  }
  const deconnexion = () => { jetons.ecrire(null); setUtilisateur(null) }

  const ajouterAuPanier = (produit_id, produit, quantite = 1) => {
    setPanier((p) => {
      const l = p.find((x) => x.produit_id === produit_id)
      return l ? p.map((x) => (x === l ? { ...x, quantite: x.quantite + quantite } : x))
               : [...p, { produit_id, produit, quantite }]
    })
    notifier(`${produit} ajouté au panier`)
  }

  const valeur = useMemo(() => ({
    utilisateur, connexion, deconnexion, quartierId, setQuartierId, quartiers, categories,
    panier, setPanier, ajouterAuPanier, toast, notifier,
  }), [utilisateur, quartierId, quartiers, categories, panier, toast]) // eslint-disable-line
  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>
}

export const useApp = () => useContext(Ctx)
