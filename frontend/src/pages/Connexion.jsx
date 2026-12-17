import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexte'

export default function Connexion() {
  const { connexion, notifier } = useApp()
  const [f, setF] = useState({ username: '', password: '' })
  const [erreur, setErreur] = useState('')
  const nav = useNavigate()
  const envoyer = async (e) => {
    e.preventDefault(); setErreur('')
    try {
      const u = await connexion(f.username, f.password)
      notifier(`Bienvenue, ${u.username} !`)
      nav(u.role === 'commercant' ? '/commercant' : '/')
    } catch { setErreur('Identifiant ou mot de passe incorrect.') }
  }
  return (
    <form className="panneau formulaire-centre cascade" onSubmit={envoyer}>
      <h1 style={{ marginTop: 0 }}>Connexion</h1>
      {erreur && <div className="erreur">{erreur}</div>}
      <div className="champ"><label>Identifiant</label><input required autoComplete="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></div>
      <div className="champ"><label>Mot de passe</label><input required type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
      <button className="bouton" style={{ width: '100%' }}>Se connecter</button>
      <p className="lieu" style={{ textAlign: 'center' }}>Pas encore de compte ? <Link to="/inscription" style={{ color: 'var(--bleu-700)' }}>Créer un compte</Link></p>
    </form>
  )
}
