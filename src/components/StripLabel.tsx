'use client'
import { createContext, useContext, useState, type ReactNode } from 'react'

// Shares the month label of the day at the strip's left edge with the top bar.
const Ctx = createContext<{ label: string | null; setLabel: (l: string) => void }>({ label: null, setLabel: () => {} })

export function StripLabelProvider({ children }: { children: ReactNode }) {
  const [label, setLabel] = useState<string | null>(null)
  return <Ctx.Provider value={{ label, setLabel }}>{children}</Ctx.Provider>
}

export const useStripLabel = () => useContext(Ctx)
