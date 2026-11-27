import { useMemo, useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  ArrowLeft,
  Check,
  MapPin,
  MousePointerClick,
  Plus,
  Search,
  ThumbsUp,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { AccessMap } from '@/components/access-map'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  CATEGORIES,
  CATEGORY_KEYS,
  CONDITIONS,
  CONDITION_KEYS,
  type CategoryKey,
  type ConditionKey,
  type ReportDTO,
} from '@/lib/categories'
import {
  confirmReport,
  createReport,
  listReports,
} from '@/lib/reports.functions'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/')({
  loader: () => listReports(),
  component: Home,
})

function Home() {
  const reports = Route.useLoaderData()
  const router = useRouter()

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<Set<CategoryKey>>(
    new Set(),
  )
  const [conditionFilter, setConditionFilter] = useState<Set<ConditionKey>>(
    new Set(),
  )
  const [query, setQuery] = useState('')
  const [placing, setPlacing] = useState(false)
  const [draft, setDraft] = useState<{ lat: number; lng: number } | null>(
    null,
  )
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map')
  const [confirmed, setConfirmed] = useState<Set<number>>(new Set())

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reports.filter(
      (r) =>
        (categoryFilter.size === 0 || categoryFilter.has(r.category)) &&
        (conditionFilter.size === 0 || conditionFilter.has(r.condition)) &&
        (!q ||
          r.title.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q)),
    )
  }, [reports, categoryFilter, conditionFilter, query])

  const stats = useMemo(() => {
    const counts = { acessivel: 0, parcial: 0, inacessivel: 0 }
    for (const r of reports) counts[r.condition]++
    const score = reports.length
      ? Math.round(
          ((counts.acessivel + counts.parcial * 0.5) / reports.length) * 100,
        )
      : 0
    return { ...counts, score }
  }, [reports])

  const selected = reports.find((r) => r.id === selectedId) ?? null

  function toggle<T>(set: Set<T>, value: T) {
    const next = new Set(set)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    return next
  }

  function startPlacing() {
    setSelectedId(null)
    setDraft(null)
    setPlacing(true)
    setMobileView('map')
  }

  function cancelPlacing() {
    setPlacing(false)
    setDraft(null)
  }

  async function handleConfirm(id: number) {
    if (confirmed.has(id)) return
    try {
      await confirmReport({ data: { id } })
      setConfirmed((s) => new Set(s).add(id))
      await router.invalidate()
      toast.success('Obrigado! Sua confirmação foi registrada.')
    } catch {
      toast.error('Não foi possível confirmar agora. Tente novamente.')
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-background">
      <Header onReport={startPlacing} />

      <div className="relative flex min-h-0 flex-1">
        {/* Side panel */}
        <aside
          className={cn(
            'flex w-full flex-col border-r bg-card md:w-[400px] md:shrink-0',
            mobileView === 'list' ? 'flex' : 'hidden md:flex',
          )}
          aria-label="Relatos de acessibilidade"
        >
          {selected ? (
            <ReportDetail
              report={selected}
              onBack={() => setSelectedId(null)}
              onConfirm={() => handleConfirm(selected.id)}
              alreadyConfirmed={confirmed.has(selected.id)}
            />
          ) : (
            <>
              <ScorePanel stats={stats} total={reports.length} />

              <div className="space-y-3 border-b px-5 py-4">
                <label className="relative block">
                  <span className="sr-only">Buscar por local ou título</span>
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar rua, local ou relato…"
                    className="h-11 w-full rounded-lg border bg-background pr-3 pl-9 text-[15px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                  />
                </label>

                <fieldset>
                  <legend className="mb-2 text-xs font-bold tracking-wider text-muted-foreground uppercase">
                    Condição
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {CONDITION_KEYS.map((key) => (
                      <Chip
                        key={key}
                        active={conditionFilter.has(key)}
                        onClick={() =>
                          setConditionFilter((s) => toggle(s, key))
                        }
                      >
                        <span
                          className="size-2.5 rounded-full"
                          style={{ background: CONDITIONS[key].color }}
                          aria-hidden
                        />
                        {CONDITIONS[key].label}
                      </Chip>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="mb-2 text-xs font-bold tracking-wider text-muted-foreground uppercase">
                    Tipo
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORY_KEYS.map((key) => {
                      const Icon = CATEGORIES[key].icon
                      return (
                        <Chip
                          key={key}
                          active={categoryFilter.has(key)}
                          onClick={() =>
                            setCategoryFilter((s) => toggle(s, key))
                          }
                        >
                          <Icon className="size-3.5" aria-hidden />
                          {CATEGORIES[key].label}
                        </Chip>
                      )
                    })}
                  </div>
                </fieldset>
              </div>

              <div className="flex items-center justify-between px-5 pt-4 pb-2 text-sm text-muted-foreground">
                <span aria-live="polite">
                  {filtered.length}{' '}
                  {filtered.length === 1 ? 'relato' : 'relatos'}
                </span>
                {(categoryFilter.size > 0 ||
                  conditionFilter.size > 0 ||
                  query) && (
                  <button
                    className="font-semibold text-foreground underline underline-offset-4"
                    onClick={() => {
                      setCategoryFilter(new Set())
                      setConditionFilter(new Set())
                      setQuery('')
                    }}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>

              <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-24 md:pb-4">
                {filtered.map((r) => (
                  <li key={r.id}>
                    <ReportRow
                      report={r}
                      onClick={() => {
                        setSelectedId(r.id)
                      }}
                    />
                  </li>
                ))}
                {filtered.length === 0 && (
                  <li className="px-3 py-10 text-center text-muted-foreground">
                    Nenhum relato com esses filtros.
                  </li>
                )}
              </ul>
            </>
          )}
        </aside>

        {/* Map */}
        <main
          className={cn(
            'relative min-w-0 flex-1',
            mobileView === 'map' ? 'block' : 'hidden md:block',
          )}
        >
          <AccessMap
            reports={filtered}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id)
              setMobileView('list')
            }}
            placing={placing}
            draft={draft}
            onPlace={(pos) => setDraft(pos)}
          />

          <Legend />

          {placing && !draft && (
            <div className="absolute top-4 left-1/2 z-[500] flex -translate-x-1/2 items-center gap-3 rounded-full bg-[var(--ink)] py-2 pr-2 pl-4 text-sm font-semibold text-white shadow-xl">
              <MousePointerClick className="size-4 text-[var(--signal)]" />
              Toque no mapa onde está o ponto
              <button
                onClick={cancelPlacing}
                className="rounded-full bg-white/15 p-1.5 hover:bg-white/25"
                aria-label="Cancelar relato"
              >
                <X className="size-4" />
              </button>
            </div>
          )}
        </main>

        {/* Mobile switcher */}
        <div className="absolute bottom-5 left-1/2 z-[600] flex -translate-x-1/2 rounded-full border bg-card p-1 shadow-lg md:hidden">
          {(['map', 'list'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setMobileView(v)}
              className={cn(
                'rounded-full px-5 py-2 text-sm font-bold',
                mobileView === v
                  ? 'bg-[var(--ink)] text-white'
                  : 'text-muted-foreground',
              )}
              aria-pressed={mobileView === v}
            >
              {v === 'map' ? 'Mapa' : 'Lista'}
            </button>
          ))}
        </div>
      </div>

      <NewReportDialog
        position={draft}
        onClose={cancelPlacing}
        onCreated={async (report) => {
          setPlacing(false)
          setDraft(null)
          await router.invalidate()
          setSelectedId(report.id)
          setCategoryFilter(new Set())
          setConditionFilter(new Set())
          setQuery('')
          toast.success('Relato publicado no mapa!')
        }}
      />
    </div>
  )
}

