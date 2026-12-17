import { fcfa } from '../api'

// Courbe SVG légère (aucune bibliothèque) : prix minimum par jour + ligne du prix repère.
export default function Courbe({ serie, repere, hauteur = 220 }) {
  if (!serie?.length) return <div className="vide"><span className="grand">📉</span>Pas encore d'historique sur cette période.</div>
  const L = 640, H = hauteur, m = { g: 56, d: 12, h: 14, b: 28 }
  const vals = serie.flatMap((s) => [s.prix_min, s.prix_max]).concat(repere ? [repere] : [])
  let min = Math.min(...vals), max = Math.max(...vals)
  if (min === max) { min *= 0.9; max *= 1.1 }
  const x = (i) => m.g + (serie.length === 1 ? (L - m.g - m.d) / 2 : (i * (L - m.g - m.d)) / (serie.length - 1))
  const y = (v) => m.h + ((max - v) * (H - m.h - m.b)) / (max - min)
  const ligne = serie.map((s, i) => `${i ? 'L' : 'M'}${x(i)},${y(s.prix_min)}`).join(' ')
  const zone = `${ligne} L${x(serie.length - 1)},${H - m.b} L${x(0)},${H - m.b} Z`
  const graduations = [min, (min + max) / 2, max]
  const jour = (j) => new Date(j).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
  return (
    <svg className="courbe" viewBox={`0 0 ${L} ${H}`} width="100%" role="img" aria-label="Évolution du prix minimum">
      <defs>
        <linearGradient id="degrade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#008ECC" stopOpacity=".28" /><stop offset="1" stopColor="#008ECC" stopOpacity="0" />
        </linearGradient>
      </defs>
      {graduations.map((g) => (
        <g key={g}><line x1={m.g} x2={L - m.d} y1={y(g)} y2={y(g)} stroke="#EDEDED" />
          <text x={m.g - 6} y={y(g) + 4} textAnchor="end">{Math.round(g).toLocaleString('fr-FR')}</text></g>
      ))}
      <path className="zone" d={zone} />
      <path className="ligne" d={ligne} pathLength="2000" />
      {repere && <><line className="repere" x1={m.g} x2={L - m.d} y1={y(repere)} y2={y(repere)} />
        <text x={L - m.d} y={y(repere) - 5} textAnchor="end" style={{ fill: '#c27a00' }}>repère {fcfa(repere)}</text></>}
      {serie.map((s, i) => <circle key={s.jour} cx={x(i)} cy={y(s.prix_min)} r="3.5" fill="#fff" stroke="#008ECC" strokeWidth="2"><title>{jour(s.jour)} : {fcfa(s.prix_min)} ({s.n} relevé{s.n > 1 ? 's' : ''})</title></circle>)}
      {serie.filter((_, i) => i % Math.ceil(serie.length / 6) === 0).map((s) => (
        <text key={s.jour} x={x(serie.indexOf(s))} y={H - 8} textAnchor="middle">{jour(s.jour)}</text>
      ))}
    </svg>
  )
}
