import { useEffect, useRef, useState } from 'react'

// Fait apparaître une section en douceur lorsqu'elle entre dans l'écran.
export default function Revele({ children, as: Balise = 'section', className = '', ...reste }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect() } },
                                         { threshold: 0.12 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return <Balise ref={ref} className={`revele ${visible ? 'visible' : ''} ${className}`} {...reste}>{children}</Balise>
}
