import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icone from './Icones'

const DIAPOS = [
  { sur: 'Marchés, boutiques et supermarchés de Bertoua', titre: 'LE BON PRIX, PRÈS DE CHEZ VOUS.',
    texte: 'Comparez les offres en tenant compte du trajet.', bouton: 'Chercher un produit', lien: '/recherche?q=riz',
    illus: 'marche' },
  { sur: 'Panier optimal', titre: 'TOUTES VOS COURSES, AU MEILLEUR COÛT.',
    texte: 'Une seule boutique ou plusieurs : on calcule pour vous.', bouton: 'Composer mon panier', lien: '/panier',
    illus: 'chariot' },
  { sur: 'Alertes de prix', titre: 'SOYEZ PRÉVENU QUAND ÇA BAISSE.',
    texte: 'Fixez votre prix, l\u2019application vous avertit.', bouton: 'Créer une alerte', lien: '/alertes',
    illus: 'cloche' },
]

export default function Carrousel() {
  const [i, setI] = useState(0)
  const [pause, setPause] = useState(false)
  const nav = useNavigate()
  useEffect(() => {
    if (pause) return
    const t = setInterval(() => setI((x) => (x + 1) % DIAPOS.length), 5500)
    return () => clearInterval(t)
  }, [pause])
  const aller = (d) => setI((x) => (x + d + DIAPOS.length) % DIAPOS.length)
  return (
    <div className="carrousel-cadre" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
    <div className="carrousel" aria-roledescription="carrousel">
      {DIAPOS.map((d, k) => (
        <div key={k} className={`diapo ${k === i ? 'active' : ''}`} aria-hidden={k !== i}>
          <div>
            <div className="sur-titre">{d.sur}</div>
            <h2>{d.titre}</h2>
            <p>{d.texte}</p>
            <button className="bouton clair" onClick={() => nav(d.lien)} tabIndex={k === i ? 0 : -1}>{d.bouton} <Icone nom="fleche" taille={16} /></button>
          </div>
          <div className="illustration-svg" aria-hidden><span className="anneau" /><span className="disque-int"><Icone nom={d.illus} taille={72} strokeWidth={1.3} /></span></div>
        </div>
      ))}
      <div className="points">
        {DIAPOS.map((_, k) => <button key={k} className={k === i ? 'actif' : ''} onClick={() => setI(k)} aria-label={`Diapositive ${k + 1}`} />)}
      </div>
    </div>
      <button className="fleche g" onClick={() => aller(-1)} aria-label="Précédent"><Icone nom="flecheGauche" taille={20} /></button>
      <button className="fleche d" onClick={() => aller(1)} aria-label="Suivant"><Icone nom="fleche" taille={20} /></button>
    </div>
  )
}
