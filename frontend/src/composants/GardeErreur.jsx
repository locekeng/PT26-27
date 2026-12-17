import { Component } from 'react'

// Évite la page blanche : en cas d'erreur d'affichage, montre un message et l'erreur.
export default class GardeErreur extends Component {
  state = { erreur: null }
  static getDerivedStateFromError(erreur) { return { erreur } }
  componentDidCatch(erreur, info) { console.error(erreur, info.componentStack) }
  render() {
    if (!this.state.erreur) return this.props.children
    return (
      <div style={{ maxWidth: 560, margin: '80px auto', padding: 24, fontFamily: 'system-ui', textAlign: 'center' }}>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#B4572F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>
        <h2>Un problème est survenu</h2>
        <p>Rechargez la page. Si le problème continue, transmettez ce message à l'équipe :</p>
        <pre style={{ background: '#F5F5F5', padding: 12, borderRadius: 8, whiteSpace: 'pre-wrap', textAlign: 'left' }}>{String(this.state.erreur)}</pre>
        <button onClick={() => location.reload()} style={{ padding: '10px 18px', borderRadius: 10, border: 0, background: 'var(--p-600, #008ECC)', color: '#fff' }}>Recharger</button>
      </div>
    )
  }
}
