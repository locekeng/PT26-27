import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fcfa } from '../api'
import { useApp } from '../contexte'
import { iconeProduit } from '../icones'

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
    <div className="vide"><span className="grand">🔔</span>Connectez-vous pour suivre les prix qui vous intéressent.<br /><br />
      <Link className="bouton" to="/connexion">Se connecter</Link></div>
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
          {notifs === null ? <div className="squelette" style={{ height: 70 }} /> : notifs.length === 0 ? <div className="vide">Rien de nouveau pour le moment.</div> :
           notifs.map((n) => (
             <div key={n.id} className="offre" style={{ gridTemplateColumns: '34px 1fr', opacity: n.lue ? .65 : 1 }}>
               <div className="rang">{n.lue ? '✓' : '•'}</div>
               <div>{n.message}<div className="meta">{new Date(n.cree_le).toLocaleString('fr-FR')}</div></div>
             </div>
           ))}
        </div>
      </div>
      <div>
        <h1 className="page-titre">Mes alertes</h1>
        <p className="sous-titre">Créez une alerte depuis la page d'un produit.</p>
        <div className="liste-offres cascade">
          {alertes === null ? <div className="squelette" style={{ height: 70 }} /> : alertes.length === 0 ? <div className="vide">Aucune alerte.</div> :
           alertes.map((a) => (
             <div key={a.id} className="offre" style={{ gridTemplateColumns: '34px 1fr auto' }}>
               <div style={{ fontSize: 24 }}>{iconeProduit(a.produit_nom)}</div>
               <div><Link to={`/produits/${a.produit}`}><b>{a.produit_nom}</b></Link><div className="meta">sous {fcfa(a.prix_cible)}</div></div>
               <div style={{ display: 'flex', gap: 6 }}>
                 <button className="bouton secondaire" onClick={() => basculer(a)}>{a.active ? 'Pause' : 'Activer'}</button>
                 <button className="bouton secondaire" onClick={() => supprimer(a)} aria-label="Supprimer">✕</button>
               </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  )
}
