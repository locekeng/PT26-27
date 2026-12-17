import { Link } from 'react-router-dom'
import { fcfa } from '../api'

import Icone from './Icones'
import Visuel from './Visuel'

const PAR = { kg: '/ kg', L: '/ L', piece: '', sac25kg: '/ sac' }

export default function CarteProduit({ a }) {
  return (
    <Link to={`/produits/${a.produit_id}`} className="carte-produit">
      {a.remise_pct > 0 && <div className="badge-remise">{a.remise_pct}%<small>MOINS</small></div>}
      <div className="visuel"><Visuel nom={a.produit} image={a.image} /></div>
      <div className="corps">
        <div className="nom">{a.produit}</div>
        <div className="prix-ligne">
          <span className="prix">{fcfa(a.meilleur_prix)} <small>{PAR[a.unite]}</small></span>
          {a.economie > 0 && <span className="prix-barre">{fcfa(a.prix_repere)}</span>}
        </div>
        <div className="lieu"><Icone nom="repere" taille={13} /> {a.point_vente} · {a.quartier}</div>
        <div className="economie">
          {a.economie > 0 ? `Économie - ${fcfa(a.economie)}` : `${a.nb_offres} offre${a.nb_offres > 1 ? 's' : ''} comparée${a.nb_offres > 1 ? 's' : ''}`}
        </div>
      </div>
    </Link>
  )
}

export function SqueletteProduits({ n = 5 }) {
  return <div className="grille-produits">{Array.from({ length: n }, (_, i) => <div key={i} className="squelette" style={{ height: 270 }} />)}</div>
}
