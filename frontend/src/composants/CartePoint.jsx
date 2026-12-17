import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { couleur } from './CarteOffres'

// Petite carte centrée sur un lieu ou une annonce (position exacte ou centre du quartier).
export default function CartePoint({ lat, lon, titre, approximatif = false, hauteur = 260 }) {
  if (lat == null || lon == null) return null
  return (
    <div className="carte-geo" style={{ height: hauteur }}>
      <MapContainer center={[lat, lon]} zoom={15} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <CircleMarker center={[lat, lon]} radius={approximatif ? 34 : 11}
          pathOptions={{ color: couleur('--p-700'), weight: 2, fillColor: couleur('--p-500'), fillOpacity: approximatif ? .25 : .9 }}>
          <Popup>{titre}{approximatif && <><br />Position approximative (quartier)</>}</Popup>
        </CircleMarker>
      </MapContainer>
    </div>
  )
}
