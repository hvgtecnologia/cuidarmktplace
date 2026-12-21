'use client'

import { useState, useEffect, useCallback, useTransition } from 'react'
import Link from 'next/link'
import { searchCaregiversAction } from '@/server/actions/caregiver.actions'
import { InviteDialog, type ElderlyOption } from '@/components/matches/InviteDialog'
import {
  CARE_TAGS,
  CAREGIVER_LEVELS,
  SERVICE_MODALITIES,
  PROFESSIONAL_SERVICES,
} from '@/constants/care-tags'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Icons } from '@/components/icons'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { CaregiverSearchFilters } from '@/server/validations/search'

type CaregiverResult = {
  id: string
  user_id: string
  bio: string
  level: 'companion' | 'basic' | 'technical' | 'nurse'
  years_experience: number
  specialties: string[]
  certifications?: string[]
  coren_number?: string | null
  hourly_rate: number
  half_day_rate?: number | null
  day_shift_rate?: number | null
  night_shift_rate?: number | null
  overnight_rate?: number | null
  full_24h_rate?: number | null
  monthly_rate?: number | null
  offered_modalities?: string[]
  city: string
  neighborhood: string
  available_shifts: string[]
  rating_average: number
  rating_count: number
  jobs_completed?: number
  services?: string[]
  vehicle_model?: string | null
  vehicle_year?: number | null
  vehicle_accessible?: boolean
  driver_license_category?: string | null
  trip_rate?: number | null
  service_radius_km?: number | null
  is_pro?: boolean
  is_featured?: boolean
  verification_status?: string
  profiles: { full_name: string; avatar_url: string | null } | null
}

const DEFAULT_FILTERS: CaregiverSearchFilters = {
  service: '',
  accessibleVehicle: false,
  specialty: '',
  shift: '',
  level: '',
  modality: '',
  city: '',
  maxPrice: undefined,
  sortBy: 'rating_desc',
}

const LEVEL_LABEL: Record<string, string> = {
  companion: 'Acompanhante',
  basic: 'Cuidador Básico',
  technical: 'Téc. Enfermagem',
  nurse: 'Enfermeiro(a)',
}


