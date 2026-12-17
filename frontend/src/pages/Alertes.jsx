import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fcfa } from '../api'
import { useApp } from '../contexte'
import { iconeProduit } from '../icones'
import Icone from '../composants/Icones'
import Vide from '../composants/Vide'
import { Interrupteur } from '../composants/Controles'

export default function Alertes() {
  const { utilisateur, notifier } = useApp()
  const [alertes, setAlertes] = useState(null)
  const [notifs, setNotifs] = useState(null)
  const charger = () => {
    api('/alertes/').then(setAlertes).catch(() => setAlertes([]))
    api('/notifications/').then(setNotifs).catch(() => setNotifs([]))
  }
  useEffect(() => { if (utilisateur) charger() }, [utilisateur])

  if (!utilisateur) return (
    <Vide icone="cloche" titre="Suivez les prix qui comptent pour vous">Connectez-vous pour être prévenu quand un prix baisse.<br /><br />
      <Link className="bouton" to="/connexion">Se connecter</Link></Vide>
  )
  const basculer = async (a) => { await api(`/alertes/${a.id}/`, { methode: 'PATCH', corps: { active: !a.active } }); charger() }
  const supprimer = async (a) => { await api(`/alertes/${a.id}/`, { methode: 'DELETE' }); notifier('Alerte supprimée'); charger() }
  const toutLire = async () => { await api('/notifications/tout_lire/', { methode: 'POST' }); charger() }

  return (
    <div className="section deux-colonnes" style={{ alignItems: 'start' }}>
      <div>
        <h1 className="page-titre">Notifications</h1>
        <p className="sous-titre">Les baisses de prix qui correspondent à vos alertes.</p>
        {notifs?.some((n) => !n.lue) && <button className="bouton secondaire" onClick={toutLire} style={{ marginBottom: 12 }}>Tout marquer comme lu</button>}
        <div className="liste-offres cascade">
          {notifs === null ? <div className="squelette" style={{ height: 70 }} /> : notifs.length === 0 ? <Vide icone="cloche" titre="Rien de nouveau">Les baisses de prix apparaîtront ici.</Vide> :
           notifs.map((n) => (
             <div key={n.id} className="offre" style={{ gridTemplateColumns: '34px 1fr', opacity: n.lue ? .65 : 1 }}>
               <div className={`rang ${n.lue ? 'lue' : 'non-lue'}`}>{n.lue ? <Icone nom="coche" taille={15} /> : <i className="point-non-lu" />}</div>
               <div>{n.message}<div className="meta">{new Date(n.cree_le).toLocaleString('fr-FR')}</div></div>
             </div>
           ))}
        </div>
      </div>
      <div>
        <h1 className="page-titre">Mes alertes</h1>
        <p className="sous-titre">Créez une alerte depuis la page d'un produit.</p>
        <div className="liste-offres cascade">
          {alertes === null ? <div className="squelette" style={{ height: 70 }} /> : alertes.length === 0 ? <Vide icone="courbe" titre="Aucune alerte">Ouvrez un produit et fixez votre prix maximum.</Vide> :
           alertes.map((a) => (
             <div key={a.id} className="offre" style={{ gridTemplateColumns: '34px 1fr auto' }}>
               <div className="vignette-pv"><Icone nom={iconeProduit(a.produit_nom)} taille={22} /></div>
               <div><Link to={`/produits/${a.produit}`}><b>{a.produit_nom}</b></Link><div className="meta">sous {fcfa(a.prix_cible)}</div></div>
               <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                 <Interrupteur coche={a.active} onChange={() => basculer(a)}><span className="sr">{a.active ? 'Active' : 'En pause'}</span></Interrupteur>
                 <button className="bouton-rond" onClick={() => supprimer(a)} aria-label="Supprimer" title="Supprimer"><Icone nom="croix" taille={16} /></button>
               </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  )
}
