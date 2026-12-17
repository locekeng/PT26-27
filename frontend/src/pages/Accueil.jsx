import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fcfa } from '../api'
import Carrousel from '../composants/Carrousel'
import CarteProduit, { SqueletteProduits } from '../composants/CarteProduit'
import Revele from '../composants/Revele'
import Visuel from '../composants/Visuel'
import Vide from '../composants/Vide'
import Icone from '../composants/Icones'
import TitreSection from '../composants/TitreSection'
import { useApp } from '../contexte'
import { iconeCategorie, ICONES_PV } from '../icones'

const TYPES_PV = [
  ['marche', 'Marchés', 'Étals et vendeuses : souvent les prix les plus bas sur le frais', 'v1'],
  ['boutique', 'Boutiques de quartier', 'Tout près de chez vous, ouvertes tard', 'v2'],
  ['supermarche', 'Supermarchés', 'Large choix, prix affichés', 'v3'],
  ['grossiste', 'Grossistes et dépôts', 'Pour les achats en gros : sacs, cartons', 'v4'],
]

export default function Accueil() {
  const { categories } = useApp()
  const [affaires, setAffaires] = useState(null)
  const [pvs, setPvs] = useState([])

  useEffect(() => {
    api('/bonnes-affaires/', { params: { limite: 22 } }).then(setAffaires).catch(() => setAffaires([]))
    api('/points-vente/').then(setPvs).catch(() => {})
  }, [])
  const essentiels = affaires ? affaires.slice(10) : null

  return (
    <>
      <Carrousel />

      <Revele className="section">
        <TitreSection avant="Les meilleures affaires" accent="du moment" lien="/recherche" />
        {affaires === null ? <SqueletteProduits /> : affaires.length === 0 ? (
          <Vide icone="etiquette" titre="Aucun prix pour l'instant">Les relevés des enquêteurs apparaîtront ici dès leur import.</Vide>
        ) : (
          <div className="grille-produits cascade">{affaires.slice(0, 10).map((a) => <CarteProduit key={a.produit_id} a={a} />)}</div>
        )}
      </Revele>

      <Revele className="section">
        <TitreSection avant="Acheter par" accent="catégorie" lien="/recherche" />
        <div className="rangee-cercles">
          {categories.map((c) => (
            <Link key={c.id} to={`/recherche?categorie=${c.id}`} className="cercle">
              <div className="disque"><Icone nom={iconeCategorie(c.nom)} taille={40} strokeWidth={1.4} /></div><span>{c.nom}</span>
            </Link>
          ))}
        </div>
      </Revele>

      <Revele className="section">
        <TitreSection avant="Où acheter" accent="à Bertoua" lien="/recherche" />
        <div className="grille-vendeurs">
          {TYPES_PV.map(([type, titre, texte, v]) => {
            const n = pvs.filter((p) => p.type === type).length
            return (
              <Link key={type} to="/recherche" className={`carte-vendeur ${v}`}>
                <div className="disque-deco" />
                <div>
                  <span className="etiquette">{titre}</span>
                  <div className="logo-carre"><Icone nom={ICONES_PV[type]} taille={26} strokeWidth={1.5} /></div>
                  <strong>{n} POINT{n > 1 ? 'S' : ''} DE VENTE</strong>
                  <p>{texte}</p>
                </div>
                <div className="grand-icone"><Icone nom={ICONES_PV[type]} taille={110} strokeWidth={1} /></div>
              </Link>
            )
          })}
        </div>
      </Revele>

      <Revele className="section">
        <TitreSection avant="Au-delà" accent="des courses" />
        <div className="passerelles">
          <Link to="/locations" className="passerelle locations">
            <div>
              <span className="sur-titre-passerelle">Locations</span>
              <h3>Trouver où habiter</h3>
              <p>Maisons, studios, chambres, mais aussi véhicules et matériel, avec le loyer habituel du quartier pour comparer.</p>
            </div>
            <span className="lien">Voir les annonces <Icone nom="fleche" taille={16} /></span>
            <Icone nom="maison" taille={84} strokeWidth={1.1} className="grande-icone" />
          </Link>
          <Link to="/coins-sympas" className="passerelle lieux">
            <div>
              <span className="sur-titre-passerelle">Coins sympas</span>
              <h3>Sortir à Bertoua</h3>
              <p>Restaurants, maquis, parcs et salles de sport, notés par les habitants.</p>
            </div>
            <span className="lien">Découvrir les lieux <Icone nom="fleche" taille={16} /></span>
            <Icone nom="parc" taille={84} strokeWidth={1.1} className="grande-icone" />
          </Link>
        </div>
      </Revele>

      {essentiels?.length > 0 && (
        <Revele className="section">
          <TitreSection avant="Essentiels" accent="du quotidien" lien="/recherche" />
          <div className="grille-mini cascade">
            {essentiels.map((a) => (
              <Link key={a.produit_id} to={`/produits/${a.produit_id}`} className="carte-mini">
                <div className="visuel-mini"><Visuel nom={a.produit} image={a.image} /></div>
                <span>{a.produit}</span>
                <b>{a.remise_pct > 0 ? `JUSQU'À -${a.remise_pct} %` : `DÈS ${fcfa(a.meilleur_prix)}`}</b>
              </Link>
            ))}
          </div>
        </Revele>
      )}
    </>
  )
}
