import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, fcfa } from '../api'
import { Interrupteur, ListeDeroulante, Segment } from '../composants/Controles'
import Icone from '../composants/Icones'
import SelecteurPhotos from '../composants/SelecteurPhotos'
import Vide from '../composants/Vide'
import { useApp } from '../contexte'
import { PERIODE_COURTE, TYPES_BIEN } from '../univers'

const SINGULIER = { maison: 'Maison', appartement: 'Appartement', studio: 'Studio', chambre: 'Chambre', local: 'Local commercial',
                    terrain: 'Terrain', vehicule: 'Véhicule', materiel: 'Matériel' }
const LOGEMENT = ['maison', 'appartement', 'studio', 'chambre']
const VIDE = { type_bien: 'maison', titre: '', description: '', quartier: '', loyer: '', periode: 'mois', caution_mois: '',
               pieces: '', chambres: '', surface_m2: '', meuble: false, eau_electricite_incluses: false, parking: false,
               gardiennage: false, disponible_le: '', telephone: '' }

function statut(a) {
  if (!a.active) return ['retiree', 'Retirée']
  return a.valide ? ['publiee', 'En ligne'] : ['attente', 'En attente de validation']
}

export default function PublierAnnonce() {
  const { utilisateur, quartiers, notifier } = useApp()
  const [f, setF] = useState({ ...VIDE, telephone: utilisateur?.telephone || '' })
  const [photos, setPhotos] = useState([])
  const [mes, setMes] = useState(null)
  const [reperes, setReperes] = useState([])
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const nav = useNavigate()
  const maj = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))

  const charger = () => api('/locations/annonces/', { params: { mes: 1 } }).then(setMes).catch(() => setMes([]))
  useEffect(() => {
    if (!utilisateur) return
    charger()
    api('/locations/annonces/reperes/').then(setReperes).catch(() => {})
    setF((x) => ({ ...x, telephone: x.telephone || utilisateur.telephone || '', quartier: x.quartier || utilisateur.quartier || '' }))
  }, [utilisateur]) // eslint-disable-line

  if (!utilisateur) return (
    <Vide icone="cle" titre="Publier une annonce de location">
      Créez un compte gratuit pour proposer une maison, un studio, un local ou un véhicule.<br /><br />
      <Link className="bouton" to="/connexion">Se connecter</Link>{' '}
      <Link className="bouton-contour" to="/inscription">Créer un compte</Link>
    </Vide>
  )

  const repere = reperes.find((r) => r.type_bien === f.type_bien && String(r.quartier_id) === String(f.quartier) && r.periode === f.periode)
  const logement = LOGEMENT.includes(f.type_bien)

  const envoyer = async (e) => {
    e.preventDefault(); setErreur(''); setEnvoi(true)
    const nombre = (v) => (v === '' ? null : Number(v))
    try {
      const corps = { ...f, quartier: Number(f.quartier), loyer: Number(f.loyer), caution_mois: nombre(f.caution_mois) ?? 0,
                      pieces: nombre(f.pieces), chambres: nombre(f.chambres), surface_m2: nombre(f.surface_m2),
                      disponible_le: f.disponible_le || null }
      const a = await api('/locations/annonces/', { methode: 'POST', corps })
      for (const p of photos) {
        const fd = new FormData(); fd.append('image', p)
        await api(`/locations/annonces/${a.id}/photos/`, { methode: 'POST', corps: fd })
      }
      notifier(a.valide ? 'Annonce publiée.' : 'Annonce envoyée : elle sera en ligne après validation.')
      setF({ ...VIDE, telephone: f.telephone, quartier: f.quartier }); setPhotos([])
      nav(`/locations/${a.id}`)
    } catch (err) { setErreur(err.message); window.scrollTo({ top: 0, behavior: 'smooth' }) } finally { setEnvoi(false) }
  }

  return (
    <div className="section">
      <Link to="/locations" className="retour"><Icone nom="flecheGauche" taille={16} />Annonces</Link>
      <h1 className="page-titre">Publier une annonce</h1>
      <p className="sous-titre">Quelques minutes suffisent. L'équipe vérifie chaque annonce avant sa mise en ligne.</p>
      <div className="deux-colonnes" style={{ alignItems: 'start', gridTemplateColumns: '1.5fr 1fr' }}>
        <form className="panneau formulaire" onSubmit={envoyer}>
          {erreur && <div className="erreur">{erreur}</div>}
          <h4 className="etape"><span>1</span>Que proposez-vous ?</h4>
          <div className="tuiles-choix">
            {TYPES_BIEN.map(([v]) => (
              <button type="button" key={v} className={`tuile-choix ${f.type_bien === v ? 'choisie' : ''}`} onClick={() => maj('type_bien')(v)}
                      aria-pressed={f.type_bien === v}><Icone nom={v} taille={26} strokeWidth={1.5} />{SINGULIER[v]}</button>
            ))}
          </div>

          <div className="bloc-form">
            <h4 className="etape"><span>2</span>L'annonce</h4>
            <div className="champ"><label htmlFor="titre">Titre</label>
              <input id="titre" required maxLength={120} value={f.titre} onChange={maj('titre')}
                     placeholder={logement ? 'Ex. Studio moderne près du marché central' : 'Ex. Pick-up double cabine avec chauffeur'} /></div>
            <div className="champ"><label htmlFor="desc">Description</label>
              <textarea id="desc" rows={4} value={f.description} onChange={maj('description')}
                        placeholder="État, accès, voisinage, conditions particulières…" /></div>
            <div className="champ">
              <ListeDeroulante libelle="Quartier" icone="repere" requis placeholder="Choisir le quartier" valeur={f.quartier}
                               onChange={maj('quartier')} options={quartiers.map((q) => ({ valeur: q.id, libelle: q.nom }))} />
            </div>
          </div>

          <div className="bloc-form">
            <h4 className="etape"><span>3</span>Le prix</h4>
            <div className="champ">
              <Segment libelle="Loyer exprimé" valeur={f.periode} onChange={maj('periode')}
                       options={[{ valeur: 'mois', libelle: 'Par mois' }, { valeur: 'semaine', libelle: 'Semaine' },
                                 { valeur: 'jour', libelle: 'Jour' }, { valeur: 'nuit', libelle: 'Nuit' }]} />
            </div>
            <div className="grille-champs">
              <div className="champ"><label htmlFor="loyer">Montant (FCFA)</label>
                <input id="loyer" required type="number" min="1" step="500" value={f.loyer} onChange={maj('loyer')} /></div>
              {f.periode === 'mois' && (
                <div className="champ"><label htmlFor="caution">Caution (en mois)</label>
                  <input id="caution" type="number" min="0" max="24" value={f.caution_mois} onChange={maj('caution_mois')} placeholder="0" /></div>
              )}
            </div>
            {repere && (
              <p className="info" style={{ margin: 0 }}>Repère : dans ce quartier, le loyer médian de ce type de bien est de <b>{fcfa(repere.loyer_median)} {PERIODE_COURTE[f.periode]}</b> ({repere.annonces} annonces).</p>
            )}
          </div>

          <div className="bloc-form">
            <h4 className="etape"><span>4</span>Caractéristiques</h4>
            {(logement || f.type_bien === 'local' || f.type_bien === 'terrain') && (
              <div className="grille-champs">
                {logement && <div className="champ"><label htmlFor="pieces">Pièces</label><input id="pieces" type="number" min="1" value={f.pieces} onChange={maj('pieces')} /></div>}
                {logement && <div className="champ"><label htmlFor="chambres">Chambres</label><input id="chambres" type="number" min="0" value={f.chambres} onChange={maj('chambres')} /></div>}
                <div className="champ"><label htmlFor="surface">Surface (m²)</label><input id="surface" type="number" min="1" value={f.surface_m2} onChange={maj('surface_m2')} /></div>
              </div>
            )}
            <div className="interrupteurs">
              {logement && <Interrupteur coche={f.meuble} onChange={maj('meuble')}>Meublé</Interrupteur>}
              {(logement || f.type_bien === 'local') && <Interrupteur coche={f.eau_electricite_incluses} onChange={maj('eau_electricite_incluses')}>Eau et électricité incluses</Interrupteur>}
              {f.type_bien !== 'vehicule' && f.type_bien !== 'materiel' && <Interrupteur coche={f.parking} onChange={maj('parking')}>Parking</Interrupteur>}
              {f.type_bien !== 'vehicule' && f.type_bien !== 'materiel' && <Interrupteur coche={f.gardiennage} onChange={maj('gardiennage')}>Gardiennage</Interrupteur>}
            </div>
            <div className="grille-champs" style={{ marginTop: 14 }}>
              <div className="champ"><label htmlFor="dispo">Disponible à partir du</label>
                <input id="dispo" type="date" value={f.disponible_le} onChange={maj('disponible_le')} /></div>
              <div className="champ"><label htmlFor="tel">Téléphone de contact</label>
                <input id="tel" type="tel" inputMode="tel" required value={f.telephone} onChange={maj('telephone')} placeholder="6XX XX XX XX" /></div>
            </div>
          </div>

          <div className="bloc-form">
            <h4 className="etape"><span>5</span>Photos</h4>
            <SelecteurPhotos fichiers={photos} onChange={setPhotos} />
          </div>
          <button className="bouton" style={{ width: '100%', marginTop: 22 }} disabled={envoi}>
            {envoi ? 'Envoi en cours…' : 'Publier l\u2019annonce'}</button>
        </form>

        <aside className="panneau">
          <h3 className="titre-panneau"><Icone nom="liste" taille={19} />Mes annonces</h3>
          {mes === null ? <div className="squelette" style={{ height: 60 }} /> : mes.length === 0 ? (
            <p className="lieu">Vous n'avez encore rien publié.</p>
          ) : mes.map((a) => {
            const [cls, t] = statut(a)
            return (
              <Link key={a.id} to={`/locations/${a.id}`} className="ligne-annonce">
                <span className="vignette-pv">{a.photos[0] ? <img src={a.photos[0].image} alt="" /> : <Icone nom={a.type_bien} taille={20} />}</span>
                <span><b>{a.titre}</b><small>{fcfa(a.loyer)} {PERIODE_COURTE[a.periode]} · {a.quartier_nom}</small></span>
                <span className={`statut-annonce ${cls}`}>{t}</span>
              </Link>
            )
          })}
          <div className="bloc-form conseils">
            <h4>Pour une annonce qui marche</h4>
            <p><Icone nom="appareil" taille={16} />Des photos prises de jour, pièce par pièce.</p>
            <p><Icone nom="etiquette" taille={16} />Un loyer proche du repère du quartier.</p>
            <p><Icone nom="calendrier" taille={16} />Une date de disponibilité précise.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
