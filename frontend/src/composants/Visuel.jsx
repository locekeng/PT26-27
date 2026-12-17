import { useState } from 'react'
import { iconeProduit } from '../icones'
import Icone from './Icones'

// Photo si elle existe ; sinon une vignette sobre aux couleurs de l'univers, avec une icône au trait.
export default function Visuel({ nom, image, icone, taille = 46 }) {
  const [charge, setCharge] = useState(false)
  const [erreur, setErreur] = useState(false)
  if (!image || erreur) {
    return <span className="vignette-vide" aria-hidden><Icone nom={icone || iconeProduit(nom)} taille={taille} strokeWidth={1.4} /></span>
  }
  return (
    <img src={image} alt={nom} loading="lazy" decoding="async" className={`photo ${charge ? 'chargee' : ''}`}
         onLoad={() => setCharge(true)} onError={() => setErreur(true)} />
  )
}
