import {
  Accessibility,
  Armchair,
  Bus,
  Construction,
  Footprints,
  type LucideIcon,
  ParkingSquare,
  TrafficCone,
  Volume2,
} from 'lucide-react'

export const CATEGORIES = {
  rampa: { label: 'Rampa', icon: Accessibility },
  calcada: { label: 'Calçada', icon: Footprints },
  piso_tatil: { label: 'Piso tátil', icon: Construction },
  semaforo_sonoro: { label: 'Semáforo sonoro', icon: Volume2 },
  banheiro: { label: 'Banheiro adaptado', icon: Armchair },
  transporte: { label: 'Transporte', icon: Bus },
  estacionamento: { label: 'Vaga PcD', icon: ParkingSquare },
  obstaculo: { label: 'Obstáculo', icon: TrafficCone },
} satisfies Record<string, { label: string; icon: LucideIcon }>

export type CategoryKey = keyof typeof CATEGORIES
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[]

export const CONDITIONS = {
  acessivel: { label: 'Acessível', color: '#0f9d6b', short: 'OK' },
  parcial: { label: 'Parcial', color: '#e0a100', short: '!' },
  inacessivel: { label: 'Barreira', color: '#d63b2f', short: '✕' },
} as const

export type ConditionKey = keyof typeof CONDITIONS
export const CONDITION_KEYS = Object.keys(CONDITIONS) as ConditionKey[]

export type ReportDTO = {
  id: number
  category: CategoryKey
  condition: ConditionKey
  title: string
  description: string
  address: string
  lat: number
  lng: number
  confirmations: number
  createdAt: string
}
