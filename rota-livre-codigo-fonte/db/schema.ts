import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const reports = pgTable('reports', {
  id: serial().primaryKey(),
  category: text().notNull(),
  condition: text().notNull(),
  title: text().notNull(),
  description: text().notNull().default(''),
  address: text().notNull().default(''),
  lat: doublePrecision().notNull(),
  lng: doublePrecision().notNull(),
  confirmations: integer().notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export type Report = typeof reports.$inferSelect