function formatBRL(value: number | null | undefined) {
  if (!value) return null
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function CaregiverList({
  elderly,
  initialFilters,
}: {
  elderly: ElderlyOption[]
  /** Vem da barra de busca da tela de entrada, via query string. */
  initialFilters?: Partial<CaregiverSearchFilters>
}) {
  const [caregivers, setCaregivers] = useState<CaregiverResult[]>([])
  const [filters, setFilters] = useState<CaregiverSearchFilters>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  })
  const [isPending, startTransition] = useTransition()
  const [isInitialLoad, setIsInitialLoad] = useState(true)

  const fetchCaregivers = useCallback((currentFilters: CaregiverSearchFilters) => {
    startTransition(async () => {
      const response = await searchCaregiversAction(currentFilters)
      if (response.success) {
        setCaregivers(response.data as unknown as CaregiverResult[])
      } else {
        toast.error('Erro ao buscar cuidadores: ' + response.error)
      }
      setIsInitialLoad(false)
    })
  }, [])

  useEffect(() => {
    fetchCaregivers(filters)
  }, [filters, fetchCaregivers])

  const handle = (
    key: keyof CaregiverSearchFilters,
    value: string | number | boolean | null | undefined
  ) => {
    setFilters((prev) => {
      // Booleano (veículo adaptado) não passa pela normalização de "vazio".
      if (typeof value === 'boolean') return { ...prev, [key]: value }

      const normalized =
        value == null || value === 'all' || value === ''
          ? (key === 'maxPrice' ? undefined : '')
          : value

      const next = { ...prev, [key]: normalized }
      // Trocar de função zera o filtro de veículo, que só vale para transporte.
      if (key === 'service' && normalized !== 'driving') next.accessibleVehicle = false
      return next
    })
  }

  const activeFilters = [filters.service, filters.specialty, filters.shift, filters.level, filters.modality, filters.city, filters.maxPrice]
    .filter((v) => v !== '' && v !== undefined && v !== null).length
    + (filters.accessibleVehicle ? 1 : 0)

  const filteringDrivers = filters.service === 'driving'

  return (
    <div className="space-y-6">
      {/* Função desejada — primeira decisão da família, por isso fora dos selects */}
      <div className="bg-card border border-border rounded-2xl p-4 sm:p-5">
        <div className="label-micro mb-3">O que você precisa?</div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={!filters.service}
            onClick={() => handle('service', 'all')}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              !filters.service
                ? 'border-accent bg-accent text-accent-foreground'
                : 'border-border bg-card hover:border-accent/40'
            }`}
          >
            Tudo
          </button>
          {PROFESSIONAL_SERVICES.map((service) => (
            <button
              key={service.value}
              type="button"
              aria-pressed={filters.service === service.value}
              onClick={() => handle('service', service.value)}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                filters.service === service.value
                  ? 'border-accent bg-accent text-accent-foreground'
                  : 'border-border bg-card hover:border-accent/40'
              }`}
            >
              {service.label}
            </button>
          ))}
        </div>

        {/* Só aparece quando faz sentido: filtrar veículo adaptado sem procurar
            transporte não quer dizer nada. */}
        {filteringDrivers && (
          <label className="mt-3 flex items-center gap-2 text-sm cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={Boolean(filters.accessibleVehicle)}
              onChange={(e) => handle('accessibleVehicle', e.target.checked)}
              className="w-4 h-4 rounded border-input accent-[hsl(var(--primary))]"
            />
            Somente veículos adaptados para cadeirante
          </label>
        )}
      </div>

      {/* Filter bar */}
      <div className="bg-card border border-border rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4">
          <FilterBlock label="Tipo profissional" icon="stethoscope">
            <Select value={filters.level || 'all'} onValueChange={(v) => handle('level', v)}>
              <SelectTrigger className="bg-background h-10"><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os níveis</SelectItem>
                {CAREGIVER_LEVELS.map((l) => (
                  <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterBlock>
          <FilterBlock label="Modalidade" icon="clock">
            <Select value={filters.modality || 'all'} onValueChange={(v) => handle('modality', v)}>
              <SelectTrigger className="bg-background h-10"><SelectValue placeholder="Qualquer" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Qualquer modalidade</SelectItem>
                {SERVICE_MODALITIES.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterBlock>
          <FilterBlock label="Especialidade" icon="sparkles">
            <Select value={filters.specialty || 'all'} onValueChange={(v) => handle('specialty', v)}>
              <SelectTrigger className="bg-background h-10"><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as especialidades</SelectItem>
                {CARE_TAGS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterBlock>
          <FilterBlock label="Cidade" icon="pin">
            <Input
              value={filters.city || ''}
              onChange={(e) => handle('city', e.target.value)}
              placeholder="Ex: São Paulo"
              className="bg-background h-10"
            />
          </FilterBlock>
          <FilterBlock label="Ordenar por" icon="star">
            <Select value={filters.sortBy} onValueChange={(v) => handle('sortBy', v as CaregiverSearchFilters['sortBy'])}>
              <SelectTrigger className="bg-background h-10"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="rating_desc">Melhor avaliados</SelectItem>
                <SelectItem value="price_asc">Menor preço</SelectItem>
                <SelectItem value="price_desc">Maior preço</SelectItem>
              </SelectContent>
            </Select>
          </FilterBlock>
        </div>

        {(activeFilters > 0 || !isInitialLoad) && (
          <div className="mt-4 pt-4 border-t border-border/60 flex items-center justify-between text-sm">
            <div className="text-muted-foreground">
              {isPending ? (
                <span className="inline-flex items-center gap-2"><Icons.spinner className="w-4 h-4 animate-spin" /> Buscando…</span>
              ) : (
                <span><strong className="text-foreground">{caregivers.length}</strong> cuidador{caregivers.length === 1 ? '' : 'es'} encontrado{caregivers.length === 1 ? '' : 's'}</span>
              )}
            </div>
            {activeFilters > 0 && (
              <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className="text-primary font-medium hover:underline">
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {isInitialLoad ? (
        <SkeletonGrid />
      ) : caregivers.length === 0 ? (
        <EmptyState />
      ) : (
        <div className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 transition-opacity', isPending && 'opacity-60')}>
          {caregivers.map((cg) => <CaregiverCard key={cg.id} cg={cg} elderly={elderly} />)}
        </div>
      )}
    </div>
  )
}

function FilterBlock({ label, icon, children }: { label: string; icon: keyof typeof Icons; children: React.ReactNode }) {
  const Icon = Icons[icon]
  return (
    <div>
      <label className="label-micro mb-2 flex items-center gap-1.5">
        <Icon className="w-3 h-3" /> {label}
      </label>
      {children}
    </div>
  )
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-card border border-border rounded-2xl overflow-hidden">
          <Skeleton className="h-32 w-full rounded-none" />
          <div className="p-4 space-y-2.5">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex gap-1.5 pt-1">
              <Skeleton className="h-5 w-16 rounded-md" />
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
            <div className="flex items-center justify-between pt-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="text-center py-20 bg-muted/50 rounded-2xl border border-dashed border-border">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary grid place-items-center mb-4">
        <Icons.search className="w-7 h-7" />
      </div>
      <h3 className="text-xl font-semibold mb-2">Nenhum cuidador encontrado</h3>
      <p className="text-muted-foreground max-w-md mx-auto">
        Ajuste os filtros ou volte mais tarde — novos profissionais entram diariamente na sua região.
      </p>
    </div>
  )
}

/**
 * Cartão de cuidador na busca — direção "Vitrine".
 *
 * Foto no topo, texto EMBAIXO dela (não por cima: sobre foto, nome e nota
 * ficam ilegíveis conforme a imagem muda). Preço e ação dividem o rodapé,
 * que é onde o olho termina de ler o cartão.
 */
function CaregiverCard({ cg, elderly }: { cg: CaregiverResult; elderly: ElderlyOption[] }) {
  const fullName = cg.profiles?.full_name || 'Cuidador'
  // "Vanessa R." — sobrenome abreviado, como no modelo.
  const parts = fullName.trim().split(/\s+/)
  const shortName =
    parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1].charAt(0)}.` : parts[0]

  const priceTiers = [
    { label: 'h', value: cg.hourly_rate, modality: 'hourly' },
    { label: 'dia', value: cg.day_shift_rate, modality: 'day_shift' },
    { label: 'noite', value: cg.night_shift_rate, modality: 'night_shift' },
    { label: 'noite', value: cg.overnight_rate, modality: 'overnight' },
    { label: '24h', value: cg.full_24h_rate, modality: 'full_24h' },
    { label: 'mês', value: cg.monthly_rate, modality: 'monthly' },
  ].filter((t) => t.value && t.value > 0)

  const primaryPrice = priceTiers[0]

  // No máximo três etiquetas: a partir daí o cartão vira lista e perde o
  // relance que é justamente a vantagem deste formato.
  const tags = [
    ...(cg.specialties ?? []).slice(0, 2).map(
      (s) => CARE_TAGS.find((t) => t.value === s)?.label || s
    ),
    ...(cg.vehicle_accessible ? ['Veículo adaptado'] : []),
    ...(cg.services?.includes('driving') ? ['Transporte'] : []),
  ].slice(0, 3)

  return (
    <article className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col hover:shadow-lifted transition-shadow duration-200">
      <div className="relative h-32 bg-muted">
        {cg.profiles?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cg.profiles.avatar_url} alt={fullName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full grid place-items-center bg-primary/10 text-primary text-3xl font-bold">
            {fullName.charAt(0).toUpperCase()}
          </div>
        )}
        {cg.verification_status === 'approved' && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-background/95 text-foreground text-[10.5px] font-bold px-2.5 py-1 rounded-full">
            <Icons.verified className="w-3 h-3 text-secondary" /> Verificado
          </span>
        )}
        {cg.is_featured && (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 bg-highlight/95 text-foreground text-[10.5px] font-bold px-2.5 py-1 rounded-full">
            <Icons.sparkles className="w-3 h-3" /> Destaque
          </span>
        )}
      </div>

      <div className="p-3.5 pt-3 flex flex-col flex-1">
        <h3 className="font-bold text-[15.5px] leading-tight truncate">{shortName}</h3>
        <p className="text-[13px] text-muted-foreground mt-0.5 truncate">
          {[LEVEL_LABEL[cg.level], cg.neighborhood || cg.city].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-2 text-[13px] font-bold inline-flex items-center gap-1">
          <Icons.star className="w-3.5 h-3.5 fill-highlight text-highlight" />
          {cg.rating_count > 0 ? (
            <>
              {cg.rating_average.toFixed(1).replace('.', ',')}
              <span className="font-medium text-muted-foreground">
                ({cg.rating_count} {cg.rating_count === 1 ? 'avaliação' : 'avaliações'})
              </span>
            </>
          ) : (
            <span className="font-medium text-muted-foreground">Novo na plataforma</span>
          )}
        </div>

        {tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span
                key={t}
                className="text-[11px] px-2 py-0.5 rounded-md bg-muted border border-border text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 pt-1 flex items-center justify-between gap-2">
          <Link href={`/caregiver/${cg.user_id}`} className="min-w-0 group/price">
            <span className="text-[17px] font-extrabold tracking-tight tabular group-hover/price:text-primary transition-colors">
              {/* Quem só dirige tem hourly_rate zerado: sem o trajeto aqui,
                  o cartão não mostraria valor nenhum. */}
              {primaryPrice
                ? formatBRL(primaryPrice.value)
                : cg.trip_rate
                  ? formatBRL(Number(cg.trip_rate))
                  : 'A combinar'}
              {primaryPrice ? (
                <span className="text-[11.5px] font-medium text-muted-foreground">
                  /{primaryPrice.label}
                </span>
              ) : cg.trip_rate ? (
                <span className="text-[11.5px] font-medium text-muted-foreground">/trajeto</span>
              ) : null}
            </span>
          </Link>

          <InviteDialog
            caregiverUserId={cg.user_id}
            caregiverName={fullName}
            elderly={elderly}
            trigger={(open) => (
              <Button size="sm" onClick={open} className="shrink-0 h-8 px-4 text-[12.5px] font-bold">
                Convidar
              </Button>
            )}
          />
        </div>
      </div>
    </article>
  )
}
