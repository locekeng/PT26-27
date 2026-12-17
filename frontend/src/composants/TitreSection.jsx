import { Link } from 'react-router-dom'
import { FlecheDroite } from './Icones'

export default function TitreSection({ avant, accent, lien, texteLien = 'Tout voir' }) {
  return (
    <div className="titre-section">
      <h3>{avant} <em>{accent}</em></h3>
      {lien && <Link to={lien}>{texteLien} <FlecheDroite width={14} height={14} /></Link>}
    </div>
  )
}
