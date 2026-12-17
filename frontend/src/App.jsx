import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Entete from './composants/Entete'
import PiedDePage from './composants/PiedDePage'
import NavMobile from './composants/NavMobile'
import { useApp } from './contexte'
import Accueil from './pages/Accueil'

// Les pages secondaires sont chargées à la demande : premier affichage plus léger sur mobile.
const Recherche = lazy(() => import('./pages/Recherche'))
const Produit = lazy(() => import('./pages/Produit'))
const Panier = lazy(() => import('./pages/Panier'))
const Alertes = lazy(() => import('./pages/Alertes'))
const Connexion = lazy(() => import('./pages/Connexion'))
const Inscription = lazy(() => import('./pages/Inscription'))
const EspaceCommercant = lazy(() => import('./pages/EspaceCommercant'))

export default function App() {
  const { toast } = useApp()
  const { pathname } = useLocation()
  // accolades obligatoires : dans les navigateurs récents, scrollTo renvoie une promesse,
  // que React prendrait pour une fonction de nettoyage (page blanche « destroy is not a function »)
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  return (
    <>
      <Entete />
      <main className="conteneur" key={pathname}>
        <Suspense fallback={<div className="squelette" style={{ height: 300, marginTop: 30 }} />}>
          <Routes>
            <Route path="/" element={<Accueil />} />
            <Route path="/recherche" element={<Recherche />} />
            <Route path="/produits/:id" element={<Produit />} />
            <Route path="/panier" element={<Panier />} />
            <Route path="/alertes" element={<Alertes />} />
            <Route path="/connexion" element={<Connexion />} />
            <Route path="/inscription" element={<Inscription />} />
            <Route path="/commercant" element={<EspaceCommercant />} />
            <Route path="*" element={<div className="vide"><span className="grand">🧭</span>Page introuvable.</div>} />
          </Routes>
        </Suspense>
      </main>
      <PiedDePage />
      <NavMobile />
      {toast && <div key={toast.id} className={`toast ${toast.type === 'erreur' ? 'erreur-t' : ''}`}>{toast.message}</div>}
    </>
  )
}
