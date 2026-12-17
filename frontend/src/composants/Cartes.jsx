import { Link } from 'react-router-dom'
import { fcfa } from '../api'
import { EQUIPEMENTS, PERIODE_COURTE } from '../univers'
import { Etoiles } from './Controles'
import Icone from './Icones'
import Visuel from './Visuel'

const EQUIP_ICONE = Object.fromEntries(Object.entries(EQUIPEMENTS).map(([k, [, i]]) => [k, i]))
const delai = (k) => ({ animationDelay: `${Math.min(k, 12) * 45}ms` })
export const dateCourte = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

/** Écart au loyer médian du quartier, affiché seulement quand il est parlant (5 % ou plus). */
export function EcartMedian({ pct }) {
  if (pct == null || Math.abs(pct) < 5) return null
  return <span className={`ecart-median ${pct < 0 ? 'bas' : 'haut'}`}>{pct > 0 ? '+' : ''}{pct} % / quartier</span>
}

export function CarteAnnonce({ a, k = 0 }) {
  return (
    <Link to={`/locations/${a.id}`} className="carte-annonce" style={delai(k)}>
      <div className="media">
        <Visuel nom={a.titre} image={a.photos[0]?.image} icone={a.type_bien} taille={54} />
        <span className="pastille-media"><Icone nom={a.type_bien} taille={14} />{a.type_bien_libelle}</span>
        <EcartMedian pct={a.ecart_median_pct} />
        <span className="prix-flottant">{fcfa(a.loyer)} <small>{PERIODE_COURTE[a.periode]}</small></span>
      </div>
      <div className="corps">
        <h3>{a.titre}</h3>
        <div className="lieu-ligne"><Icone nom="repere" taille={14} />{a.quartier_nom}{a.distance_km != null && ` · ${a.distance_km} km`}</div>
        <div className="caracteristiques">
          {a.chambres > 0 && <span><Icone nom="lit" taille={14} />{a.chambres} ch.</span>}
          {a.surface_m2 && <span><Icone nom="surface" taille={14} />{a.surface_m2} m²</span>}
          {a.meuble && <span><Icone nom="canape" taille={14} />Meublé</span>}
          {a.parking && <span><Icone nom="voiture" taille={14} />Parking</span>}
        </div>
        <div className="pied-carte">
          <span>{a.disponible_le && new Date(a.disponible_le) > new Date() ? `Libre le ${dateCourte(a.disponible_le)}` : 'Disponible'}</span>
          <span>{a.caution_mois ? `Caution ${a.caution_mois} mois` : 'Sans caution'}</span>
        </div>
      </div>
    </Link>
  )
}

export const fourchette = (min, max) =>
  min && max ? `${Math.round(min).toLocaleString('fr-FR')} – ${fcfa(max)}` : min ? `dès ${fcfa(min)}` : max ? `jusqu'à ${fcfa(max)}` : 'Accès libre'

export function CarteLieu({ l, k = 0 }) {
  return (
    <Link to={`/coins-sympas/${l.id}`} className="carte-lieu" style={delai(k)}>
      <div className="media">
        <Visuel nom={l.nom} image={l.photos[0]?.image} icone={l.type} taille={54} />
        <span className="pastille-media"><Icone nom={l.type} taille={14} />{l.type_libelle}</span>
      </div>
      <div className="corps">
        <h3>{l.nom}</h3>
        <div className="lieu-ligne">
          {l.nb_avis > 0 ? <><Etoiles note={l.note_moyenne} taille={14} /><span className="note-chiffre">{l.note_moyenne.toFixed(1)}</span>
            <span>({l.nb_avis} avis)</span></> : <span>Pas encore d'avis</span>}
        </div>
        <div className="lieu-ligne"><Icone nom="repere" taille={14} />{l.quartier_nom}{l.distance_km != null && ` · ${l.distance_km} km`}</div>
        {l.horaires && <div className="lieu-ligne"><Icone nom="horloge" taille={14} />{l.horaires}</div>}
        <div className="pied-carte">
          <span>{fourchette(l.prix_min, l.prix_max)}</span>
          <span className="mini-equipements">{(l.equipements || []).slice(0, 3).map((e) => <Icone key={e} nom={EQUIP_ICONE[e] || 'coche'} taille={15} />)}</span>
        </div>
      </div>
    </Link>
  )
}
