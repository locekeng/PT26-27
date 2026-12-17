import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { dateCourte, fourchette } from '../composants/Cartes'
import { Etoiles } from '../composants/Controles'
import Galerie from '../composants/Galerie'
import Icone from '../composants/Icones'
import Vide from '../composants/Vide'
import { useApp } from '../contexte'
import { EQUIPEMENTS } from '../univers'

const CartePoint = lazy(() => import('../composants/CartePoint'))
const APPRECIATION = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent']

function Repartition({ avis }) {
  const n = avis.length
  return (
    <div className="repartition">
      {[5, 4, 3, 2, 1].map((k) => {
        const c = avis.filter((a) => a.note === k).length
        return <div key={k}><span>{k}</span><i><b style={{ width: n ? `${(100 * c) / n}%` : 0 }} /></i><small>{c}</small></div>
      })}
    </div>
  )
}

export default function Lieu() {
  const { id } = useParams()
  const { quartierId, utilisateur, notifier } = useApp()
  const [l, setL] = useState(null)
  const [note, setNote] = useState(0)
  const [commentaire, setCommentaire] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const charger = () => api(`/lieux/${id}/`, { params: quartierId ? { quartier_id: quartierId } : {} })
    .then((d) => { setL(d); if (d.mon_avis) { setNote(d.mon_avis.note); setCommentaire(d.mon_avis.commentaire) } })
    .catch(() => setL(false))
  useEffect(() => { setL(null); charger() }, [id, quartierId]) // eslint-disable-line

  if (l === false) return <Vide icone="boussole" titre="Lieu introuvable"><Link to="/coins-sympas" style={{ color: 'var(--p-700)' }}>Revenir aux coins sympas</Link></Vide>
  if (!l) return <div className="squelette" style={{ height: 420, marginTop: 20, borderRadius: 20 }} />

  const noter = async (e) => {
    e.preventDefault()
    if (!note) { notifier('Choisissez une note de 1 à 5 étoiles.', 'erreur'); return }
    setEnvoi(true)
    try {
      await api(`/lieux/${l.id}/avis/`, { methode: 'POST', corps: { note, commentaire } })
      notifier(l.mon_avis ? 'Votre avis a été mis à jour.' : 'Merci pour votre avis !')
      charger()
    } catch (err) { notifier(err.message, 'erreur') } finally { setEnvoi(false) }
  }

  return (
    <>
      <Link to="/coins-sympas" className="retour"><Icone nom="flecheGauche" taille={16} />Coins sympas</Link>
      <Galerie photos={l.photos} titre={l.nom} icone={l.type} />
      <div className="fiche">
        <div>
          <span className="type-lieu">{l.type_libelle}</span>
          <h1>{l.nom}</h1>
          <div className="lieu-ligne" style={{ fontSize: 14.5 }}>
            {l.nb_avis > 0 ? <><Etoiles note={l.note_moyenne} taille={17} /><span className="note-chiffre">{l.note_moyenne.toFixed(1)}</span>
              <span>· {l.nb_avis} avis</span></> : <span>Pas encore d'avis : soyez le premier.</span>}
          </div>
          {!l.valide && <p className="info" style={{ marginTop: 14 }}>Ce lieu attend la validation de l'équipe.</p>}
          {l.description && <p className="texte-fiche">{l.description}</p>}
          {l.equipements?.length > 0 && (
            <div className="puces" style={{ margin: '18px 0' }}>
              {l.equipements.map((e) => EQUIPEMENTS[e] && <span key={e} className="equipement"><Icone nom={EQUIPEMENTS[e][1]} taille={15} />{EQUIPEMENTS[e][0]}</span>)}
            </div>
          )}

          <h3 className="titre-panneau" style={{ marginTop: 28 }}><Icone nom="bulle" taille={18} />Avis des habitants</h3>
          {l.avis.length > 0 && (
            <div className="resume-avis">
              <div className="note-geante">{l.note_moyenne.toFixed(1)}<small>sur 5</small></div>
              <Repartition avis={l.avis} />
            </div>
          )}
          {utilisateur ? (
            <form className="panneau formulaire-avis" onSubmit={noter}>
              <div className="ligne-note">
                <Etoiles note={note} onChange={setNote} taille={26} />
                <span className="appreciation" key={note}>{APPRECIATION[note] || 'Votre note'}</span>
              </div>
              <textarea rows={3} maxLength={600} value={commentaire} onChange={(e) => setCommentaire(e.target.value)}
                        placeholder="Accueil, ambiance, rapport qualité-prix… (facultatif)" />
              <button className="bouton" disabled={envoi}>{l.mon_avis ? 'Mettre à jour mon avis' : 'Publier mon avis'}</button>
            </form>
          ) : <p className="lieu"><Link to="/connexion" style={{ color: 'var(--p-700)' }}>Connectez-vous</Link> pour donner votre avis.</p>}
          {l.avis.map((a, k) => (
            <div key={a.id} className="avis" style={{ animationDelay: `${Math.min(k, 8) * 50}ms` }}>
              <div className="qui"><span className="avatar">{a.auteur_nom.slice(0, 2).toUpperCase()}</span>
                <div><b>{a.auteur_nom}</b><div className="lieu-ligne"><Etoiles note={a.note} taille={12} /><span>{dateCourte(a.cree_le)}</span></div></div>
              </div>
              {a.commentaire && <p>{a.commentaire}</p>}
            </div>
          ))}
        </div>

        <aside className="panneau encart-prix">
          <div className="info-lieu">
            <div><Icone nom="etiquette" taille={19} /><span><small>Prix pratiqués</small>{fourchette(l.prix_min, l.prix_max)}</span></div>
            {l.horaires && <div><Icone nom="horloge" taille={19} /><span><small>Horaires</small>{l.horaires}</span></div>}
            <div><Icone nom="repere" taille={19} /><span><small>Adresse</small>{l.indication ? `${l.indication}, ` : ''}{l.quartier_nom}
              {l.distance_km != null && <em> · {l.distance_km} km de chez vous</em>}</span></div>
          </div>
          <Suspense fallback={<div className="squelette" style={{ height: 200 }} />}>
            <CartePoint lat={l.lat} lon={l.lon} titre={l.nom} hauteur={200} />
          </Suspense>
          <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
            {l.telephone && <a className="bouton" href={`tel:${l.telephone.replace(/\s/g, '')}`}><Icone nom="telephone" taille={17} />Appeler</a>}
            <a className="bouton-contour" target="_blank" rel="noreferrer"
               href={`https://www.openstreetmap.org/directions?to=${l.lat}%2C${l.lon}#map=17/${l.lat}/${l.lon}`}>
              <Icone nom="boussole" taille={17} />Itinéraire</a>
          </div>
        </aside>
      </div>
    </>
  )
}