function Header({ onReport }: { onReport: () => void }) {
  return (
    <header className="z-10 flex items-center justify-between gap-4 bg-[var(--ink)] px-4 py-3 text-white md:px-6">
      <div className="flex items-center gap-3">
        <div
          className="grid size-10 place-items-center rounded-xl bg-[var(--signal)] text-[var(--ink)]"
          aria-hidden
        >
          <MapPin className="size-5" strokeWidth={2.75} />
        </div>
        <div className="leading-tight">
          <h1 className="font-display text-xl font-bold tracking-tight">
            Rota Livre
          </h1>
          <p className="hidden text-sm text-white/70 sm:block">
            Mapa colaborativo da acessibilidade urbana
          </p>
        </div>
      </div>
      <Button
        onClick={onReport}
        className="h-11 rounded-full bg-[var(--signal)] px-5 text-base font-bold text-[var(--ink)] hover:bg-[var(--signal)]/90"
      >
        <Plus className="size-5" strokeWidth={3} />
        Relatar ponto
      </Button>
    </header>
  )
}

function ScorePanel({
  stats,
  total,
}: {
  stats: { acessivel: number; parcial: number; inacessivel: number; score: number }
  total: number
}) {
  return (
    <section className="border-b px-5 py-5" aria-label="Resumo da região">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
            Índice da região
          </p>
          <p className="font-display text-5xl leading-none font-bold tracking-tight">
            {stats.score}
            <span className="text-2xl text-muted-foreground">/100</span>
          </p>
        </div>
        <p className="pb-1 text-right text-sm text-muted-foreground">
          {total} pontos mapeados
          <br />
          Bela Vista · Consolação
        </p>
      </div>
      <div
        className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${stats.acessivel} acessíveis, ${stats.parcial} parciais, ${stats.inacessivel} barreiras`}
      >
        {CONDITION_KEYS.map((k) => (
          <div
            key={k}
            style={{
              width: `${total ? (stats[k] / total) * 100 : 0}%`,
              background: CONDITIONS[k].color,
            }}
          />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        {CONDITION_KEYS.map((k) => (
          <div key={k}>
            <dt className="text-muted-foreground">{CONDITIONS[k].label}</dt>
            <dd className="text-lg font-bold">{stats[k]}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors',
        active
          ? 'border-[var(--ink)] bg-[var(--ink)] text-white'
          : 'bg-background hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

function ConditionBadge({ condition }: { condition: ConditionKey }) {
  const c = CONDITIONS[condition]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
      style={{ background: c.color }}
    >
      {c.label}
    </span>
  )
}

function ReportRow({
  report,
  onClick,
}: {
  report: ReportDTO
  onClick: () => void
}) {
  const Icon = CATEGORIES[report.category].icon
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors hover:bg-muted focus-visible:bg-muted"
    >
      <span
        className="grid size-10 shrink-0 place-items-center rounded-full text-white"
        style={{ background: CONDITIONS[report.condition].color }}
        aria-hidden
      >
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{report.title}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {CATEGORIES[report.category].label} · {report.address || 'Sem endereço'}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1 pt-0.5 text-xs font-semibold text-muted-foreground">
        <ThumbsUp className="size-3.5" aria-hidden />
        {report.confirmations}
        <span className="sr-only">confirmações</span>
      </span>
    </button>
  )
}

function ReportDetail({
  report,
  onBack,
  onConfirm,
  alreadyConfirmed,
}: {
  report: ReportDTO
  onBack: () => void
  onConfirm: () => void
  alreadyConfirmed: boolean
}) {
  const Icon = CATEGORIES[report.category].icon
  const date = new Date(report.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="px-5 pt-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Todos os relatos
        </button>
      </div>
      <div
        className="mx-5 mt-4 rounded-2xl p-5 text-white"
        style={{ background: CONDITIONS[report.condition].color }}
      >
        <Icon className="size-8" aria-hidden />
        <p className="mt-6 text-sm font-semibold text-white/85">
          {CATEGORIES[report.category].label}
        </p>
        <h2 className="font-display text-2xl leading-tight font-bold">
          {report.title}
        </h2>
      </div>
      <div className="space-y-5 px-5 py-5">
        <div className="flex flex-wrap items-center gap-2">
          <ConditionBadge condition={report.condition} />
          <span className="text-sm text-muted-foreground">
            Relatado em {date}
          </span>
        </div>
        {report.address && (
          <p className="flex items-start gap-2 font-semibold">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            {report.address}
          </p>
        )}
        {report.description && (
          <p className="text-[15px] leading-relaxed">{report.description}</p>
        )}
        <div className="rounded-xl border p-4">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">
              {report.confirmations}{' '}
              {report.confirmations === 1 ? 'pessoa confirmou' : 'pessoas confirmaram'}
            </strong>{' '}
            esta informação.
          </p>
          <Button
            onClick={onConfirm}
            disabled={alreadyConfirmed}
            className="mt-3 h-11 w-full rounded-full bg-[var(--ink)] text-base font-bold text-white hover:bg-[var(--ink)]/90"
          >
            {alreadyConfirmed ? (
              <>
                <Check className="size-5" /> Confirmado
              </>
            ) : (
              <>
                <ThumbsUp className="size-5" /> Também vi isso
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Legend() {
  return (
    <div className="absolute bottom-6 left-4 z-[500] hidden rounded-xl border bg-card/95 p-3 text-sm shadow-lg backdrop-blur md:block">
      <p className="mb-1.5 text-xs font-bold tracking-wider text-muted-foreground uppercase">
        Legenda
      </p>
      <ul className="space-y-1">
        {CONDITION_KEYS.map((k) => (
          <li key={k} className="flex items-center gap-2 font-semibold">
            <span
              className="size-3 rounded-full"
              style={{ background: CONDITIONS[k].color }}
              aria-hidden
            />
            {CONDITIONS[k].label}
          </li>
        ))}
      </ul>
    </div>
  )
}

function NewReportDialog({
  position,
  onClose,
  onCreated,
}: {
  position: { lat: number; lng: number } | null
  onClose: () => void
  onCreated: (report: ReportDTO) => Promise<void>
}) {
  const [category, setCategory] = useState<CategoryKey>('rampa')
  const [condition, setCondition] = useState<ConditionKey>('inacessivel')
  const [title, setTitle] = useState('')
  const [address, setAddress] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setCategory('rampa')
    setCondition('inacessivel')
    setTitle('')
    setAddress('')
    setDescription('')
    setError(null)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!position) return
    if (title.trim().length < 3) {
      setError('Dê um título curto ao relato (mínimo 3 letras).')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const report = await createReport({
        data: { category, condition, title, address, description, ...position },
      })
      reset()
      await onCreated(report)
    } catch {
      setError('Não foi possível salvar o relato. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  const fieldClass =
    'w-full rounded-lg border bg-background px-3 text-[15px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring'

  return (
    <Dialog
      open={position !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              Novo relato
            </DialogTitle>
            <DialogDescription>
              Conte o que você encontrou neste ponto. Seu relato ajuda outras
              pessoas a planejar o trajeto.
            </DialogDescription>
          </DialogHeader>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">Como está o local?</legend>
            <div className="grid grid-cols-3 gap-2">
              {CONDITION_KEYS.map((k) => (
                <label
                  key={k}
                  className={cn(
                    'flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 p-3 text-sm font-bold transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring',
                    condition === k ? 'text-white' : 'hover:bg-muted',
                  )}
                  style={
                    condition === k
                      ? { background: CONDITIONS[k].color, borderColor: CONDITIONS[k].color }
                      : undefined
                  }
                >
                  <input
                    type="radio"
                    name="condition"
                    value={k}
                    checked={condition === k}
                    onChange={() => setCondition(k)}
                    className="sr-only"
                  />
                  {CONDITIONS[k].label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">Tipo</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CATEGORY_KEYS.map((k) => {
                const Icon = CATEGORIES[k].icon
                return (
                  <label
                    key={k}
                    className={cn(
                      'flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 p-2.5 text-center text-xs font-semibold transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring',
                      category === k
                        ? 'border-[var(--ink)] bg-[var(--ink)] text-white'
                        : 'hover:bg-muted',
                    )}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={k}
                      checked={category === k}
                      onChange={() => setCategory(k)}
                      className="sr-only"
                    />
                    <Icon className="size-5" aria-hidden />
                    {CATEGORIES[k].label}
                  </label>
                )
              })}
            </div>
          </fieldset>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">Título</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Rampa bloqueada por carro"
              maxLength={120}
              required
              className={cn(fieldClass, 'h-11')}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">
              Endereço ou referência{' '}
              <span className="font-normal text-muted-foreground">(opcional)</span>
            </span>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex.: R. Augusta, 1200"
              maxLength={200}
              className={cn(fieldClass, 'h-11')}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold">
              Detalhes{' '}
              <span className="font-normal text-muted-foreground">(opcional)</span>
            </span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Descreva a situação, horário, largura da passagem…"
              className={cn(fieldClass, 'py-2')}
            />
          </label>

          {error && (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="h-11 rounded-full">
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="h-11 rounded-full bg-[var(--ink)] px-6 font-bold text-white hover:bg-[var(--ink)]/90"
            >
              {submitting ? 'Publicando…' : 'Publicar relato'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
