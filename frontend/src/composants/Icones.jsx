// Jeu d'icônes au trait, dessinées pour BertouaPrix (24 × 24, contour 1,8 px).
// Aucune image ni police à télécharger : léger et net sur tous les écrans.
const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
               strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' }

const TRACES = {
  // interface
  menu: <><path d="M3 6h18" /><path d="M3 12h12" /><path d="M3 18h18" /></>,
  loupe: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  liste: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r="1" /><circle cx="3.5" cy="12" r="1" /><circle cx="3.5" cy="18" r="1" /></>,
  utilisateur: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  chariot: <><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2 3h3l2.6 12.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 7H6" /></>,
  repere: <><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  cloche: <><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0" /></>,
  etiquette: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.3" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  fleche: <path d="m9 6 6 6-6 6" />,
  flecheGauche: <path d="m15 6-6 6 6 6" />,
  telephone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />,
  bulle: <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2-5.4A8.4 8.4 0 1 1 21 11.5z" />,
  coche: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  croix: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  moins: <path d="M5 12h14" />,
  appareil: <><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.3l1.4-2h7.6l1.4 2h2.3A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /><circle cx="12" cy="12.5" r="3.5" /></>,
  horloge: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  etoile: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  calendrier: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  surface: <><path d="M4 4h16v16H4z" /><path d="M4 9h5V4M15 20v-5h5" /></>,
  lit: <><path d="M3 19V6" /><path d="M3 15h18v4" /><path d="M21 15v-3a3 3 0 0 0-3-3h-7v6" /><circle cx="7" cy="11.5" r="2" /></>,
  canape: <><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" /><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z" /><path d="M6 18v2M18 18v2" /></>,
  goutte: <path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" />,
  eclair: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  bouclier: <path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z" />,
  voiture: <><path d="M5 17h14v-5l-2-5H7l-2 5z" /><path d="M5 12h14" /><circle cx="8" cy="17" r="1.6" /><circle cx="16" cy="17" r="1.6" /></>,
  wifi: <><path d="M2 9a15 15 0 0 1 20 0" /><path d="M5 12.5a10 10 0 0 1 14 0" /><path d="M8.5 16a5 5 0 0 1 7 0" /><circle cx="12" cy="19.5" r=".6" /></>,
  flocon: <><path d="M12 2v20M4 7l16 10M20 7 4 17" /></>,
  soleil: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  note: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
  enfant: <><circle cx="12" cy="5" r="2.2" /><path d="M8 21l1.5-7L7 11l5-2 5 2-2.5 3L16 21" /></>,
  mobile: <><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  livraison: <><path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></>,
  coach: <><circle cx="9" cy="6" r="2.5" /><path d="M5 21v-5l-2-3 3-4h6l3 4" /><path d="M14 13h7" /></>,
  vestiaire: <><path d="M12 6a2 2 0 1 1 2 2c-1 0-2 .7-2 1.6V10" /><path d="M3 18l9-8 9 8z" /></>,
  boussole: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  courbe: <><path d="M3 3v18h18" /><path d="m7 15 4-4 3 3 6-7" /></>,
  calcul: <><rect x="5" y="2.5" width="14" height="19" rx="2" /><path d="M8 6.5h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h4" /></>,
  ampoule: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  alerte: <><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17h.01" /></>,
  hors_ligne: <><path d="M2 2l20 20" /><path d="M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.3M19 12.5a10 10 0 0 0-2.3-1.6M2 9a15 15 0 0 1 4.2-2.7M22 9a15 15 0 0 0-11-3.9" /></>,
  sortie: <><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" /><path d="M10 17l-5-5 5-5M5 12h11" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,

  // alimentation : catégories
  cereales: <><path d="M12 21V9" /><path d="M12 9c-3 0-4-2.5-4-5 2.5 0 4 1.5 4 5zM12 9c3 0 4-2.5 4-5-2.5 0-4 1.5-4 5zM12 14c-3 0-4-2.5-4-5 2.5 0 4 1.5 4 5zM12 14c3 0 4-2.5 4-5-2.5 0-4 1.5-4 5z" /></>,
  huiles: <><path d="M10 2h4v3h-4z" /><path d="M10 5 8 9v11a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2-4" /><path d="M8 13h8" /></>,
  frais: <><path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z" /><path d="M5 19 13 11" /></>,
  proteines: <><path d="M2 12c3-4.5 7-6 11-6 3 0 6 2 8 6-2 4-5 6-8 6-4 0-8-1.5-11-6z" /><path d="M2 12 0.5 9M2 12l-1.5 3" /><circle cx="16" cy="11" r=".8" /></>,
  hygiene: <><rect x="4" y="9" width="16" height="11" rx="4" /><circle cx="9" cy="5" r="2" /><circle cx="15" cy="4" r="1.3" /></>,
  energie: <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" />,
  boissons: <><path d="M6 3h12l-1.5 17a1.5 1.5 0 0 1-1.5 1.3H9a1.5 1.5 0 0 1-1.5-1.3z" /><path d="M6.5 9h11" /></>,
  produit: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,

  // alimentation : types de points de vente
  marche: <><path d="M3 10h18l-2 10H5z" /><path d="M7 10 10 4M17 10l-3-6" /><path d="M9 14v3M12 14v3M15 14v3" /></>,
  boutique: <><path d="M3 9l1.5-5h15L21 9" /><path d="M4 9v11h16V9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M10 20v-5h4v5" /></>,
  supermarche: <><path d="M3 21V8l9-5 9 5v13" /><path d="M7 21v-8h10v8" /><path d="M7 17h10" /></>,
  grossiste: <><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,

  // locations
  maison: <><path d="M3 11 12 4l9 7" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-6h4v6" /></>,
  appartement: <><path d="M4 21V4h11v17" /><path d="M15 9h5v12" /><path d="M7.5 8h1M11 8h1M7.5 12h1M11 12h1M7.5 16h1M11 16h1M17.5 13h.01M17.5 17h.01" /><path d="M2 21h20" /></>,
  studio: <><path d="M4 21V3h12v18" /><path d="M16 21h4" /><circle cx="12.5" cy="12" r=".8" /></>,
  chambre: <><path d="M3 19V6" /><path d="M3 15h18v4" /><path d="M21 15v-3a3 3 0 0 0-3-3h-7v6" /><circle cx="7" cy="11.5" r="2" /></>,
  local: <><path d="M3 9l1.5-5h15L21 9" /><path d="M4 9v11h16V9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M10 20v-5h4v5" /></>,
  terrain: <><path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z" /><path d="M9 4v13M15 7v13" /></>,
  vehicule: <><path d="M5 17h14v-5l-2-5H7l-2 5z" /><path d="M5 12h14" /><circle cx="8" cy="17" r="1.6" /><circle cx="16" cy="17" r="1.6" /></>,
  materiel: <><path d="M7 21v-6M17 21v-6" /><path d="M5 15h14" /><path d="M7 15V9a5 5 0 0 1 10 0v6" /></>,
  cle: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3M14 9l2 2" /></>,

  // coins sympas
  restaurant: <><path d="M7 2v8a2 2 0 0 0 2 2v10M11 2v8a2 2 0 0 1-2 2M9 2v6" /><path d="M17 22V2c-2 1.5-3 4-3 7v4h3" /></>,
  maquis: <><path d="M4 11h16" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M9 7c0-1.5 1-2 1-3.5M13 7c0-1.5 1-2 1-3.5" /><path d="M8 20l-1 2M16 20l1 2" /></>,
  cafe: <><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" /><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" /><path d="M8 2.5v2.5M12 2.5v2.5" /></>,
  lounge: <><path d="M6 3h12l-6 8z" /><path d="M12 11v9M8 21h8" /></>,
  parc: <><path d="M12 21v-6" /><path d="M12 15c-4 0-6-2.5-6-5.5S8.5 3 12 3s6 3.5 6 6.5-2 5.5-6 5.5z" /><path d="M5 21h14" /></>,
  sport: <><path d="M6.5 6.5v11M17.5 6.5v11M4 9v6M20 9v6M6.5 12h11" /></>,
  piscine: <><path d="M2 17c2 0 2-1.5 4-1.5S8 17 10 17s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5" /><path d="M2 21c2 0 2-1.5 4-1.5S8 21 10 21s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5" /><path d="M8 14V5a2 2 0 0 1 4 0M16 14V5a2 2 0 0 0-4 0M8 9h8" /></>,
  loisirs: <><rect x="2.5" y="7" width="19" height="11" rx="5.5" /><path d="M7 11v3M5.5 12.5h3" /><circle cx="16" cy="11.5" r=".8" /><circle cx="18" cy="13.5" r=".8" /></>,
  culture: <><path d="M3 5h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H3z" /><path d="M21 5h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z" /></>,
}

export default function Icone({ nom, taille = 18, ...reste }) {
  const t = TRACES[nom] || TRACES.produit
  return <svg {...base} width={taille} height={taille} {...reste}>{t}</svg>
}

// Raccourcis utilisés par les composants existants
const I = (nom) => (p) => <Icone nom={nom} taille={p.width || 18} {...p} />
export const Menu = I('menu')
export const Loupe = I('loupe')
export const Liste = I('liste')
export const Utilisateur = I('utilisateur')
export const Chariot = I('chariot')
export const Repere = I('repere')
export const Cloche = I('cloche')
export const Etiquette = I('etiquette')
export const Chevron = I('chevron')
export const FlecheDroite = I('fleche')
export const Telephone = I('telephone')
export const Bulle = I('bulle')
