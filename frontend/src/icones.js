// Pictogrammes légers (emoji) : aucune image à télécharger, adapté aux connexions lentes.
const PAR_MOT = [
  ['riz', '🍚'], ['farine', '🌾'], ['spaghetti', '🍝'], ['manioc', '🥖'], ['plantain', '🍌'], ['macabo', '🥔'],
  ['huile', '🫗'], ['sucre', '🧂'], ['sel', '🧂'], ['cube', '🧊'], ['tomate', '🍅'], ['oignon', '🧅'],
  ['arachide', '🥜'], ['piment', '🌶️'], ['poisson', '🐟'], ['viande', '🥩'], ['poulet', '🍗'], ['œuf', '🥚'],
  ['oeuf', '🥚'], ['sardine', '🥫'], ['savon', '🧼'], ['lessive', '🫧'], ['gaz', '🔥'], ['pétrole', '🛢️'],
  ['charbon', '♨️'], ['lait', '🥛'], ['eau', '💧'], ['café', '☕'],
]
const PAR_CATEGORIE = {
  'Céréales et féculents': '🌾', 'Huiles et condiments': '🫗', 'Produits frais': '🥬', 'Protéines': '🍗',
  'Hygiène et ménage': '🧼', 'Énergie': '🔥', 'Boissons et lait': '🥛',
}
export function iconeProduit(nom = '') {
  const n = nom.toLowerCase()
  return (PAR_MOT.find(([m]) => n.includes(m)) || [null, '🛒'])[1]
}
export const iconeCategorie = (nom) => PAR_CATEGORIE[nom] || '🛍️'
export const ICONES_PV = { marche: '🧺', boutique: '🏪', supermarche: '🏬', grossiste: '📦' }
