import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { ListeDeroulante } from '../composants/Controles'
import Icone from '../composants/Icones'
import SelecteurPhotos from '../composants/SelecteurPhotos'
import Vide from '../composants/Vide'
import { useApp } from '../contexte'
import { EQUIPEMENTS, TYPES_LIEU } from '../univers'

const SINGULIER = { restaurant: 'Restaurant', maquis: 'Maquis', cafe: 'Café', lounge: 'Bar, lounge', parc: 'Parc, jardin',
                    sport: 'Salle de sport', piscine: 'Piscine', loisirs: 'Loisirs', culture: 'Culture' }
const VIDE = { type: 'restaurant', nom: '', description: '', quartier: '', indication: '', telephone: '', horaires: '',
               prix_min: '', prix_max: '', equipements: [] }

export default function AjouterLieu() {
  const { utilisateur, quartiers, notifier } = useApp()
  const [f, setF] = useState(VIDE)
  const [photos, setPhotos] = useState([])
  const [mes, setMes] = useState([])
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const nav = useNavigate()
  const maj = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const autorise = utilisateur && ['commercant', 'enqueteur', 'admin'].includes(utilisateur.role)

  useEffect(() => { if (autorise) api('/lieux/', { params: { mes: 1 } }).then(setMes).catch(() => {}) }, [autorise])

  if (!autorise) return (
    <Vide icone="restaurant" titre="Faire connaître votre établissement">
      L'ajout de lieux est ouvert aux comptes commerçants et aux enquêteurs. Les habitants, eux, peuvent noter et commenter.<br /><br />
      <Link className="bouton" to={utilisateur ? '/coins-sympas' : '/inscription'}>{utilisateur ? 'Voir les coins sympas' : 'Créer un compte commerçant'}</Link>
    </Vide>
  )

  const basculer = (e) => setF((x) => ({ ...x, equipements: x.equipements.includes(e) ? x.equipements.filter((y) => y !== e) : [...x.equipements, e] }))
  const envoyer = async (e) => {
    e.preventDefault(); setErreur(''); setEnvoi(true)
    try {
      const l = await api('/lieux/', { methode: 'POST', corps: { ...f, quartier: Number(f.quartier),
        prix_min: f.prix_min === '' ? null : Number(f.prix_min), prix_max: f.prix_max === '' ? null : Number(f.prix_max) } })
      for (const p of photos) {
        const fd = new FormData(); fd.append('image', p)
        await api(`/lieux/${l.id}/photos/`, { methode: 'POST', corps: fd })
      }
      notifier(l.valide ? 'Lieu ajouté.' : 'Lieu envoyé : il sera visible après validation.')
      nav(`/coins-sympas/${l.id}`)
    } catch (err) { setErreur(err.message); window.scrollTo({ top: 0, behavior: 'smooth' }) } finally { setEnvoi(false) }
  }

  return (
    <div className="section">
      <Link to="/coins-sympas" className="retour"><Icone nom="flecheGauche" taille={16} />Coins sympas</Link>
      <h1 className="page-titre">Ajouter un lieu</h1>
      <p className="sous-titre">Un restaurant, un parc, une salle de sport : décrivez-le pour aider les habitants à le découvrir.</p>
      <div className="deux-colonnes" style={{ alignItems: 'start', gridTemplateColumns: '1.5fr 1fr' }}>
        <form className="panneau formulaire" onSubmit={envoyer}>
          {erreur && <div className="erreur">{erreur}</div>}
          <h4 className="etape"><span>1</span>Type de lieu</h4>
          <div className="tuiles-choix">
            {TYPES_LIEU.map(([v]) => (
              <button type="button" key={v} className={`tuile-choix ${f.type === v ? 'choisie' : ''}`} onClick={() => maj('type')(v)}
                      aria-pressed={f.type === v}><Icone nom={v} taille={26} strokeWidth={1.5} />{SINGULIER[v]}</button>
            ))}
          </div>
          <div className="bloc-form">
            <h4 className="etape"><span>2</span>Présentation</h4>
            <div className="champ"><label htmlFor="nom">Nom</label><input id="nom" required maxLength={120} value={f.nom} onChange={maj('nom')} /></div>
            <div className="champ"><label htmlFor="desc">Description</label>
              <textarea id="desc" rows={4} value={f.description} onChange={maj('description')} placeholder="Spécialités, ambiance, activités proposées…" /></div>
          </div>
          <div className="bloc-form">
            <h4 className="etape"><span>3</span>Où et quand</h4>
            <div className="grille-champs">
              <ListeDeroulante libelle="Quartier" icone="repere" requis placeholder="Choisir le quartier" valeur={f.quartier}
                               onChange={maj('quartier')} options={quartiers.map((q) => ({ valeur: q.id, libelle: q.nom }))} />
              <div className="champ"><label htmlFor="ind">Repère</label><input id="ind" value={f.indication} onChange={maj('indication')} placeholder="Ex. face à la pharmacie" /></div>
            </div>
            <div className="grille-champs">
              <div className="champ"><label htmlFor="hor">Horaires</label><input id="hor" value={f.horaires} onChange={maj('horaires')} placeholder="Ex. tous les jours, 11 h – 23 h" /></div>
              <div className="champ"><label htmlFor="tel">Téléphone</label><input id="tel" type="tel" value={f.telephone} onChange={maj('telephone')} /></div>
            </div>
          </div>
          <div className="bloc-form">
            <h4 className="etape"><span>4</span>Prix et équipements</h4>
            <div className="grille-champs">
              <div className="champ"><label htmlFor="pmin">Prix bas (FCFA)</label><input id="pmin" type="number" min="0" step="100" value={f.prix_min} onChange={maj('prix_min')} placeholder="Ex. 1 500" /></div>
              <div className="champ"><label htmlFor="pmax">Prix haut (FCFA)</label><input id="pmax" type="number" min="0" step="100" value={f.prix_max} onChange={maj('prix_max')} placeholder="Ex. 6 000" /></div>
            </div>
            <div className="puces">
              {Object.entries(EQUIPEMENTS).map(([k, [l, i]]) => (
                <button type="button" key={k} className={`puce ${f.equipements.includes(k) ? 'active' : ''}`} aria-pressed={f.equipements.includes(k)}
                        onClick={() => basculer(k)}><Icone nom={f.equipements.includes(k) ? 'coche' : i} taille={15} />{l}</button>
              ))}
            </div>
          </div>
          <div className="bloc-form">
            <h4 className="etape"><span>5</span>Photos</h4>
            <SelecteurPhotos fichiers={photos} onChange={setPhotos} />
          </div>
          <button className="bouton" style={{ width: '100%', marginTop: 22 }} disabled={envoi}>{envoi ? 'Envoi en cours…' : 'Ajouter le lieu'}</button>
        </form>
        <aside className="panneau">
          <h3 className="titre-panneau"><Icone nom="liste" taille={19} />Mes lieux</h3>
          {mes.length === 0 ? <p className="lieu">Aucun lieu ajouté pour l'instant.</p> : mes.map((l) => (
            <Link key={l.id} to={`/coins-sympas/${l.id}`} className="ligne-annonce">
              <span className="vignette-pv">{l.photos[0] ? <img src={l.photos[0].image} alt="" /> : <Icone nom={l.type} taille={20} />}</span>
              <span><b>{l.nom}</b><small>{l.type_libelle} · {l.quartier_nom}</small></span>
              <span className={`statut-annonce ${l.valide ? 'publiee' : 'attente'}`}>{l.valide ? 'En ligne' : 'En attente'}</span>
            </Link>
          ))}
        </aside>
      </div>
    </div>
  )
}
