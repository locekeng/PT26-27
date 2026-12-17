import { useState } from 'react'
import { iconeProduit } from '../icones'

// Image du produit si elle existe, sinon pictogramme ; chargement différé et apparition en fondu.
export default function Visuel({ nom, image, icone }) {
  const [charge, setCharge] = useState(false)
  const [erreur, setErreur] = useState(false)
  if (!image || erreur) return <span>{icone || iconeProduit(nom)}</span>
  return (
    <img src={image} alt={nom} loading="lazy" decoding="async" className={`photo ${charge ? 'chargee' : ''}`}
         onLoad={() => setCharge(true)} onError={() => setErreur(true)} />
  )
}
