import { requireUser } from '@/server/http/guards'
import * as caregiverRepo from '@/server/domain/caregivers/caregivers.repository'
import * as reviews_repo from '@/server/domain/reviews/reviews.repository'
import * as elderlyRepo from '@/server/domain/elderly/elderly.repository'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Icons, type IconKey } from '@/components/icons'
import { InvitePanel } from './InviteButton'
import {
  CAREGIVER_EXTRAS,
  CARE_TAGS,
  SCHEDULES,
  SERVICE_MODALITIES,
} from '@/constants/care-tags'

const DAYS_OF_WEEK = [
  { value: 'mon', label: 'Seg' },
  { value: 'tue', label: 'Ter' },
  { value: 'wed', label: 'Qua' },
  { value: 'thu', label: 'Qui' },
  { value: 'fri', label: 'Sex' },
  { value: 'sat', label: 'Sáb' },
  { value: 'sun', label: 'Dom' },
]

function formatBRL(value: number | null | undefined) {
  if (!value) return null
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

const LEVEL_LABEL: Record<string, string> = {
  companion: 'Acompanhante',
  basic: 'Cuidador Formação Básica',
  technical: 'Técnico de Enfermagem',
  nurse: 'Enfermeiro(a)',
}

export default async function PublicCaregiverProfile({ params }: { params: { id: string } }) {
  // Perfil PÚBLICO: a família precisa abrir antes de convidar, e o admin
  // acessa pela fila de verificação. Só exige sessão, não um role específico.
  const viewer = await requireUser()

  // params.id é o user_id vindo do link do card em CaregiverList
  const caregiver = await caregiverRepo.findFullPublicProfile(params.id)
  if (!caregiver) notFound()

  // A relação do Supabase vem como objeto ou array dependendo da FK
  const profile = Array.isArray(caregiver.profiles) ? caregiver.profiles[0] : caregiver.profiles
  if (!profile?.is_active) notFound()

  // View sem identidade: nota, comentário e data. Quem escreveu não vem.
  const reviews = await reviews_repo.findPublicByCaregiver(caregiver.user_id, 6)

  // Fichas da família, para escolher no convite. Cuidador/admin visitando o
  // perfil não têm nenhuma — e o botão de convite não serve a eles mesmo.
  const elderly =
    viewer.role === 'family'
      ? (await elderlyRepo.findByFamily(viewer.id)).map((e) => ({
          id: e.id as string,
          name: e.name as string,
          neighborhood: (e.neighborhood as string) ?? null,
          city: (e.city as string) ?? null,
        }))
      : []

  const firstName = profile.full_name?.split(' ')[0] || 'Cuidador'
  const levelLabel = LEVEL_LABEL[caregiver.level] || 'Cuidador'

  // Pricing tiers (only with values)
  const tiers = [
    { key: 'hourly_rate',      label: 'Hora avulsa',          per: '/hora',    val: caregiver.hourly_rate,       icon: 'clock' as IconKey },
    { key: 'half_day_rate',    label: 'Meio período (6h)',    per: '/turno',   val: caregiver.half_day_rate,     icon: 'sun' as IconKey },
    { key: 'day_shift_rate',   label: 'Plantão diurno (12h)', per: '/plantão', val: caregiver.day_shift_rate,    icon: 'sun' as IconKey },
    { key: 'night_shift_rate', label: 'Plantão noturno (12h)',per: '/plantão', val: caregiver.night_shift_rate,  icon: 'moon' as IconKey },
    { key: 'overnight_rate',   label: 'Pernoite',             per: '/noite',   val: caregiver.overnight_rate,    icon: 'moon' as IconKey },
    { key: 'full_24h_rate',    label: '24 horas',             per: '/dia',     val: caregiver.full_24h_rate,     icon: 'shield' as IconKey },
    { key: 'monthly_rate',     label: 'Mensalista 12x36',     per: '/mês',     val: caregiver.monthly_rate,      icon: 'calendar' as IconKey },
  ].filter((t) => t.val && t.val > 0)

  // Valor de chamada do cartão de contratação: o mais barato entre as
  // modalidades oferecidas, que é o que a pessoa usa para se situar.
  const cheapest = tiers.length > 0
    ? tiers.reduce((a, b) => (Number(a.val) <= Number(b.val) ? a : b))
    : null
  // Segunda linha do cartão: a modalidade seguinte mais barata, para a
  // pessoa entender que o valor de chamada não é o único.
  const secondTier = tiers.filter((t) => t !== cheapest)
    .sort((a, b) => Number(a.val) - Number(b.val))[0] ?? null

  // Ladrilhos de confiança ao lado da foto — ocupam a malha da "galeria"
  // mesmo tendo só um avatar, e são exatamente o que decide a contratação.
  const trustTiles = [
    caregiver.verification_status === 'approved'
      ? { icon: 'verified' as IconKey, label: 'Identidade verificada', hint: 'Documento conferido pela equipe' }
      : null,
    caregiver.coren_number
      ? { icon: 'shield' as IconKey, label: `COREN ${caregiver.coren_number}`, hint: 'Registro profissional ativo' }
      : null,
    caregiver.years_experience > 0
      ? { icon: 'graduation' as IconKey, label: `${caregiver.years_experience} anos de experiência`, hint: levelLabel }
      : null,
    caregiver.jobs_completed > 0
      ? { icon: 'heart' as IconKey, label: `${caregiver.jobs_completed} atendimentos`, hint: 'Concluídos pela plataforma' }
      : null,
  ].filter(Boolean).slice(0, 4) as { icon: IconKey; label: string; hint: string }[]

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/family/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <Icons.arrowRight className="w-4 h-4 rotate-180" /> Voltar à busca
          </Link>
          <Link href="/" className="flex items-center gap-2">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary text-primary-foreground">
              <Icons.logo className="w-5 h-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">Cuide<span className="text-primary">+</span></span>
          </Link>
        </div>
      </header>

      <div className="container pt-8 pb-20">
        {/* Título antes da imagem, como em vitrines de marketplace */}
        <div className="mb-5">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{profile.full_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Icons.star className="w-4 h-4 fill-highlight text-highlight" />
              {caregiver.rating_count > 0
                ? <>{caregiver.rating_average} <span className="font-normal text-muted-foreground">· {caregiver.rating_count} avaliações</span></>
                : <span className="font-normal text-muted-foreground">Novo na plataforma</span>}
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Icons.pin className="w-4 h-4" />
              {caregiver.neighborhood}, {caregiver.city}{caregiver.state ? `/${caregiver.state}` : ''}
            </span>
            <span className="text-muted-foreground">{levelLabel}</span>
            {caregiver.is_pro && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-bold">
                <Icons.sparkles className="w-3.5 h-3.5" /> Pro
              </span>
            )}
          </div>
        </div>

        {/* Galeria 2fr/1fr/1fr do modelo. Só existe um avatar por cuidador,
            então os dois quadros menores viram ladrilhos de confiança em vez
            de fotos falsas — é o dado que decide a contratação de qualquer
            forma, e inventar imagem num perfil de cuidado seria mentira. */}
        <div className="grid md:grid-cols-[2fr_1fr_1fr] gap-2 md:h-[210px] mb-6">
          <div className="relative aspect-[4/3] md:aspect-auto md:h-full rounded-xl overflow-hidden bg-muted">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full grid place-items-center bg-primary/10 text-primary text-6xl font-bold">
                {firstName.charAt(0).toUpperCase()}
              </div>
            )}
            {caregiver.verification_status === 'approved' && (
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/95 text-foreground text-[10.5px] font-bold">
                <Icons.verified className="w-3.5 h-3.5 text-secondary" /> Verificado
              </span>
            )}
          </div>

          {trustTiles.slice(0, 2).map((t) => {
            const Icon = Icons[t.icon]
            return (
              <div
                key={t.label}
                className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between md:h-full min-h-[110px] overflow-hidden"
              >
                <Icon className="w-5 h-5 text-primary" />
                <div>
                  <div className="text-sm font-bold leading-tight">{t.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 leading-snug">{t.hint}</div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10">
          <div className="space-y-10 min-w-0">
            {/* Sobre */}
            <section>
              <h2 className="text-2xl font-bold mb-3">Sobre {firstName}</h2>
              <p className="text-foreground/85 leading-relaxed whitespace-pre-wrap text-[15px]">
                {caregiver.bio || 'Este profissional ainda não escreveu uma descrição.'}
              </p>
            </section>

            {/* Valores */}
            {tiers.length > 0 && (
              <section className="border-t border-border pt-10">
                <h2 className="text-2xl font-bold mb-1">Modalidades e valores</h2>
                <p className="text-sm text-muted-foreground mb-5">Pagamento intermediado pela plataforma.</p>
                <div className="divide-y divide-border border-y border-border">
                  {tiers.map((t) => {
                    const Icon = Icons[t.icon]
                    return (
                      <div key={t.key} className="flex items-center justify-between gap-4 py-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                          <span className="font-medium truncate">{t.label}</span>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span className="text-lg font-bold tabular">{formatBRL(t.val)}</span>
                          <span className="text-sm text-muted-foreground ml-1">{t.per}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Especialidades */}
            {caregiver.specialties && caregiver.specialties.length > 0 && (
              <section className="border-t border-border pt-10">
                <h2 className="text-2xl font-bold mb-4">Especialidades</h2>
                <div className="flex flex-wrap gap-2">
                  {caregiver.specialties.map((s: string) => {
                    const tag = CARE_TAGS.find((t) => t.value === s)
                    return (
                      <Badge key={s} variant="outline" className="px-3.5 py-1.5 text-sm font-medium border-border bg-card">
                        {tag?.label || s}
                      </Badge>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Diferenciais — tarefas além do cuidado (reunião de 10/12) */}
            {caregiver.extras && caregiver.extras.length > 0 && (
              <section className="border-t border-border pt-10">
                <h2 className="text-2xl font-bold mb-1">Também faz</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Tarefas que este profissional topa fazer além do cuidado.
                </p>
                <div className="flex flex-wrap gap-2">
                  {caregiver.extras.map((e: string) => {
                    const tag = CAREGIVER_EXTRAS.find((t) => t.value === e)
                    return (
                      <Badge key={e} variant="outline" className="px-3.5 py-1.5 text-sm font-medium border-secondary/40 text-secondary bg-secondary/5">
                        {tag?.label || e}
                      </Badge>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Formação */}
            {caregiver.certifications && caregiver.certifications.length > 0 && (
              <section className="border-t border-border pt-10">
                <h2 className="text-2xl font-bold mb-4">Formação e certificações</h2>
                <ul className="space-y-3">
                  {caregiver.certifications.map((c: string) => (
                    <li key={c} className="flex items-start gap-3">
                      <Icons.check className="w-5 h-5 mt-0.5 text-secondary flex-shrink-0" />
                      <span className="text-[15px]">{c}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Disponibilidade */}
            <section className="border-t border-border pt-10">
              <h2 className="text-2xl font-bold mb-5">Disponibilidade</h2>
              {caregiver.available_days && caregiver.available_days.length > 0 && (
                <div className="mb-6">
                  <div className="label-micro mb-2">Dias da semana</div>
                  <div className="flex gap-2 flex-wrap">
                    {DAYS_OF_WEEK.map((d) => {
                      const active = caregiver.available_days.includes(d.value)
                      return (
                        <span
                          key={d.value}
                          className={`w-11 h-11 grid place-items-center rounded-full text-sm font-bold ${
                            active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground/50'
                          }`}
                        >
                          {d.label}
                        </span>
                      )
                    })}
                  </div>
                </div>
              )}
              {caregiver.available_shifts && caregiver.available_shifts.length > 0 && (
                <div className="mb-6">
                  <div className="label-micro mb-2">Turnos</div>
                  <div className="flex flex-wrap gap-2">
                    {caregiver.available_shifts.map((s: string) => (
                      <Badge key={s} variant="outline" className="px-3 py-1 text-sm border-border bg-card">
                        {SCHEDULES.find((sch) => sch.value === s)?.label || s}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {caregiver.offered_modalities && caregiver.offered_modalities.length > 0 && (
                <div className="mb-6">
                  <div className="label-micro mb-2">Modalidades aceitas</div>
                  <div className="flex flex-wrap gap-2">
                    {caregiver.offered_modalities.map((m: string) => (
                      <Badge key={m} variant="outline" className="px-3 py-1 text-sm border-border bg-card">
                        {SERVICE_MODALITIES.find((mod) => mod.value === m)?.label || m}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <div className="rounded-2xl border border-border bg-muted/50 p-5">
                <h3 className="font-bold mb-1.5 flex items-center gap-2">
                  <Icons.pin className="w-4 h-4 text-primary" /> Área de atendimento
                </h3>
                <p className="text-sm text-muted-foreground">
                  Atende em <strong className="text-foreground">{caregiver.neighborhood}</strong> e bairros num raio de até{' '}
                  <strong className="text-foreground">{caregiver.service_radius_km} km</strong> em {caregiver.city}.
                </p>
              </div>
            </section>

            {/* Avaliações */}
            <section className="border-t border-border pt-10">
              <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  {caregiver.rating_average > 0 && (
                    <Icons.star className="w-6 h-6 fill-highlight text-highlight" />
                  )}
                  {caregiver.rating_average > 0 ? `${caregiver.rating_average} · ` : ''}
                  {caregiver.rating_count || 0} avaliaç{caregiver.rating_count === 1 ? 'ão' : 'ões'}
                </h2>
              </div>
              {(!reviews || reviews.length === 0) ? (
                <div className="p-8 text-center bg-muted/50 rounded-2xl border border-dashed border-border">
                  <Icons.star className="w-10 h-10 text-muted-foreground mx-auto opacity-30 mb-3" />
                  <p className="text-muted-foreground">Este profissional ainda não tem avaliações.</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-5">
                  {reviews.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-border bg-card p-5">
                      <div className="flex items-center gap-3">
                        {/* Anônimo por construção: a view não traz quem escreveu. */}
                        <div className="w-10 h-10 rounded-full bg-muted grid place-items-center flex-shrink-0 text-muted-foreground">
                          <Icons.users className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold flex items-center gap-1.5">
                            Família atendida
                            <span
                              title="Só quem teve atendimento aceito com este profissional pode avaliar"
                              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-secondary"
                            >
                              <Icons.verified className="w-3 h-3" /> verificada
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(r.created_at).toLocaleDateString('pt-BR')}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex gap-0.5 text-highlight">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Icons.star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      {r.comment && (
                        <p className="mt-2.5 text-[15px] text-foreground/80 leading-relaxed">&ldquo;{r.comment}&rdquo;</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Cartão de contratação — flutuante no desktop, junto ao título no celular */}
          <aside className="lg:sticky lg:top-24 h-fit order-first lg:order-none">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-lifted">
              {cheapest ? (
                <>
                  <div className="text-[26px] font-extrabold tracking-[-0.025em] tabular leading-none">
                    {formatBRL(cheapest.val)}
                    <span className="text-sm font-medium text-muted-foreground tracking-normal">
                      {cheapest.per}
                    </span>
                  </div>
                  {secondTier && (
                    <div className="text-[13px] text-muted-foreground mt-1">
                      {secondTier.label} · {formatBRL(secondTier.val)}
                      {tiers.length > 2 && ` · +${tiers.length - 2}`}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Valores a combinar com o profissional.
                </div>
              )}

              <div className="mt-4">
                <InvitePanel
                  caregiverUserId={caregiver.user_id}
                  caregiverName={profile.full_name}
                  elderly={elderly}
                />
              </div>

              <p className="mt-2.5 text-xs text-muted-foreground text-center">
                Convidar é gratuito · responde em 24h
              </p>

              <ul className="mt-4 pt-4 border-t border-border space-y-2 text-[13.5px]">
                {[
                  { ok: caregiver.verification_status === 'approved', label: 'Identidade verificada' },
                  { ok: !!caregiver.coren_number, label: caregiver.coren_number ? `COREN ativo (${caregiver.coren_number})` : 'COREN' },
                  { ok: !!caregiver.years_experience && caregiver.years_experience >= 3, label: `${caregiver.years_experience}+ anos comprovados` },
                  { ok: caregiver.is_pro, label: 'Plano Pro ativo' },
                ].filter((b) => !b.label.startsWith('COREN') || b.ok).map((b, i) => (
                  <li key={i} className={`flex items-center gap-2 ${b.ok ? '' : 'opacity-40'}`}>
                    {b.ok ? <Icons.check className="w-4 h-4 text-secondary flex-shrink-0" /> : <Icons.close className="w-4 h-4 flex-shrink-0" />}
                    {b.label}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
