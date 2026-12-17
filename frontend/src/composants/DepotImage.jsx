import { useEffect, useRef, useState } from 'react'
import Icone from './Icones'

// Choix d'une image (clic ou glisser-déposer) avec aperçu avant l'envoi.
export default function DepotImage({ valeur, onChange, actuelle, texte = 'Choisir une photo' }) {
  const [survol, setSurvol] = useState(false)
  const [apercu, setApercu] = useState(null)
  const entree = useRef(null)
  useEffect(() => {
    if (!valeur) { setApercu(null); if (entree.current) entree.current.value = ''; return }
    const url = URL.createObjectURL(valeur)
    setApercu(url)
    return () => URL.revokeObjectURL(url)
  }, [valeur])
  const choisir = (f) => { if (f && f.type.startsWith('image/')) onChange(f) }
  return (
    <label className={`zone-depot ${survol ? 'survol' : ''}`}
           onDragOver={(e) => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
           onDrop={(e) => { e.preventDefault(); setSurvol(false); choisir(e.dataTransfer.files[0]) }}>
      <input ref={entree} type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
             onChange={(e) => choisir(e.target.files[0])} />
      <span className="apercu-depot">{apercu || actuelle ? <img src={apercu || actuelle} alt="" /> : <Icone nom="appareil" taille={26} strokeWidth={1.5} />}</span>
      <span><b>{valeur ? valeur.name : texte}</b><br /><span className="lieu">JPEG, PNG ou WebP, 5 Mo au plus. Glissez-la ici ou touchez pour prendre une photo.</span></span>
    </label>
  )
}
