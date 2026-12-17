import Visuel from './Visuel'

// Galerie de fiche : une grande photo et deux petites ; les photos s'animent lentement (effet Ken Burns).
export default function Galerie({ photos = [], titre, icone }) {
  if (photos.length === 0) {
    return <div className="galerie une-seule"><div><Visuel nom={titre} icone={icone} taille={96} /></div></div>
  }
  const vues = photos.slice(0, 3)
  return (
    <div className={`galerie ${vues.length === 1 ? 'une-seule' : ''}`}>
      {vues.map((p, k) => <div key={p.id} style={{ '--k': k }}><img src={p.image} alt={k === 0 ? titre : ''} /></div>)}
      {vues.length === 2 && <div><Visuel nom={titre} icone={icone} taille={56} /></div>}
    </div>
  )
}
