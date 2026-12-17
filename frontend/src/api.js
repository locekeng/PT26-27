// Petite couche d'accès à l'API Django REST, avec jeton JWT et rafraîchissement automatique.
const BASE = import.meta.env.VITE_API_URL || '/api'
const CLE = 'bp_jetons'

export const jetons = {
  lire: () => JSON.parse(localStorage.getItem(CLE) || 'null'),
  ecrire: (j) => (j ? localStorage.setItem(CLE, JSON.stringify(j)) : localStorage.removeItem(CLE)),
}

export class ErreurApi extends Error {
  constructor(statut, donnees) {
    super(messageErreur(donnees) || `Erreur ${statut}`)
    this.statut = statut
    this.donnees = donnees
  }
}

function messageErreur(d) {
  if (!d) return ''
  if (typeof d === 'string') return d
  if (d.detail) return d.detail
  return Object.entries(d)
    .map(([k, v]) => `${k === 'non_field_errors' ? '' : k + ' : '}${Array.isArray(v) ? v.join(' ') : v}`)
    .join(' · ')
}

async function rafraichir() {
  const j = jetons.lire()
  if (!j?.refresh) return false
  const r = await fetch(`${BASE}/auth/jeton/rafraichir/`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh: j.refresh }),
  })
  if (!r.ok) { jetons.ecrire(null); return false }
  jetons.ecrire({ ...j, access: (await r.json()).access })
  return true
}

export async function api(chemin, { methode = 'GET', corps, params, reessai = true } = {}) {
  const url = new URL(BASE + chemin, window.location.origin)
  Object.entries(params || {}).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && url.searchParams.set(k, v))
  const formulaire = corps instanceof FormData          // envoi de fichiers (images)
  const entetes = formulaire ? {} : { 'Content-Type': 'application/json' }
  const j = jetons.lire()
  if (j?.access) entetes.Authorization = `Bearer ${j.access}`
  let r
  try {
    r = await fetch(url, { method: methode, headers: entetes, body: corps ? (formulaire ? corps : JSON.stringify(corps)) : undefined })
  } catch {
    throw new ErreurApi(0, 'Connexion impossible : vérifiez votre réseau.')
  }
  if (r.status === 401 && reessai && j?.refresh && (await rafraichir())) {
    return api(chemin, { methode, corps, params, reessai: false })
  }
  const texte = await r.text()
  let donnees = null
  try { donnees = texte ? JSON.parse(texte) : null } catch {
    // réponse non JSON : en général, le serveur Django n'est pas lancé (le proxy de Vite renvoie une erreur)
    throw new ErreurApi(r.status, `Le serveur ne répond pas correctement (code ${r.status}). Le back-end Django est-il lancé ?`)
  }
  if (!r.ok) throw new ErreurApi(r.status, donnees)
  return donnees
}

export const fcfa = (n) => (n === null || n === undefined ? '—' : `${Math.round(n).toLocaleString('fr-FR')} FCFA`)
export const UNITES = { kg: 'le kg', L: 'le litre', piece: "l'unité", sac25kg: 'le sac de 25 kg' }
