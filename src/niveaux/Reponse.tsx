import { useEffect, useRef, type ReactNode } from 'react'

/** Réponse de la vérification, amenée à l'écran si le volet est trop long pour la montrer. */
export function Reponse({ a, children }: { a: unknown; children: ReactNode }) {
  const zone = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (a) zone.current?.scrollIntoView({ block: 'nearest' })
  }, [a])
  return (
    <div role="status" ref={zone}>
      {children}
    </div>
  )
}
