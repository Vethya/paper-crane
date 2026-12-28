import { atom } from 'jotai'
import type { AutoSaveStatus } from '@/lib/autoSaver'

export type SaveState = AutoSaveStatus

// The parts of a resume that save separately.
export type SaverName = 'content' | 'tags' | 'title'

export const saverStatesAtom = atom<Record<SaverName, SaveState>>({
  content: 'idle',
  tags: 'idle',
  title: 'idle'
})

const PRIORITY: SaveState[] = ['error', 'saving', 'pending', 'saved']

// What the save icon shows. One saver finishing must not hide that another
// one failed or is still saving.
export const saveStateAtom = atom<SaveState>((get) => {
  const states = Object.values(get(saverStatesAtom))
  return PRIORITY.find((state) => states.includes(state)) ?? 'idle'
})
