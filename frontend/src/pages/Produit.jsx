import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, fcfa, UNITES } from '../api'
import Courbe from '../composants/Courbe'
import Revele from '../composants/Revele'
import TitreSection from '../composants/TitreSection'
import { useApp } from '../contexte'
import Visuel from '../composants/Visuel'
import Vide from '../composants/Vide'
import Icone from '../composants/Icones'
import { Segment } from '../composants/Controles'

const CarteOffres = lazy(() => import('../composants/CarteOffres'))
const PROFILS = {
  equilibre: { nom: 'Équilibré', poids: {} },
  prix: { nom: 'Le moins cher', poids: { w_prix: 0.8, w_distance: 0.05, w_fiabilite: 0.1, w_fraicheur: 0.05 } },
  proche: { nom: 'Le plus proche', poids: { w_prix: 0.25, w_distance: 0.6, w_fiabilite: 0.1, w_fraicheur: 0.05 } },
}
const SOURCES = { terrain: 'relevé terrain', commercant: 'commerçant', utilisateur: 'utilisateur' }

export default function Produit() {
  const { id } = useParams()
  const { quartierId, quartiers, utilisateur, ajouterAuPanier, notifier } = useApp()
  const [produit, setProduit] = useState(null)
  const [offres, setOffres] = useState(null)
  const [histo, setHisto] = useState(null)
  const [profil, setProfil] = useState('equilibre')
  const [quantite, setQuantite] = useState(1)
  const [choisie, setChoisie] = useState(null)
  const [seuil, setSeuil] = useState('')

  useEffect(() => {
    api(`/produits/${id}/`).then(setProduit).catch(() => setProduit(false))
    api(`/produits/${id}/historique/`).then(setHisto).catch(() => {})
  }, [id])
  useEffect(() => {
    setOffres(null)
    // les poids passent par la recherche ; l'endpoint offres utilise les poids par défaut
    const p = PROFILS[profil].poids
    const req = Object.keys(p).length && produit
      ? api('/recherche/', { params: { q: produit.nom, quartier_id: quartierId, quantite, k: 50, ...p } })
          .then((d) => d.resultats.find((r) => r.produit_id === Number(id))?.offres || [])
      : api(`/produits/${id}/offres/`, { params: { quartier_id: quartierId, quantite } })
    req.then(setOffres).catch(() => setOffres([]))
  }, [id, quartierId, quantite, profil, produit])

  if (produit === false) return <Vide icone="boussole" titre="Produit introuvable">Il a peut-être été retiré du catalogue. <Link to="/recherche" style={{ color: 'var(--p-700)' }}>Voir toutes les offres</Link></Vide>
  if (!produit) return <div className="squelette" style={{ height: 220, marginTop: 26 }} />
  const q = quartiers.find((x) => x.id === Number(quartierId))
  const position = q ? [q.lat, q.lon] : null

  const creerAlerte = async (e) => {
    e.preventDefault()
    try {
      await api('/alertes/', { methode: 'POST', corps: { produit: Number(id), prix_cible: Number(seuil) } })
      notifier('Alerte créée : vous serez prévenu dans l\u2019application.')
      setSeuil('')
    } catch (err) { notifier(err.message, 'erreur') }
  }
  const confirmer = async (o) => {
    try {
      const r = await api(`/releves/${o.releve_id}/confirmer/`, { methode: 'POST' })
      notifier(`Merci ! ${r.confirmations} confirmation(s) pour ce prix.`)
    } catch (err) { notifier(err.message, 'erreur') }
  }

  return (
    <>
      <div className="produit-entete">
        <div className="visuel-xl"><Visuel nom={produit.nom} image={produit.image} /></div>
        <div>
          <Link to={`/recherche?categorie=${produit.categorie}`} className="etiquette-tag">{produit.categorie_nom}</Link>
          <h1 style={{ margin: '8px 0 4px', fontSize: 30 }}>{produit.nom}</h1>
          <div className="lieu">Aussi appelé : {produit.synonymes.slice(0, 6).join(', ') || '—'} · prix comparés {UNITES[produit.unite_ref]}</div>
          <div className="chiffres cascade">
            <div className="chiffre"><b>{fcfa(histo?.meilleur_prix_actuel)}</b><span>meilleur prix actuel</span></div>
            <div className="chiffre"><b>{fcfa(histo?.prix_repere)}</b><span>prix repère (30 jours)</span></div>
            <div className="chiffre"><b>{histo?.ecart_repere_pct == null ? '—' : `${histo.ecart_repere_pct > 0 ? '+' : ''}${histo.ecart_repere_pct} %`}</b><span>écart au repère</span></div>
            <div className="chiffre"><b>{offres ? offres.length : '…'}</b><span>offres disponibles</span></div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="quantite" style={{ width: 130 }}>
              <button onClick={() => setQuantite((x) => Math.max(1, x - 1))} aria-label="Moins"><Icone nom="moins" taille={16} /></button>
              <input value={quantite} onChange={(e) => setQuantite(Math.max(1, Number(e.target.value) || 1))} aria-label="Quantité" />
              <button onClick={() => setQuantite((x) => x + 1)} aria-label="Plus"><Icone nom="plus" taille={16} /></button>
            </div>
            <button className="bouton" onClick={() => ajouterAuPanier(produit.id, produit.nom, quantite)}><Icone nom="chariot" taille={18} />Ajouter au panier</button>
          </div>
        </div>
      </div>

      <Revele className="section">
        <TitreSection avant="Où l'acheter" accent={q ? `depuis ${q.nom}` : 'à Bertoua'} />
        <div className="choix-profil">
          <Segment valeur={profil} onChange={setProfil}
                   options={[{ valeur: 'equilibre', libelle: 'Équilibré', icone: 'calcul' }, { valeur: 'prix', libelle: 'Le moins cher', icone: 'etiquette' },
                             { valeur: 'proche', libelle: 'Le plus proche', icone: 'repere' }]} />
        </div>
        {!q && <p className="info">Choisissez votre quartier en haut de la page : le classement tiendra compte de la distance et du prix du moto-taxi.</p>}
        <div className="deux-colonnes">
          <div className="liste-offres cascade" key={profil + quartierId}>
            {offres === null ? [0, 1, 2].map((k) => <div key={k} className="squelette" style={{ height: 64 }} />) :
             offres.length === 0 ? <Vide icone="etiquette" titre="Aucune offre disponible">Aucun prix relevé récemment pour ce produit.</Vide> :
             offres.map((o, k) => (
               <div key={o.releve_id} className={`offre ${choisie === o.releve_id ? 'choisie' : ''}`} onClick={() => setChoisie(o.releve_id)}>
                 <div className="rang">{k + 1}</div>
                 <div>
                   {o.photo_pv && <img className="photo-pv" src={o.photo_pv} alt="" loading="lazy" />}
                   <b>{o.point_vente}</b> <span className={`etiquette-tag ${o.taille === 'petit' ? 'petit' : ''}`}>{o.taille === 'petit' ? 'petit vendeur' : o.type}</span>
                   <div className="meta"><Icone nom="repere" taille={13} /> {o.quartier}{o.distance_km !== null && ` · ${o.distance_km} km · trajet ${fcfa(o.cout_transport)}`}</div>
                   <div className="meta">
                     {SOURCES[o.source]} du {new Date(o.date_releve).toLocaleDateString('fr-FR')} · {o.confirmations} confirmation{o.confirmations > 1 ? 's' : ''}
                     {utilisateur && <> · <a style={{ color: 'var(--p-700)', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); confirmer(o) }}>confirmer ce prix</a></>}
                   </div>
                 </div>
                 <div className="droite">
                   <div className="prix">{fcfa(o.prix_unitaire)}</div>
                   {o.distance_km !== null && <div className="meta">rendu : {fcfa(o.cout_rendu)}</div>}
                   <div className="jauge" title={`score ${o.score}`}><i style={{ width: `${Math.round(o.score * 100)}%` }} /></div>
                 </div>
               </div>
             ))}
          </div>
          <Suspense fallback={<div className="squelette carte-geo" />}>
            <CarteOffres offres={offres || []} position={position} choisie={choisie} onChoisir={setChoisie} />
          </Suspense>
        </div>
      </Revele>

      <Revele className="section">
        <TitreSection avant="Évolution du prix" accent="sur 30 jours" />
        <div className="deux-colonnes">
          <div className="panneau"><Courbe serie={histo?.serie} repere={histo?.prix_repere} /></div>
          <div className="panneau">
            <h3 className="titre-panneau"><Icone nom="cloche" taille={20} />Être prévenu d'une baisse</h3>
            <p className="lieu">Vous recevrez une notification dans l'application dès qu'un prix passe sous votre seuil.</p>
            {utilisateur ? (
              <form onSubmit={creerAlerte}>
                <div className="champ">
                  <label htmlFor="seuil">Mon prix maximum ({UNITES[produit.unite_ref]})</label>
                  <input id="seuil" type="number" min="1" required value={seuil} placeholder={histo?.prix_repere ? `ex. ${Math.round(histo.prix_repere * 0.95)}` : ''}
                         onChange={(e) => setSeuil(e.target.value)} />
                </div>
                <button className="bouton">Créer l'alerte</button>
              </form>
            ) : <Link className="bouton secondaire" to="/connexion">Se connecter pour créer une alerte</Link>}
          </div>
        </div>
      </Revele>
    </>
  )
}
