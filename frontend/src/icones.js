// Correspondance entre les données et les icônes au trait (voir composants/Icones.jsx).
const PAR_MOT = [
  ['riz', 'cereales'], ['farine', 'cereales'], ['spaghetti', 'cereales'], ['manioc', 'cereales'], ['plantain', 'frais'],
  ['macabo', 'frais'], ['huile', 'huiles'], ['sucre', 'huiles'], ['sel', 'huiles'], ['cube', 'huiles'],
  ['tomate', 'frais'], ['oignon', 'frais'], ['arachide', 'frais'], ['piment', 'frais'], ['poisson', 'proteines'],
  ['maquereau', 'proteines'], ['sardine', 'proteines'], ['viande', 'proteines'], ['poulet', 'proteines'],
  ['œuf', 'proteines'], ['oeuf', 'proteines'], ['savon', 'hygiene'], ['lessive', 'hygiene'], ['gaz', 'energie'],
  ['pétrole', 'energie'], ['charbon', 'energie'], ['lait', 'boissons'], ['eau', 'boissons'], ['café', 'boissons'],
]
const PAR_CATEGORIE = {
  'Céréales et féculents': 'cereales', 'Huiles et condiments': 'huiles', 'Produits frais': 'frais', 'Protéines': 'proteines',
  'Hygiène et ménage': 'hygiene', 'Énergie': 'energie', 'Boissons et lait': 'boissons',
}
export function iconeProduit(nom = '') {
  const n = nom.toLowerCase()
  return (PAR_MOT.find(([m]) => n.includes(m)) || [null, 'produit'])[1]
}
export const iconeCategorie = (nom) => PAR_CATEGORIE[nom] || 'produit'
export const ICONES_PV = { marche: 'marche', boutique: 'boutique', supermarche: 'supermarche', grossiste: 'grossiste' }
