import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../contexte'
import { iconeCategorie, iconeProduit } from '../icones'
import { TYPES_BIEN, TYPES_LIEU, UNIVERS, universDe } from '../univers'
import { ListeDeroulante } from './Controles'
import Icone, { Chariot, Chevron, Cloche, Etiquette, Liste, Loupe, Menu, Utilisateur } from './Icones'

/** Sélecteur des trois univers ; le curseur coloré glisse sous l'onglet actif. */
function SelecteurUnivers({ actif }) {
  const nav = useRef(null)
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    const placer = () => {
      const a = nav.current?.querySelector('a.actif')
      if (a) setPos({ left: a.offsetLeft, width: a.offsetWidth })
    }
    placer()
    window.addEventListener('resize', placer)
    return () => window.removeEventListener('resize', placer)
  }, [actif])
  return (
    <nav className="univers-nav" ref={nav} aria-label="Univers">
      {pos && <span className="curseur" style={pos} aria-hidden />}
      {Object.entries(UNIVERS).map(([cle, u]) => (
        <Link key={cle} to={u.chemin} className={cle === actif ? 'actif' : ''} aria-current={cle === actif ? 'page' : undefined}>
          <Icone nom={u.icone} taille={16} />{u.nom}
        </Link>
      ))}
    </nav>
  )
}

