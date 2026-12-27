import { useEffect, useLayoutEffect, useRef } from 'react'

export interface ActionMenu {
  nom: string
  touche?: string
  faire: () => void
}

/** Petit menu ouvert par le clic droit (décision D90). */
export function MenuContextuel(props: { x: number; y: number; actions: ActionMenu[]; fermer: () => void }) {
  const { x, y, actions, fermer } = props
  const menu = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const m = menu.current!
    m.style.left = `${Math.min(x, window.innerWidth - m.offsetWidth - 8)}px`
    m.style.top = `${Math.min(y, window.innerHeight - m.offsetHeight - 8)}px`
    m.querySelector('button')?.focus()
  }, [x, y])

  useEffect(() => {
    const dehors = (e: globalThis.PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) fermer()
    }
    window.addEventListener('pointerdown', dehors, true)
    return () => window.removeEventListener('pointerdown', dehors, true)
  }, [fermer])

  return (
    <div
      ref={menu}
      className="menu-contextuel"
      role="menu"
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        const boutons = [...menu.current!.querySelectorAll('button')]
        const rang = boutons.indexOf(document.activeElement as HTMLButtonElement)
        const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key]
        if (pas) boutons[(rang + pas + boutons.length) % boutons.length]!.focus()
        else if (e.key === 'Escape') fermer()
        else return
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {actions.map((a) => (
        <button
          key={a.nom}
          role="menuitem"
          onClick={() => {
            fermer()
            a.faire()
          }}
        >
          {a.nom}
          {a.touche && <kbd>{a.touche}</kbd>}
        </button>
      ))}
    </div>
  )
}
