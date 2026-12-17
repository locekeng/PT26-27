import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fcfa } from '../api'
import { useApp } from '../contexte'
import { iconeProduit } from '../icones'

function Scenario({ titre, s, meilleur, explication }) {
  if (!s) return (
    <div className="scenario"><h3 style={{ margin: 0 }}>{titre}</h3>
      <p className="lieu">Aucune boutique ne propose tous ces produits à la fois.</p></div>
  )
  return (
    <div className={`scenario ${meilleur ? 'meilleur' : ''}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>{titre}</h3>{meilleur && <span className="etiquette-tag">le moins cher</span>}
      </div>
      <div className="lieu">{explication}</div>
      <div className="total">{fcfa(s.cout_total)}</div>
      <div className="lieu">{fcfa(s.cout_produits)} de produits + {fcfa(s.cout_deplacement)} de trajets</div>
      <ul>
        {s.points_visites.map((p) => (
          <li key={p.id}><b>{p.nom}</b> ({p.quartier}) :{' '}
            {s.lignes.filter((l) => l.point_vente_id === p.id).map((l) => `${l.produit} × ${l.quantite}`).join(', ')}</li>
        ))}
      </ul>
    </div>
  )
}

export default function Panier() {
  const { panier, setPanier, quartierId } = useApp()
  const [res, setRes] = useState(null)
  const [erreur, setErreur] = useState('')
  const [calcul, setCalcul] = useState(false)

  const changer = (id, q) => { setRes(null); setPanier((p) => p.map((l) => (l.produit_id === id ? { ...l, quantite: Math.max(1, q) } : l))) }
  const retirer = (id) => { setRes(null); setPanier((p) => p.filter((l) => l.produit_id !== id)) }
  const calculer = async () => {
    setCalcul(true); setErreur('')
    try {
      setRes(await api('/panier/', { methode: 'POST', corps: {
        lignes: panier.map(({ produit_id, quantite }) => ({ produit_id, quantite })),
        ...(quartierId ? { quartier_id: quartierId } : {}) } }))
    } catch (e) { setErreur(e.message) } finally { setCalcul(false) }
  }

  return (
    <div className="section">
      <h1 className="page-titre">Mon panier</h1>
      <p className="sous-titre">Ajoutez vos produits : BertouaPrix calcule où les acheter pour payer le moins, trajets en moto-taxi compris.</p>
      {panier.length === 0 ? (
        <div className="vide"><span className="grand">🛒</span>Votre panier est vide.<br /><br /><Link className="bouton" to="/">Parcourir les produits</Link></div>
      ) : (
        <div className="deux-colonnes" style={{ alignItems: 'start' }}>
          <div className="panneau">
            {panier.map((l) => (
              <div key={l.produit_id} className="ligne-panier">
                <span className="ico">{iconeProduit(l.produit)}</span>
                <Link to={`/produits/${l.produit_id}`}>{l.produit}</Link>
                <div className="quantite">
                  <button onClick={() => changer(l.produit_id, l.quantite - 1)}>−</button>
                  <input value={l.quantite} onChange={(e) => changer(l.produit_id, Number(e.target.value) || 1)} aria-label="Quantité" />
                  <button onClick={() => changer(l.produit_id, l.quantite + 1)}>+</button>
                </div>
                <button className="bouton-icone" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={() => retirer(l.produit_id)} aria-label="Retirer">✕</button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
              <button className="bouton" onClick={calculer} disabled={calcul}>{calcul ? 'Calcul…' : '⚡ Calculer le meilleur panier'}</button>
              <button className="bouton secondaire" onClick={() => { setPanier([]); setRes(null) }}>Vider</button>
            </div>
            {!quartierId && <p className="info" style={{ marginTop: 14 }}>Sans quartier choisi, chaque point de vente visité compte pour un trajet forfaitaire.</p>}
          </div>
          <div>
            {erreur && <div className="erreur">{erreur}</div>}
            {res ? (
              <>
                {res.economie_vs_une_boutique > 0 && (
                  <div className="info" style={{ animation: 'entrer .4s ease both' }}>
                    💡 En combinant plusieurs points de vente, vous économisez <b>{fcfa(res.economie_vs_une_boutique)}</b>.
                  </div>
                )}
                <div className="scenarios" style={{ gridTemplateColumns: '1fr' }}>
                  <Scenario titre="Coût minimal" s={res.cout_minimal} meilleur explication="Le moins cher au total, quitte à visiter plusieurs points de vente." />
                  <Scenario titre="Une seule boutique" s={res.une_boutique} meilleur={res.economie_vs_une_boutique === 0}
                            explication="Tout acheter au même endroit, en un seul trajet." />
                </div>
              </>
            ) : <div className="vide"><span className="grand">🧮</span>Lancez le calcul pour comparer les deux scénarios.</div>}
          </div>
        </div>
      )}
    </div>
  )
}
