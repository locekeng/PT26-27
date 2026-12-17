import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Entete from './composants/Entete'
import PiedDePage from './composants/PiedDePage'
import NavMobile from './composants/NavMobile'
import { useApp } from './contexte'
import Accueil from './pages/Accueil'
import Vide from './composants/Vide'
import { universDe } from './univers'

// Les pages secondaires sont chargées à la demande : premier affichage plus léger sur mobile.
const Recherche = lazy(() => import('./pages/Recherche'))
const Produit = lazy(() => import('./pages/Produit'))
const Panier = lazy(() => import('./pages/Panier'))
const Alertes = lazy(() => import('./pages/Alertes'))
const Connexion = lazy(() => import('./pages/Connexion'))
const Inscription = lazy(() => import('./pages/Inscription'))
const EspaceCommercant = lazy(() => import('./pages/EspaceCommercant'))
const Locations = lazy(() => import('./pages/Locations'))
const Annonce = lazy(() => import('./pages/Annonce'))
const PublierAnnonce = lazy(() => import('./pages/PublierAnnonce'))
const Lieux = lazy(() => import('./pages/Lieux'))
const Lieu = lazy(() => import('./pages/Lieu'))
const AjouterLieu = lazy(() => import('./pages/AjouterLieu'))

export default function App() {
  const { toast } = useApp()
  const { pathname } = useLocation()
  // accolades obligatoires : dans les navigateurs récents, scrollTo renvoie une promesse,
  // que React prendrait pour une fonction de nettoyage (page blanche « destroy is not a function »)
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  // Chaque univers a sa palette : styles.css lit cet attribut et fait glisser les couleurs.
  const univers = universDe(pathname)
  useEffect(() => { document.documentElement.dataset.univers = univers }, [univers])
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
            <Route path="/locations" element={<Locations />} />
            <Route path="/locations/publier" element={<PublierAnnonce />} />
            <Route path="/locations/:id" element={<Annonce />} />
            <Route path="/coins-sympas" element={<Lieux />} />
            <Route path="/coins-sympas/ajouter" element={<AjouterLieu />} />
            <Route path="/coins-sympas/:id" element={<Lieu />} />
            <Route path="*" element={<Vide icone="boussole" titre="Page introuvable">Cette adresse ne mène nulle part. Revenez à l'accueil pour reprendre la recherche.</Vide>} />
          </Routes>
        </Suspense>
      </main>
      <PiedDePage />
      <NavMobile />
      {toast && <div key={toast.id} className={`toast ${toast.type === 'erreur' ? 'erreur-t' : ''}`}>{toast.message}</div>}
    </>
  )
}
