import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, fcfa } from '../api'
import { CarteAnnonce } from '../composants/Cartes'
import { Interrupteur, ListeDeroulante } from '../composants/Controles'
import Icone from '../composants/Icones'
import Revele from '../composants/Revele'
import Vide from '../composants/Vide'
import { useApp } from '../contexte'
import { TYPES_BIEN } from '../univers'

const TRIS = [
  { valeur: 'recent', libelle: 'Les plus récentes' }, { valeur: 'prix', libelle: 'Loyer croissant' },
  { valeur: 'prix_desc', libelle: 'Loyer décroissant' }, { valeur: 'distance', libelle: 'Les plus proches', aide: 'selon votre quartier' },
]
const DUREES = [['mois', 'Au mois'], ['semaine', 'À la semaine'], ['jour', 'À la journée'], ['nuit', 'À la nuit']]
const BUDGETS = [0, 25000, 50000, 75000, 100000, 150000, 250000]

export default function Locations() {
  const { quartiers, quartierId } = useApp()
  const [params, setParams] = useSearchParams()
  const [annonces, setAnnonces] = useState(null)
  const [total, setTotal] = useState(null)
  const f = Object.fromEntries(params)          // les filtres vivent dans l'adresse : partageables et conservés au retour
  const maj = (cle, v) => {
    const p = new URLSearchParams(params)
    if (v === '' || v == null || v === false) p.delete(cle); else p.set(cle, v === true ? '1' : v)
    setParams(p, { replace: true })
  }

  useEffect(() => { api('/locations/annonces/').then((d) => setTotal(d)).catch(() => setTotal([])) }, [])
  useEffect(() => {
    setAnnonces(null)
    const p = { type_bien: f.type, quartier: f.quartier, periode: f.periode, loyer_max: f.budget, chambres_min: f.chambres,
                meuble: f.meuble, q: f.q, tri: f.tri || 'recent', quartier_id: quartierId || undefined }
    api('/locations/annonces/', { params: Object.fromEntries(Object.entries(p).filter(([, v]) => v)) })
      .then(setAnnonces).catch(() => setAnnonces([]))
  }, [params.toString(), quartierId]) // eslint-disable-line

  const stats = useMemo(() => {
    if (!total?.length) return null
    const loyers = total.filter((a) => a.periode === 'mois' && ['maison', 'appartement', 'studio', 'chambre'].includes(a.type_bien))
      .map((a) => a.loyer).sort((a, b) => a - b)
    return { n: total.length, quartiers: new Set(total.map((a) => a.quartier)).size, median: loyers[Math.floor(loyers.length / 2)] }
  }, [total])
  const typeLibelle = TYPES_BIEN.find(([v]) => v === f.type)?.[1]
  const filtresActifs = ['type', 'quartier', 'periode', 'budget', 'chambres', 'meuble', 'q'].some((k) => f[k])

  return (
    <>
      <section className="heros heros-locations">
        <div>
          <span className="sur-titre">Locations à Bertoua</span>
          <h1>Une maison, un studio, un véhicule. <em>Au loyer juste du quartier.</em></h1>
          <p>Chaque annonce est comparée aux loyers du même type dans le même quartier : vous voyez tout de suite si le prix est raisonnable.</p>
          {stats && (
            <div className="chiffres-heros">
              <div><b>{stats.n}</b><span>annonces en ligne</span></div>
              <div><b>{stats.quartiers}</b><span>quartiers couverts</span></div>
              {stats.median && <div><b>{fcfa(stats.median)}</b><span>loyer médian d'un logement</span></div>}
            </div>
          )}
          <div style={{ marginTop: 24 }}>
            <Link to="/locations/publier" className="bouton clair"><Icone nom="plus" taille={17} />Publier une annonce</Link>
          </div>
        </div>
        <div className="heros-mosaique">
          {TYPES_BIEN.map(([v, l]) => (
            <a key={v} href={`?type=${v}`} onClick={(e) => { e.preventDefault(); maj('type', f.type === v ? '' : v) }}
               className={f.type === v ? 'choisie' : ''}><Icone nom={v} taille={28} strokeWidth={1.5} />{l}</a>
          ))}
          <Link to="/locations/publier"><Icone nom="cle" taille={28} strokeWidth={1.5} />Proposer un bien</Link>
        </div>
      </section>

      <div className="barre-filtres">
        <ListeDeroulante libelle="Type de bien" icone={f.type || 'maison'} valeur={f.type || ''} onChange={(v) => maj('type', v)}
                         options={[{ valeur: '', libelle: 'Tous les biens' }, ...TYPES_BIEN.map(([v, l]) => ({ valeur: v, libelle: l, icone: v }))]} />
        <ListeDeroulante libelle="Quartier" icone="repere" valeur={f.quartier || ''} onChange={(v) => maj('quartier', v)}
                         options={[{ valeur: '', libelle: 'Toute la ville' }, ...quartiers.map((q) => ({ valeur: q.id, libelle: q.nom }))]} />
        <ListeDeroulante libelle="Budget maximum" icone="etiquette" valeur={f.budget || ''} onChange={(v) => maj('budget', v)}
                         options={BUDGETS.map((b) => ({ valeur: b || '', libelle: b ? `${fcfa(b)}` : 'Sans limite' }))} />
        <ListeDeroulante libelle="Durée" icone="calendrier" valeur={f.periode || ''} onChange={(v) => maj('periode', v)}
                         options={[{ valeur: '', libelle: 'Toutes durées' }, ...DUREES.map(([v, l]) => ({ valeur: v, libelle: l }))]} />
        <ListeDeroulante libelle="Chambres" icone="lit" valeur={f.chambres || ''} onChange={(v) => maj('chambres', v)}
                         options={[{ valeur: '', libelle: 'Peu importe' }, ...[1, 2, 3, 4].map((n) => ({ valeur: n, libelle: `${n} ou plus` }))]} />
        <Interrupteur coche={!!f.meuble} onChange={(v) => maj('meuble', v)}>Meublé</Interrupteur>
      </div>

      <Revele className="section" style={{ marginTop: 10 }}>
        <div className="entete-resultats">
          <h2>{f.q ? `« ${f.q} »` : typeLibelle || 'Toutes les annonces'}
            {annonces && <span className="compteur">{annonces.length} résultat{annonces.length > 1 ? 's' : ''}</span>}</h2>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {filtresActifs && <button className="lien-discret" onClick={() => setParams({}, { replace: true })}>Effacer les filtres</button>}
            <ListeDeroulante compacte icone="liste" valeur={f.tri || 'recent'} onChange={(v) => maj('tri', v === 'recent' ? '' : v)} options={TRIS} />
          </div>
        </div>
        {annonces === null ? (
          <div className="grille-annonces">{[0, 1, 2, 3].map((k) => <div key={k} className="squelette" style={{ height: 330 }} />)}</div>
        ) : annonces.length === 0 ? (
          <Vide icone="cle" titre="Aucune annonce ne correspond">Élargissez le budget ou le quartier, ou revenez bientôt : de nouvelles annonces arrivent chaque semaine.</Vide>
        ) : (
          <div className="grille-annonces" key={params.toString()}>{annonces.map((a, k) => <CarteAnnonce key={a.id} a={a} k={k} />)}</div>
        )}
        {f.tri === 'distance' && !quartierId && <p className="info" style={{ marginTop: 16 }}>Choisissez votre quartier en haut de la page pour trier par distance.</p>}
      </Revele>
    </>
  )
}