const sansAccents = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function useEnLigne() {
  const [enLigne, set] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => set(true), off = () => set(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  return enLigne
}

export default function Entete() {
  const { utilisateur, deconnexion, quartierId, setQuartierId, quartiers, categories, panier } = useApp()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [produits, setProduits] = useState([])
  const [ouvert, setOuvert] = useState(false)
  const [sel, setSel] = useState(-1)
  const [ombre, setOmbre] = useState(false)
  const [nonLues, setNonLues] = useState(0)
  const enLigne = useEnLigne()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const univers = universDe(pathname)
  const u = UNIVERS[univers]

  useEffect(() => { api('/produits/').then(setProduits).catch(() => {}) }, [])
  useEffect(() => {
    const f = () => setOmbre(window.scrollY > 10)
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    if (!utilisateur) { setNonLues(0); return }
    const charger = () => api('/notifications/', { params: { non_lues: 1 } }).then((n) => setNonLues(n.length)).catch(() => {})
    charger()
    const t = setInterval(charger, 60000)
    return () => clearInterval(t)
  }, [utilisateur])

  // Suggestions instantanées, calculées localement (fonctionne aussi hors connexion)
  const suggestions = useMemo(() => {
    const s = sansAccents(q.trim())
    if (s.length < 2) return []
    return produits.filter((p) => [p.nom, ...p.synonymes].some((t) => sansAccents(t).includes(s))).slice(0, 6)
  }, [q, produits])

  const lancer = (e) => {
    e?.preventDefault()
    setOuvert(false)
    if (univers === 'alimentation' && sel >= 0 && suggestions[sel]) { nav(`/produits/${suggestions[sel].id}`); return }
    if (q.trim()) nav(u.recherche(q.trim()))
  }
  const clavier = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((x) => Math.min(x + 1, suggestions.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel((x) => Math.max(x - 1, -1)) }
    if (e.key === 'Escape') setOuvert(false)
  }
  const nbPanier = panier.reduce((s, l) => s + 1, 0)
  const catActive = params.get('categorie')
  const typeActif = params.get('type')
  const optionsQuartier = useMemo(() => [{ valeur: '', libelle: 'Non précisé' },
    ...quartiers.map((x) => ({ valeur: x.id, libelle: x.nom }))], [quartiers])
  // Les pastilles changent avec l'univers : catégories d'aliments, types de biens ou types de lieux.
  const pastilles = univers === 'alimentation'
    ? categories.map((c) => ({ cle: String(c.id), libelle: c.nom, icone: iconeCategorie(c.nom), lien: `/recherche?categorie=${c.id}`, actif: String(c.id) === catActive }))
    : (univers === 'locations' ? TYPES_BIEN : TYPES_LIEU).map(([cle, libelle]) => (
        { cle, libelle, icone: cle, lien: `${u.chemin}?type=${cle}`, actif: cle === typeActif }))
  const aucunActif = !pastilles.some((p) => p.actif)

  return (
    <>
      {!enLigne && <div className="bandeau-hors-ligne">Hors connexion : vous consultez les derniers prix enregistrés.</div>}
      <div className="barre-haut">
        <div className="conteneur">
          <span>Bienvenue sur BertouaPrix !</span>
          <div className="liens">
            <span className="choix-quartier">Mon quartier
              <ListeDeroulante compacte icone="repere" valeur={quartierId} options={optionsQuartier}
                               placeholder="Non précisé" onChange={(v) => setQuartierId(v === '' ? '' : Number(v))} />
            </span>
            <span className="sep masquer-mobile" />
            <Link className="masquer-mobile" to="/alertes"><Cloche width={15} height={15} /> Mes alertes</Link>
            <span className="sep masquer-mobile" />
            <Link className="masquer-mobile" to="/recherche"><Etiquette width={15} height={15} /> Toutes les offres</Link>
          </div>
        </div>
      </div>
      <header className={`entete ${ombre ? 'ombre' : ''}`}>
        <div className="conteneur">
          <Link to="/" className="logo"><span className="burger"><Menu width={22} height={22} /></span>BertouaPrix</Link>
          <form className="recherche" onSubmit={lancer} role="search">
            <span className="loupe"><Loupe /></span>
            <button type="submit" className="icone-liste" aria-label="Lancer la recherche"><Liste /></button>
            <input value={q} placeholder={u.invite} aria-label={`Rechercher dans ${u.nom}`}
                   onChange={(e) => { setQ(e.target.value); setOuvert(true); setSel(-1) }}
                   onFocus={() => setOuvert(true)} onBlur={() => setTimeout(() => setOuvert(false), 150)} onKeyDown={clavier} />
            {univers === 'alimentation' && ouvert && suggestions.length > 0 && (
              <div className="suggestions">
                {suggestions.map((p, k) => (
                  <button type="button" key={p.id} className={k === sel ? 'actif' : ''}
                          onMouseDown={() => nav(`/produits/${p.id}`)}>
                    <Icone nom={iconeProduit(p.nom)} taille={17} />{p.nom}
                  </button>
                ))}
              </div>
            )}
          </form>
          <div className="actions-entete">
            {utilisateur ? (
              <>
                <Link to="/alertes" className="bouton-icone" title="Alertes"><Cloche />{nonLues > 0 && <span className="pastille-compteur">{nonLues}</span>}<span className="texte">Alertes</span></Link>
                <span className="sep" />
                <button className="bouton-icone" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={deconnexion} title="Se déconnecter">
                  <Utilisateur /><span className="texte">{utilisateur.username}</span>
                </button>
              </>
            ) : (
              <Link to="/connexion" className="bouton-icone"><Utilisateur /><span className="texte">S'inscrire / Se connecter</span></Link>
            )}
            <span className="sep" />
            <Link to="/panier" className="bouton-icone"><Chariot />{nbPanier > 0 && <span className="pastille-compteur" key={nbPanier}>{nbPanier}</span>}<span className="texte">Panier</span></Link>
          </div>
        </div>
        <div className="conteneur">
          <div className="ligne-univers">
            <SelecteurUnivers actif={univers} />
            <nav className="pastilles" aria-label="Catégories" key={univers}>
              <Link to={u.chemin} className={`pastille ${aucunActif ? 'active' : ''}`}>Tout <Chevron width={14} height={14} /></Link>
              {pastilles.map((p) => (
                <Link key={p.cle} to={p.lien} className={`pastille ${p.actif ? 'active' : ''}`}>
                  <Icone nom={p.icone} taille={15} />{p.libelle}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>
    </>
  )
}
