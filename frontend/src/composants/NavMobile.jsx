import { NavLink } from 'react-router-dom'

export default function NavMobile() {
  const l = [['/', '🏠', 'Accueil'], ['/recherche', '🔍', 'Chercher'], ['/panier', '🛒', 'Panier'], ['/alertes', '🔔', 'Alertes']]
  return (
    <nav className="nav-mobile">
      {l.map(([to, ico, t]) => <NavLink key={to} to={to} end><span>{ico}</span>{t}</NavLink>)}
    </nav>
  )
}
