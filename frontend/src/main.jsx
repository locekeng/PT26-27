import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import GardeErreur from './composants/GardeErreur'
import { Fournisseur } from './contexte'
import 'leaflet/dist/leaflet.css'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GardeErreur>
      <BrowserRouter>
        <Fournisseur>
          <App />
        </Fournisseur>
      </BrowserRouter>
    </GardeErreur>
  </StrictMode>,
)
