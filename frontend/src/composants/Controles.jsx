import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Icone from './Icones'

const sansAccents = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * Liste déroulante au style de l'application (remplace <select>).
 * options : [{ valeur, libelle, icone?, aide? }] ; recherche automatique au-delà de 7 options.
 * Clavier : flèches, Entrée, Échap, saisie des premières lettres.
 */
export function ListeDeroulante({ valeur, onChange, options, placeholder = 'Choisir…', icone, libelle,
                                  compacte = false, requis = false, nom }) {
  const [ouverte, setOuverte] = useState(false)
  const [filtre, setFiltre] = useState('')
  const [actif, setActif] = useState(0)
  const racine = useRef(null)
  const id = useId()
  const avecRecherche = options.length > 7
  const visibles = useMemo(() => options.filter((o) => sansAccents(o.libelle).includes(sansAccents(filtre))), [options, filtre])
  const choisie = options.find((o) => String(o.valeur) === String(valeur))

  useEffect(() => {
    if (!ouverte) return
    const fermer = (e) => { if (!racine.current?.contains(e.target)) setOuverte(false) }
    document.addEventListener('pointerdown', fermer)
    return () => document.removeEventListener('pointerdown', fermer)
  }, [ouverte])
  useEffect(() => {
    if (ouverte) { setFiltre(''); setActif(Math.max(0, options.findIndex((o) => String(o.valeur) === String(valeur)))) }
  }, [ouverte]) // eslint-disable-line

  const choisir = (o) => { onChange(o.valeur); setOuverte(false) }
  const clavier = (e) => {
    if (!ouverte && ['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); setOuverte(true); return }
    if (!ouverte) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActif((a) => Math.min(a + 1, visibles.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActif((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (visibles[actif]) choisir(visibles[actif]) }
    else if (e.key === 'Escape') setOuverte(false)
    else if (!avecRecherche && e.key.length === 1) {
      const k = visibles.findIndex((o) => sansAccents(o.libelle).startsWith(sansAccents(e.key)))
      if (k >= 0) setActif(k)
    }
  }

  return (
    <div className={`liste ${compacte ? 'compacte' : ''} ${ouverte ? 'ouverte' : ''}`} ref={racine} onKeyDown={clavier}>
      {libelle && <span className="liste-libelle" id={`${id}-l`}>{libelle}</span>}
      <button type="button" className="liste-bouton" aria-haspopup="listbox" aria-expanded={ouverte}
              aria-labelledby={libelle ? `${id}-l` : undefined} onClick={() => setOuverte((o) => !o)}>
        {icone && <Icone nom={icone} taille={16} className="liste-icone" />}
        <span className={choisie ? '' : 'liste-vide'}>{choisie ? choisie.libelle : placeholder}</span>
        <Icone nom="chevron" taille={16} className="liste-chevron" />
      </button>
      {requis && <input tabIndex={-1} className="liste-requis" required value={valeur ?? ''} onChange={() => {}} name={nom} aria-hidden />}
      {ouverte && (
        <div className="liste-panneau" role="listbox">
          {avecRecherche && (
            <div className="liste-recherche"><Icone nom="loupe" taille={15} />
              <input autoFocus value={filtre} placeholder="Rechercher…" onChange={(e) => { setFiltre(e.target.value); setActif(0) }} />
            </div>
          )}
          <div className="liste-options">
            {visibles.length === 0 && <div className="liste-aucune">Aucun résultat</div>}
            {visibles.map((o, k) => {
              const sel = String(o.valeur) === String(valeur)
              return (
                <div key={String(o.valeur)} role="option" aria-selected={sel}
                     className={`liste-option ${k === actif ? 'active' : ''} ${sel ? 'choisie' : ''}`}
                     onMouseEnter={() => setActif(k)} onClick={() => choisir(o)}>
                  {o.icone && <Icone nom={o.icone} taille={16} />}
                  <span>{o.libelle}{o.aide && <small>{o.aide}</small>}</span>
                  {sel && <Icone nom="coche" taille={16} className="liste-coche" />}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/** Contrôle segmenté : quelques choix exclusifs côte à côte, avec un indicateur qui glisse. */
export function Segment({ valeur, onChange, options, libelle }) {
  const i = Math.max(0, options.findIndex((o) => String(o.valeur) === String(valeur)))
  return (
    <div className="segment-bloc">
      {libelle && <span className="liste-libelle">{libelle}</span>}
      <div className="segment" role="radiogroup" style={{ '--n': options.length, '--i': i }}>
        <span className="segment-curseur" aria-hidden />
        {options.map((o) => (
          <button type="button" role="radio" aria-checked={String(o.valeur) === String(valeur)} key={String(o.valeur)}
                  className={String(o.valeur) === String(valeur) ? 'actif' : ''} onClick={() => onChange(o.valeur)}>
            {o.icone && <Icone nom={o.icone} taille={15} />}{o.libelle}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Interrupteur (case à cocher stylée). */
export function Interrupteur({ coche, onChange, children }) {
  return (
    <label className="interrupteur">
      <input type="checkbox" checked={coche} onChange={(e) => onChange(e.target.checked)} />
      <span className="interrupteur-piste" aria-hidden><span /></span>
      <span>{children}</span>
    </label>
  )
}

/** Note en étoiles ; interactive si onChange est fourni. Les étoiles se remplissent à l'affichage. */
export function Etoiles({ note = 0, onChange, taille = 16 }) {
  const [survol, setSurvol] = useState(0)
  const affichee = survol || note
  return (
    <span className={`etoiles ${onChange ? 'interactives' : ''}`} onMouseLeave={() => setSurvol(0)}
          role={onChange ? 'radiogroup' : 'img'} aria-label={onChange ? 'Votre note' : `${(note || 0).toFixed(1)} sur 5`}>
      {[1, 2, 3, 4, 5].map((k) => {
        const remplissage = Math.max(0, Math.min(1, affichee - (k - 1)))
        const contenu = (
          <span className="etoile" style={{ '--r': remplissage, '--d': `${k * 70}ms`, width: taille, height: taille }}>
            <Icone nom="etoile" taille={taille} className="etoile-fond" />
            <span className="etoile-plein"><Icone nom="etoile" taille={taille} /></span>
          </span>
        )
        return onChange
          ? <button type="button" key={k} role="radio" aria-checked={note === k} aria-label={`${k} étoile${k > 1 ? 's' : ''}`}
                    onMouseEnter={() => setSurvol(k)} onClick={() => onChange(k)}>{contenu}</button>
          : <span key={k}>{contenu}</span>
      })}
    </span>
  )
}
