import { useEffect, useMemo, useRef, useState } from 'react'
import Icone from './Icones'

/**
 * Choix de plusieurs photos avec aperçus. `fichiers` : nouvelles photos (File) ;
 * `existantes` : photos déjà enregistrées [{id, image}], retirables via onRetirerExistante.
 */
export default function SelecteurPhotos({ fichiers, onChange, existantes = [], onRetirerExistante, max = 8 }) {
  const entree = useRef(null)
  const [survol, setSurvol] = useState(false)
  const apercus = useMemo(() => fichiers.map((f) => URL.createObjectURL(f)), [fichiers])
  useEffect(() => () => apercus.forEach((u) => URL.revokeObjectURL(u)), [apercus])
  const place = max - existantes.length - fichiers.length
  const ajouter = (liste) => {
    const images = [...liste].filter((f) => f.type.startsWith('image/')).slice(0, Math.max(0, place))
    if (images.length) onChange([...fichiers, ...images])
  }
  return (
    <div>
      {place > 0 && (
        <label className={`zone-depot ${survol ? 'survol' : ''}`}
               onDragOver={(e) => { e.preventDefault(); setSurvol(true) }} onDragLeave={() => setSurvol(false)}
               onDrop={(e) => { e.preventDefault(); setSurvol(false); ajouter(e.dataTransfer.files) }}>
          <input ref={entree} type="file" multiple accept="image/jpeg,image/png,image/webp"
                 onChange={(e) => { ajouter(e.target.files); e.target.value = '' }} />
          <span className="apercu-depot"><Icone nom="image" taille={26} strokeWidth={1.5} /></span>
          <span><b>Ajouter des photos</b><br />
            <span className="lieu">Jusqu'à {max} photos (JPEG, PNG ou WebP, 5 Mo chacune). La première sert de couverture.</span></span>
        </label>
      )}
      {(existantes.length > 0 || fichiers.length > 0) && (
        <div className="photos-form">
          {existantes.map((p) => (
            <div key={`e${p.id}`} className="vignette"><img src={p.image} alt="" />
              {onRetirerExistante && <button type="button" aria-label="Retirer" onClick={() => onRetirerExistante(p)}><Icone nom="croix" taille={13} /></button>}
            </div>
          ))}
          {apercus.map((u, k) => (
            <div key={u} className="vignette"><img src={u} alt="" />
              <button type="button" aria-label="Retirer" onClick={() => onChange(fichiers.filter((_, i) => i !== k))}><Icone nom="croix" taille={13} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
