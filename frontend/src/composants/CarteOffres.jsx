import L from 'leaflet'
import { useEffect } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet'
import { fcfa } from '../api'

const CENTRE = [4.5785, 13.6846]   // Bertoua

function Cadrer({ points }) {
  const map = useMap()
  useEffect(() => {
    if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 15 })
  }, [points.map((p) => p.join()).join('|')]) // eslint-disable-line
  return null
}

export default function CarteOffres({ offres, position, choisie, onChoisir }) {
  const pts = offres.map((o) => [o.lat, o.lon]).concat(position ? [position] : [])
  return (
    <div className="carte-geo">
      <MapContainer center={CENTRE} zoom={14} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Cadrer points={pts} />
        {position && <CircleMarker center={position} radius={9} pathOptions={{ color: '#F29B05', fillOpacity: .9 }}><Popup>Votre quartier</Popup></CircleMarker>}
        {offres.map((o, k) => (
          <CircleMarker key={o.releve_id} center={[o.lat, o.lon]} radius={o.releve_id === choisie ? 12 : k === 0 ? 10 : 7}
            eventHandlers={{ click: () => onChoisir?.(o.releve_id) }}
            pathOptions={{ color: '#005a82', weight: 2, fillColor: k === 0 ? '#008ECC' : '#9ED6EE', fillOpacity: .9 }}>
            <Popup><b>{o.point_vente}</b><br />{fcfa(o.prix_unitaire)} · {o.quartier}</Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}
