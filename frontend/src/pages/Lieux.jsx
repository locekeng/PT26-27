import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { CarteLieu } from '../composants/Cartes'
import { ListeDeroulante } from '../composants/Controles'
import Icone from '../composants/Icones'
import Revele from '../composants/Revele'
import Vide from '../composants/Vide'
import { useApp } from '../contexte'
import { EQUIPEMENTS, TYPES_LIEU } from '../univers'

const TRIS = [
  { valeur: 'note', libelle: 'Les mieux notés' }, { valeur: 'distance', libelle: 'Les plus proches', aide: 'selon votre quartier' },
  { valeur: 'prix', libelle: 'Les moins chers' }, { valeur: 'nom', libelle: 'Par nom' },
]
const BUDGETS = [0, 1000, 2500, 5000, 10000]

export default function Lieux() {
  const { quartiers, quartierId, utilisateur } = useApp()
  const [params, setParams] = useSearchParams()
  const [lieux, setLieux] = useState(null)
  const f = Object.fromEntries(params)
  const types = f.type ? f.type.split(',') : []
  const maj = (cle, v) => {
    const p = new URLSearchParams(params)
    if (v === '' || v == null) p.delete(cle); else p.set(cle, v)
    setParams(p, { replace: true })
  }
  // plusieurs types à la fois : « restaurants et maquis », « parcs et piscines »…
  const basculerType = (t) => maj('type', (types.includes(t) ? types.filter((x) => x !== t) : [...types, t]).join(','))

  useEffect(() => {
    setLieux(null)
    const p = { type: f.type, quartier: f.quartier, q: f.q, note_min: f.note, prix_max: f.budget, equipement: f.equipement,
                tri: f.tri, quartier_id: quartierId || undefined }
    api('/lieux/', { params: Object.fromEntries(Object.entries(p).filter(([, v]) => v)) })
      .then(setLieux).catch(() => setLieux([]))
  }, [params.toString(), quartierId]) // eslint-disable-line

  const peutAjouter = utilisateur && ['commercant', 'enqueteur', 'admin'].includes(utilisateur.role)
  const titre = f.q ? `« ${f.q} »` : types.length === 1 ? TYPES_LIEU.find(([v]) => v === types[0])?.[1] : 'Tous les coins sympas'

  return (
    <>
      <section className="heros heros-lieux">
        <div>
          <span className="sur-titre">Coins sympas</span>
          <h1>Où manger, bouger, souffler <em>à Bertoua ?</em></h1>
          <p>Restaurants, maquis, parcs, salles de sport : des adresses notées par les habitants, avec les prix pratiqués et les horaires.</p>
          {peutAjouter && <div style={{ marginTop: 24 }}><Link to="/coins-sympas/ajouter" className="bouton clair"><Icone nom="plus" taille={17} />Ajouter un lieu</Link></div>}
        </div>
        <div className="heros-mosaique">
          {TYPES_LIEU.map(([v, l]) => (
            <a key={v} href={`?type=${v}`} className={types.includes(v) ? 'choisie' : ''}
               onClick={(e) => { e.preventDefault(); basculerType(v) }}><Icone nom={v} taille={28} strokeWidth={1.5} />{l}</a>
          ))}
        </div>
      </section>

      <div className="barre-filtres">
        <ListeDeroulante libelle="Quartier" icone="repere" valeur={f.quartier || ''} onChange={(v) => maj('quartier', v)}
                         options={[{ valeur: '', libelle: 'Toute la ville' }, ...quartiers.map((q) => ({ valeur: q.id, libelle: q.nom }))]} />
        <ListeDeroulante libelle="Note minimale" icone="etoile" valeur={f.note || ''} onChange={(v) => maj('note', v)}
                         options={[{ valeur: '', libelle: 'Toutes les notes' }, { valeur: 3, libelle: '3 et plus' },
                                   { valeur: 4, libelle: '4 et plus' }, { valeur: 4.5, libelle: '4,5 et plus' }]} />
        <ListeDeroulante libelle="Budget par personne" icone="etiquette" valeur={f.budget || ''} onChange={(v) => maj('budget', v)}
                         options={BUDGETS.map((b) => ({ valeur: b || '', libelle: b ? `${b.toLocaleString('fr-FR')} FCFA au plus` : 'Peu importe' }))} />
        <ListeDeroulante libelle="Équipement" icone={f.equipement ? EQUIPEMENTS[f.equipement]?.[1] : 'coche'} valeur={f.equipement || ''}
                         onChange={(v) => maj('equipement', v)}
                         options={[{ valeur: '', libelle: 'Indifférent' }, ...Object.entries(EQUIPEMENTS).map(([k, [l, i]]) => ({ valeur: k, libelle: l, icone: i }))]} />
      </div>

      <Revele className="section" style={{ marginTop: 10 }}>
        <div className="puces" style={{ marginBottom: 6 }}>
          {TYPES_LIEU.map(([v, l]) => (
            <button key={v} className={`puce ${types.includes(v) ? 'active' : ''}`} onClick={() => basculerType(v)} aria-pressed={types.includes(v)}>
              <Icone nom={v} taille={15} />{l}</button>
          ))}
        </div>
        <div className="entete-resultats">
          <h2>{titre}{lieux && <span className="compteur">{lieux.length} adresse{lieux.length > 1 ? 's' : ''}</span>}</h2>
          <ListeDeroulante compacte icone="liste" valeur={f.tri || 'note'} onChange={(v) => maj('tri', v === 'note' ? '' : v)} options={TRIS} />
        </div>
        {lieux === null ? (
          <div className="grille-annonces">{[0, 1, 2, 3].map((k) => <div key={k} className="squelette" style={{ height: 330 }} />)}</div>
        ) : lieux.length === 0 ? (
          <Vide icone="boussole" titre="Aucun lieu ne correspond">Retirez un filtre ou essayez un autre quartier.</Vide>
        ) : (
          <div className="grille-annonces" key={params.toString()}>{lieux.map((l, k) => <CarteLieu key={l.id} l={l} k={k} />)}</div>
        )}
      </Revele>
    </>
  )
}
