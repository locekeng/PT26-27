import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, fcfa } from '../api'
import CarteProduit, { SqueletteProduits } from '../composants/CarteProduit'
import TitreSection from '../composants/TitreSection'
import { useApp } from '../contexte'
import Icone from '../composants/Icones'
import Vide from '../composants/Vide'
import Visuel from '../composants/Visuel'

export default function Recherche() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const categorie = params.get('categorie')
  const { quartierId, categories, ajouterAuPanier } = useApp()
  const [res, setRes] = useState(null)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    setRes(null); setErreur('')
    const req = q
      ? api('/recherche/', { params: { q, quartier_id: quartierId, k: 3 } }).then((d) => ({ mode: 'q', d: d.resultats }))
      : api('/bonnes-affaires/', { params: { categorie, limite: 50 } }).then((d) => ({ mode: 'liste', d }))
    req.then(setRes).catch((e) => { setErreur(e.message); setRes({ mode: 'q', d: [] }) })
  }, [q, categorie, quartierId])

  const nomCat = categories.find((c) => String(c.id) === categorie)?.nom
  if (!q) {
    return (
      <div className="section">
        <TitreSection avant={nomCat ? 'Catégorie' : 'Tous les'} accent={nomCat || 'produits'} />
        {!res ? <SqueletteProduits n={10} /> : (
          <div className="grille-produits cascade">{res.d.map((a) => <CarteProduit key={a.produit_id} a={a} />)}</div>
        )}
      </div>
    )
  }
  return (
    <div className="section">
      <TitreSection avant="Résultats pour" accent={`« ${q} »`} />
      {!quartierId && <p className="info">Astuce : choisissez votre quartier en haut de la page pour tenir compte du trajet.</p>}
      {erreur && <div className="erreur">{erreur}</div>}
      {!res ? <SqueletteProduits n={3} /> : res.d.length === 0 ? (
        <Vide icone="loupe" titre="Aucun produit ne correspond">Essayez un autre mot, par exemple « riz », « huile » ou « bobolo ».</Vide>
      ) : (
        <div className="liste-offres cascade" style={{ gap: 18 }}>
          {res.d.map((r) => (
            <div key={r.produit_id} className="panneau resultat-produit">
              <div className="ico-resultat"><Visuel nom={r.produit} image={r.image} /></div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <Link to={`/produits/${r.produit_id}`}><h3 style={{ margin: 0 }}>{r.produit}</h3></Link>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="bouton secondaire" onClick={() => ajouterAuPanier(r.produit_id, r.produit)}><Icone nom="plus" taille={15} />Panier</button>
                    <Link className="bouton" to={`/produits/${r.produit_id}`}>Voir les {r.offres.length >= 3 ? 'offres' : 'détails'}</Link>
                  </div>
                </div>
                {r.offres.length === 0 ? <p className="lieu">Aucune offre disponible pour le moment.</p> : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginTop: 12 }}>
                    {r.offres.map((o, k) => (
                      <div key={o.releve_id} className="offre" style={{ gridTemplateColumns: '30px 1fr' }}>
                        <div className="rang">{k + 1}</div>
                        <div>
                          <b>{fcfa(o.prix_unitaire)}</b>
                          <div className="meta">{o.point_vente} · {o.quartier}</div>
                          {o.distance_km !== null && <div className="meta"><Icone nom="repere" taille={13} /> {o.distance_km} km · coût rendu {fcfa(o.cout_rendu)}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
