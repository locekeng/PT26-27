import { Link } from 'react-router-dom'
import { useApp } from '../contexte'
import { Bulle, Telephone } from './Icones'

export default function PiedDePage() {
  const { categories } = useApp()
  return (
    <footer className="pied">
      <div className="conteneur">
        <div>
          <div className="logo-pied">BertouaPrix</div>
          <h4>Nous contacter</h4>
          <div className="contact"><Bulle /><div><small>WhatsApp</small><br />à compléter</div></div>
          <div className="contact"><Telephone /><div><small>Appel</small><br />à compléter</div></div>
          <h4 style={{ marginTop: 18 }}>L'application</h4>
          <p className="petit-texte">Installez BertouaPrix sur votre téléphone depuis le navigateur : « Ajouter à l'écran d'accueil ».
            Elle fonctionne même hors connexion.</p>
        </div>
        <div>
          <h4 className="souligne">Explorer</h4>
          <ul>
            <li><Link to="/">Alimentation</Link></li>
            {categories.slice(0, 4).map((c) => <li key={c.id} className="retrait"><Link to={`/recherche?categorie=${c.id}`}>{c.nom}</Link></li>)}
            <li><Link to="/locations">Locations : maisons, studios, véhicules</Link></li>
            <li><Link to="/coins-sympas">Coins sympas : restaurants, parcs, sport</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="souligne">Services</h4>
          <ul>
            <li><Link to="/panier">Panier optimal</Link></li>
            <li><Link to="/alertes">Alertes de prix</Link></li>
            <li><Link to="/commercant">Espace commerçant</Link></li>
            <li><Link to="/locations/publier">Publier une annonce</Link></li>
            <li><Link to="/inscription">Créer un compte</Link></li>
            <li><a href="/api/docs/">Documentation de l'API</a></li>
          </ul>
        </div>
      </div>
      <div className="bas">© 2027 BertouaPrix · Projet tutoré · Bertoua, Cameroun. Prix indicatifs : vérifiez sur place.</div>
    </footer>
  )
}
