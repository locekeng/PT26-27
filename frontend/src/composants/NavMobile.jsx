import { NavLink } from 'react-router-dom'
import { useApp } from '../contexte'
import Icone from './Icones'

// Barre du bas sur téléphone : un onglet par univers, plus le panier.
export default function NavMobile() {
  const { panier } = useApp()
  const l = [['/', 'chariot', 'Courses', true], ['/locations', 'cle', 'Locations'], ['/coins-sympas', 'parc', 'Sorties'],
             ['/panier', 'etiquette', 'Panier', true]]
  return (
    <nav className="nav-mobile">
      {l.map(([to, ico, t, exact]) => (
        <NavLink key={to} to={to} end={exact}>
          <span className="ico-nav"><Icone nom={ico} taille={21} />{to === '/panier' && panier.length > 0 && <i>{panier.length}</i>}</span>{t}
        </NavLink>
      ))}
    </nav>
  )
}
