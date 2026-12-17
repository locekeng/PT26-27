import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, fcfa } from '../api'
import { CarteAnnonce, dateCourte } from '../composants/Cartes'
import Galerie from '../composants/Galerie'
import Icone from '../composants/Icones'
import Revele from '../composants/Revele'
import TitreSection from '../composants/TitreSection'
import Vide from '../composants/Vide'
import { useApp } from '../contexte'
import { PERIODE_COURTE } from '../univers'

const CartePoint = lazy(() => import('../composants/CartePoint'))

/** Jauge : où se situe ce loyer par rapport au loyer médian du quartier (milieu de la piste). */
function JaugeMediane({ loyer, mediane, periode }) {
  const pct = Math.round((100 * (loyer - mediane)) / mediane)
  const pos = Math.max(4, Math.min(96, 50 + pct))
  const verdict = pct <= -5 ? `${-pct} % sous le loyer habituel` : pct >= 5 ? `${pct} % au-dessus du loyer habituel` : 'Dans la moyenne du quartier'
  return (
    <div className="jauge-median">
      <div className={`verdict ${pct <= -5 ? 'bas' : pct >= 5 ? 'haut' : ''}`}>{verdict}</div>
      <div className="piste"><span className="milieu" /><span className="marque" style={{ left: `${pos}%` }} /></div>
      <div className="legende"><span>moins cher</span><span>médiane {fcfa(mediane)} {PERIODE_COURTE[periode]}</span><span>plus cher</span></div>
    </div>
  )
}

export default function Annonce() {
  const { id } = useParams()
  const { quartierId, notifier } = useApp()
  const [a, setA] = useState(null)
  const [voisines, setVoisines] = useState([])
  const nav = useNavigate()

  useEffect(() => {
    setA(null)
    api(`/locations/annonces/${id}/`, { params: quartierId ? { quartier_id: quartierId } : {} }).then(setA).catch(() => setA(false))
  }, [id, quartierId])
  useEffect(() => {
    if (!a) return
    api('/locations/annonces/', { params: { type_bien: a.type_bien } })
      .then((l) => setVoisines(l.filter((x) => x.id !== a.id).slice(0, 4))).catch(() => {})
  }, [a?.id]) // eslint-disable-line

  if (a === false) return <Vide icone="cle" titre="Annonce introuvable">Elle a peut-être été retirée par son auteur. <Link to="/locations" style={{ color: 'var(--p-700)' }}>Voir les autres annonces</Link></Vide>
  if (!a) return <div className="squelette" style={{ height: 420, marginTop: 20, borderRadius: 20 }} />

  const retirer = async () => {
    await api(`/locations/annonces/${a.id}/`, { methode: 'DELETE' })
    notifier('Annonce retirée.'); nav('/locations/publier')
  }
  const carac = [
    a.pieces && ['surface', `${a.pieces} pièce${a.pieces > 1 ? 's' : ''}`, 'au total'],
    a.chambres != null && a.chambres > 0 && ['lit', `${a.chambres} chambre${a.chambres > 1 ? 's' : ''}`, 'à coucher'],
    a.surface_m2 && ['surface', `${a.surface_m2} m²`, 'surface'],
    ['calendrier', a.disponible_le ? dateCourte(a.disponible_le) : 'Immédiate', 'disponibilité'],
  ].filter(Boolean)
  const plus = [
    a.meuble && ['canape', 'Meublé'], a.eau_electricite_incluses && ['eclair', 'Eau et électricité incluses'],
    a.parking && ['voiture', 'Parking'], a.gardiennage && ['bouclier', 'Gardiennage'],
  ].filter(Boolean)

  return (
    <>
      <Link to="/locations" className="retour"><Icone nom="flecheGauche" taille={16} />Toutes les annonces</Link>
      <Galerie photos={a.photos} titre={a.titre} icone={a.type_bien} />
      <div className="fiche">
        <div>
          <span className="type-lieu">{a.type_bien_libelle}</span>
          <h1>{a.titre}</h1>
          <div className="lieu-ligne"><Icone nom="repere" taille={15} />{a.quartier_nom}{a.distance_km != null && ` · à ${a.distance_km} km de votre quartier`}
            <span> · publiée le {dateCourte(a.cree_le)}</span></div>
          {!a.valide && <p className="info" style={{ marginTop: 14 }}>Cette annonce attend la validation de l'équipe : elle n'est visible que par vous.</p>}
          <div className="grille-carac cascade">
            {carac.map(([ico, b, s]) => <div key={s} className="carac"><Icone nom={ico} taille={20} /><div><b>{b}</b><small>{s}</small></div></div>)}
          </div>
          {a.description && <p className="texte-fiche">{a.description}</p>}
          {plus.length > 0 && <div className="puces" style={{ margin: '18px 0' }}>{plus.map(([ico, t]) => <span key={t} className="equipement"><Icone nom={ico} taille={15} />{t}</span>)}</div>}
          <h3 className="titre-panneau" style={{ marginTop: 26 }}><Icone nom="repere" taille={18} />Situation</h3>
          <Suspense fallback={<div className="squelette carte-geo" style={{ height: 260 }} />}>
            <CartePoint lat={a.lat} lon={a.lon} titre={a.titre} approximatif />
          </Suspense>
          <p className="lieu" style={{ marginTop: 8 }}>L'adresse exacte est communiquée par l'annonceur.</p>
        </div>
        <aside className="panneau encart-prix">
          <div className="montant">{fcfa(a.loyer)} <small>{PERIODE_COURTE[a.periode]}</small></div>
          <div className="lieu">{a.caution_mois ? `Caution : ${a.caution_mois} mois, soit ${fcfa(a.caution_mois * a.loyer)}` : 'Sans caution demandée'}</div>
          {a.loyer_median_quartier
            ? <JaugeMediane loyer={a.loyer} mediane={a.loyer_median_quartier} periode={a.periode} />
            : <p className="lieu" style={{ margin: '16px 0' }}>Pas encore assez d'annonces comparables dans ce quartier pour situer ce loyer.</p>}
          {a.telephone ? (
            <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
              <a className="bouton" href={`tel:${a.telephone.replace(/\s/g, '')}`}><Icone nom="telephone" taille={17} />Appeler {a.telephone}</a>
              <a className="bouton-contour" href={`https://wa.me/237${a.telephone.replace(/\D/g, '').slice(-9)}`} target="_blank" rel="noreferrer">
                <Icone nom="bulle" taille={17} />Écrire sur WhatsApp</a>
            </div>
          ) : <p className="lieu">Contact non renseigné.</p>}
          {a.est_auteur && (
            <div className="bloc-form">
              <button className="bouton-contour" style={{ width: '100%' }} onClick={retirer}><Icone nom="croix" taille={16} />Retirer l'annonce</button>
            </div>
          )}
          <p className="petit-gris">Ne versez jamais d'argent avant d'avoir visité le bien.</p>
        </aside>
      </div>
      {voisines.length > 0 && (
        <Revele className="section">
          <TitreSection avant="D'autres" accent={a.type_bien_libelle.toLowerCase()} lien={`/locations?type=${a.type_bien}`} />
          <div className="grille-annonces">{voisines.map((v, k) => <CarteAnnonce key={v.id} a={v} k={k} />)}</div>
        </Revele>
      )}
    </>
  )
}
