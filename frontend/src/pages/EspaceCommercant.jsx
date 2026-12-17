import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fcfa } from '../api'
import { useApp } from '../contexte'
import DepotImage from '../composants/DepotImage'
import { ICONES_PV, iconeProduit } from '../icones'
import { Interrupteur, ListeDeroulante } from '../composants/Controles'
import Icone from '../composants/Icones'
import Vide from '../composants/Vide'

const TYPES = [['boutique', 'Boutique'], ['marche', 'Étal de marché'], ['supermarche', 'Supermarché'], ['grossiste', 'Grossiste']]

const STATUTS = { en_attente: 'en attente', acceptee: 'publiée', refusee: 'refusée' }

export default function EspaceCommercant() {
  const { utilisateur, quartiers, notifier } = useApp()
  const [pvs, setPvs] = useState([])
  const [produits, setProduits] = useState([])
  const [releves, setReleves] = useState([])
  const [prix, setPrix] = useState({ produit: '', point_vente: '', prix: '', quantite: 1, disponible: true })
  const [nv, setNv] = useState({ nom: '', type: 'boutique', taille: 'petit', quartier: '', telephone: '' })
  const [erreur, setErreur] = useState('')
  const [photos, setPhotos] = useState({})              // {id du point de vente: fichier choisi}
  const [proposition, setProposition] = useState({ produit: '', image: null })
  const [propositions, setPropositions] = useState([])
  const [envoi, setEnvoi] = useState(false)

  const charger = () => {
    api('/points-vente/', { params: { mes: 1 } }).then(setPvs).catch(() => {})
    api('/releves/', { params: { mes: 1, limit: 15 } }).then((d) => setReleves(d.results || [])).catch(() => {})
    api('/images-proposees/').then(setPropositions).catch(() => {})
  }
  useEffect(() => {
    if (!utilisateur) return
    charger()
    api('/produits/').then(setProduits).catch(() => {})
  }, [utilisateur])

  if (!utilisateur || !['commercant', 'admin', 'enqueteur'].includes(utilisateur.role)) return (
    <Vide icone="boutique" titre="Espace réservé aux commerçants">
      Publiez vos prix et faites connaître votre boutique aux habitants de Bertoua.<br /><br />
      <Link className="bouton" to={utilisateur ? '/' : '/inscription'}>{utilisateur ? 'Retour à l\u2019accueil' : 'Créer un compte commerçant'}</Link></Vide>
  )

  const ajouterPv = async (e) => {
    e.preventDefault(); setErreur('')
    const q = quartiers.find((x) => x.id === Number(nv.quartier))
    try {
      await api('/points-vente/', { methode: 'POST', corps: { ...nv, quartier: Number(nv.quartier), lat: q.lat, lon: q.lon } })
      notifier('Point de vente enregistré : il sera visible après validation.')
      setNv({ ...nv, nom: '' }); charger()
    } catch (err) { setErreur(err.message) }
  }
  const envoyerPhoto = async (pv) => {
    const fd = new FormData()
    fd.append('photo', photos[pv.id])
    setEnvoi(true); setErreur('')
    try {
      await api(`/points-vente/${pv.id}/`, { methode: 'PATCH', corps: fd })
      notifier('Photo de la boutique mise à jour.')
      setPhotos({ ...photos, [pv.id]: null }); charger()
    } catch (err) { setErreur(err.message) } finally { setEnvoi(false) }
  }
  const proposer = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('produit', proposition.produit)
    fd.append('image', proposition.image)
    setEnvoi(true); setErreur('')
    try {
      await api('/images-proposees/', { methode: 'POST', corps: fd })
      notifier('Photo envoyée : elle sera publiée après validation.')
      setProposition({ produit: '', image: null }); charger()
    } catch (err) { setErreur(err.message) } finally { setEnvoi(false) }
  }
  const publier = async (e) => {
    e.preventDefault(); setErreur('')
    try {
      await api('/releves/', { methode: 'POST', corps: { ...prix, produit: Number(prix.produit), point_vente: Number(prix.point_vente),
        prix: Number(prix.prix), quantite: Number(prix.quantite) } })
      notifier('Prix publié !'); setPrix({ ...prix, prix: '' }); charger()
    } catch (err) { setErreur(err.message) }
  }

  return (
    <div className="section">
      <h1 className="page-titre">Espace commerçant</h1>
      <p className="sous-titre">Publiez vos prix : ils apparaissent dans les recherches des habitants de Bertoua.</p>
      {erreur && <div className="erreur">{erreur}</div>}
      <div className="deux-colonnes" style={{ alignItems: 'start' }}>
        <form className="panneau" onSubmit={publier}>
          <h3 className="titre-panneau"><Icone nom="etiquette" taille={20} />Publier un prix</h3>
          <div className="champ">
            <ListeDeroulante libelle="Point de vente" icone="boutique" requis placeholder="Choisir le point de vente"
                             valeur={prix.point_vente} onChange={(v) => setPrix({ ...prix, point_vente: v })}
                             options={pvs.map((p) => ({ valeur: p.id, libelle: p.nom, icone: ICONES_PV[p.type],
                                                        aide: p.valide ? p.quartier_nom : `${p.quartier_nom} · en attente de validation` }))} /></div>
          <div className="champ">
            <ListeDeroulante libelle="Produit" requis placeholder="Choisir le produit" valeur={prix.produit}
                             onChange={(v) => setPrix({ ...prix, produit: v })}
                             options={produits.map((p) => ({ valeur: p.id, libelle: p.nom, icone: iconeProduit(p.nom) }))} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="champ"><label>Prix (FCFA)</label><input required type="number" min="1" value={prix.prix} onChange={(e) => setPrix({ ...prix, prix: e.target.value })} /></div>
            <div className="champ"><label>Quantité</label><input required type="number" min="0.001" step="any" value={prix.quantite} onChange={(e) => setPrix({ ...prix, quantite: e.target.value })} /></div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <Interrupteur coche={prix.disponible} onChange={(disponible) => setPrix({ ...prix, disponible })}>
              {prix.disponible ? 'En stock' : 'En rupture'}
            </Interrupteur>
          </div>
          <button className="bouton" disabled={!pvs.length}>Publier</button>
        </form>
        <div>
          <div className="panneau" style={{ marginBottom: 18 }}>
            <h3 style={{ marginTop: 0 }}>Mes points de vente</h3>
            {pvs.length === 0 ? <p className="lieu">Aucun pour l'instant : ajoutez-en un ci-dessous.</p> : pvs.map((p) => (
              <div key={p.id} style={{ marginBottom: 14 }}>
                <div className="offre" style={{ gridTemplateColumns: '44px 1fr auto', marginBottom: 8, cursor: 'default' }}>
                  <div className="vignette-pv">{p.photo ? <img className="photo-pv" style={{ width: 40, height: 40 }} src={p.photo} alt="" /> : <Icone nom={ICONES_PV[p.type]} taille={22} />}</div>
                  <div><b>{p.nom}</b><div className="meta">{p.quartier_nom}</div></div>
                  <span className={`etiquette-tag ${p.valide ? '' : 'petit'}`}>{p.valide ? 'visible' : 'en attente'}</span>
                </div>
                <DepotImage valeur={photos[p.id]} actuelle={p.photo} texte={p.photo ? 'Changer la photo de la boutique' : 'Ajouter une photo de la boutique'}
                            onChange={(f) => setPhotos({ ...photos, [p.id]: f })} />
                {photos[p.id] && <button className="bouton" style={{ marginTop: 8 }} disabled={envoi} onClick={() => envoyerPhoto(p)}>{envoi ? 'Envoi…' : 'Enregistrer la photo'}</button>}
              </div>
            ))}
            <form onSubmit={ajouterPv} style={{ marginTop: 14 }}>
              <div className="champ"><label>Nom du point de vente</label><input required value={nv.nom} onChange={(e) => setNv({ ...nv, nom: e.target.value })} /></div>
              <div className="grille-champs">
                <ListeDeroulante libelle="Type" valeur={nv.type} onChange={(type) => setNv({ ...nv, type })}
                                 options={TYPES.map(([v, l]) => ({ valeur: v, libelle: l, icone: ICONES_PV[v] }))} />
                <ListeDeroulante libelle="Quartier" icone="repere" requis placeholder="Choisir" valeur={nv.quartier}
                                 onChange={(quartier) => setNv({ ...nv, quartier })}
                                 options={quartiers.map((q) => ({ valeur: q.id, libelle: q.nom }))} />
              </div>
              <button className="bouton secondaire"><Icone nom="plus" taille={16} />Ajouter le point de vente</button>
            </form>
          </div>
          <form className="panneau" style={{ marginBottom: 18 }} onSubmit={proposer}>
            <h3 className="titre-panneau"><Icone nom="appareil" taille={20} />Photo d'un produit</h3>
            <p className="lieu">Proposez une photo pour un produit du catalogue. Elle apparaîtra après validation par l'équipe.</p>
            <div className="champ">
              <ListeDeroulante libelle="Produit" requis placeholder="Choisir le produit" valeur={proposition.produit}
                               onChange={(v) => setProposition({ ...proposition, produit: v })}
                               options={produits.map((p) => ({ valeur: p.id, libelle: p.nom, icone: iconeProduit(p.nom),
                                                               aide: p.image ? 'a déjà une photo' : undefined }))} /></div>
            <DepotImage valeur={proposition.image} onChange={(f) => setProposition({ ...proposition, image: f })} />
            <button className="bouton" style={{ marginTop: 12 }} disabled={!proposition.image || !proposition.produit || envoi}>{envoi ? 'Envoi…' : 'Envoyer la photo'}</button>
            {propositions.length > 0 && (
              <div style={{ marginTop: 14 }}>
                {propositions.slice(0, 6).map((p) => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '1px solid var(--bord)', fontSize: 14 }}>
                    <img className="photo-pv" style={{ width: 36, height: 36 }} src={p.image} alt="" />
                    <span style={{ flex: 1 }}>{p.produit_nom}</span><span className={`statut ${p.statut}`}>{STATUTS[p.statut]}</span>
                  </div>
                ))}
              </div>
            )}
          </form>
          <div className="panneau">
            <h3 style={{ marginTop: 0 }}>Mes derniers prix</h3>
            {releves.length === 0 ? <p className="lieu">Aucun prix publié.</p> : releves.map((r) => (
              <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--bord)', fontSize: 14 }}>
                <span>{r.produit_nom} <span className="lieu">· {r.point_vente_nom}</span></span><b>{fcfa(r.prix)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
