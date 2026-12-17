import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../contexte'

export default function Inscription() {
  const { connexion, quartiers, notifier } = useApp()
  const [f, setF] = useState({ username: '', password: '', role: 'consommateur', quartier: '', telephone: '' })
  const [erreur, setErreur] = useState('')
  const nav = useNavigate()
  const maj = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const envoyer = async (e) => {
    e.preventDefault(); setErreur('')
    try {
      await api('/auth/inscription/', { methode: 'POST', corps: { ...f, quartier: f.quartier || null } })
      await connexion(f.username, f.password)
      notifier('Compte créé, bienvenue !')
      nav(f.role === 'commercant' ? '/commercant' : '/')
    } catch (err) { setErreur(err.message) }
  }
  return (
    <form className="panneau formulaire-centre cascade" onSubmit={envoyer}>
      <h1 style={{ marginTop: 0 }}>Créer un compte</h1>
      {erreur && <div className="erreur">{erreur}</div>}
      <div className="pastilles" style={{ paddingTop: 0 }}>
        {[['consommateur', '🛍️ Je fais mes courses'], ['commercant', '🏪 Je suis commerçant']].map(([r, t]) => (
          <button type="button" key={r} className={`pastille ${f.role === r ? 'active' : ''}`} onClick={() => setF({ ...f, role: r })}>{t}</button>
        ))}
      </div>
      <div className="champ"><label>Identifiant</label><input required autoComplete="username" value={f.username} onChange={maj('username')} /></div>
      <div className="champ"><label>Mot de passe (8 caractères minimum)</label><input required type="password" minLength={8} autoComplete="new-password" value={f.password} onChange={maj('password')} /></div>
      <div className="champ"><label>Quartier</label>
        <select value={f.quartier} onChange={maj('quartier')}><option value="">—</option>{quartiers.map((q) => <option key={q.id} value={q.id}>{q.nom}</option>)}</select></div>
      <div className="champ"><label>Téléphone (facultatif)</label><input value={f.telephone} onChange={maj('telephone')} /></div>
      <button className="bouton" style={{ width: '100%' }}>Créer mon compte</button>
      <p className="lieu" style={{ textAlign: 'center' }}>Déjà inscrit ? <Link to="/connexion" style={{ color: 'var(--bleu-700)' }}>Se connecter</Link></p>
    </form>
  )
}
