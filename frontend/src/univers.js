// Les trois univers de BertouaPrix : chacun a son chemin, sa palette (styles.css) et ses libellés.
export const UNIVERS = {
  alimentation: { nom: 'Alimentation', court: 'Courses', chemin: '/', icone: 'chariot',
                  invite: 'Riz, huile, bobolo, maquereau…', recherche: (q) => `/recherche?q=${encodeURIComponent(q)}` },
  locations: { nom: 'Locations', court: 'Locations', chemin: '/locations', icone: 'cle',
               invite: 'Studio meublé, maison 3 chambres, véhicule…', recherche: (q) => `/locations?q=${encodeURIComponent(q)}` },
  lieux: { nom: 'Coins sympas', court: 'Sorties', chemin: '/coins-sympas', icone: 'parc',
           invite: 'Restaurant, parc, salle de sport…', recherche: (q) => `/coins-sympas?q=${encodeURIComponent(q)}` },
}

export function universDe(chemin) {
  if (chemin.startsWith('/locations')) return 'locations'
  if (chemin.startsWith('/coins-sympas')) return 'lieux'
  return 'alimentation'
}

export const TYPES_BIEN = [
  ['maison', 'Maisons'], ['appartement', 'Appartements'], ['studio', 'Studios'], ['chambre', 'Chambres'],
  ['local', 'Locaux'], ['terrain', 'Terrains'], ['vehicule', 'Véhicules'], ['materiel', 'Matériel'],
]
export const PERIODES = [['mois', 'par mois'], ['semaine', 'par semaine'], ['jour', 'par jour'], ['nuit', 'par nuit']]
export const PERIODE_COURTE = { mois: '/ mois', semaine: '/ semaine', jour: '/ jour', nuit: '/ nuit' }

export const TYPES_LIEU = [
  ['restaurant', 'Restaurants'], ['maquis', 'Maquis'], ['cafe', 'Cafés'], ['lounge', 'Bars et lounges'],
  ['parc', 'Parcs'], ['sport', 'Sport'], ['piscine', 'Piscines'], ['loisirs', 'Loisirs'], ['culture', 'Culture'],
]
export const EQUIPEMENTS = {
  wifi: ['Wi-Fi', 'wifi'], parking: ['Parking', 'voiture'], climatisation: ['Climatisation', 'flocon'],
  terrasse: ['Terrasse', 'soleil'], livraison: ['Livraison', 'livraison'], enfants: ['Adapté aux enfants', 'enfant'],
  musique: ['Musique live', 'note'], paiement_mobile: ['Paiement mobile', 'mobile'], vestiaires: ['Vestiaires', 'vestiaire'],
  coach: ['Coach', 'coach'],
}
