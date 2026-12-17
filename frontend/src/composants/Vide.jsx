import Icone from './Icones'

// État vide : une icône dans un halo, un titre court, une phrase d'aide et éventuellement une action.
export default function Vide({ icone = 'boussole', titre, children }) {
  return (
    <div className="vide">
      <span className="halo"><Icone nom={icone} taille={30} strokeWidth={1.5} /></span>
      {titre && <strong>{titre}</strong>}
      {children && <div className="vide-texte">{children}</div>}
    </div>
  )
}
