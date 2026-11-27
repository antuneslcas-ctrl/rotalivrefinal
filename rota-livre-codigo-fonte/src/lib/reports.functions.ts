import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  CATEGORY_KEYS,
  CONDITION_KEYS,
  type ReportDTO,
} from '@/lib/categories'

async function loadDb() {
  const [{ db }, { reports }] = await Promise.all([
    import('../../db/index'),
    import('../../db/schema'),
  ])
  return { db, reports }
}

function toDTO(row: {
  id: number
  category: string
  condition: string
  title: string
  description: string
  address: string
  lat: number
  lng: number
  confirmations: number
  createdAt: Date
}): ReportDTO {
  return {
    ...row,
    category: row.category as ReportDTO['category'],
    condition: row.condition as ReportDTO['condition'],
    createdAt: row.createdAt.toISOString(),
  }
}

export const listReports = createServerFn({ method: 'GET' }).handler(
  async () => {
    const { db, reports } = await loadDb()
    const { desc } = await import('drizzle-orm')
    const rows = await db.select().from(reports).orderBy(desc(reports.createdAt))
    return rows.map(toDTO)
  },
)

const reportInput = z.object({
  category: z.enum(CATEGORY_KEYS as [string, ...string[]]),
  condition: z.enum(CONDITION_KEYS as [string, ...string[]]),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).default(''),
  address: z.string().trim().max(200).default(''),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
})

export const createReport = createServerFn({ method: 'POST' })
  .validator(reportInput)
  .handler(async ({ data }) => {
    const { db, reports } = await loadDb()
    const [row] = await db.insert(reports).values(data).returning()
    return toDTO(row)
  })

export const confirmReport = createServerFn({ method: 'POST' })
  .validator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const { db, reports } = await loadDb()
    const { eq, sql } = await import('drizzle-orm')
    const [row] = await db
      .update(reports)
      .set({ confirmations: sql`${reports.confirmations} + 1` })
      .where(eq(reports.id, data.id))
      .returning()
    if (!row) throw new Error('Relato não encontrado')
    return toDTO(row)
  })
