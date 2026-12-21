import Link from 'next/link'
import { Icons } from '@/components/icons'
import { HeroSearch } from './hero-search'

const STATS = [
  { value: '33M+', label: 'Idosos no Brasil' },
  { value: '8.4k', label: 'Cuidadores na rede' },
  { value: '4.9★', label: 'Avaliação média' },
  { value: '<2h', label: 'Match médio' },
]

/**
 * Tela 1 da direção "Vitrine": manchete grande sobre areia, e a busca
 * como primeira ação da página — não dois botões de cadastro.
 *
 * A pessoa chega aqui sem conta. Deixar ela buscar antes de se cadastrar é
 * a gramática de marketplace inteira; pedir cadastro primeiro é portaria.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="gradient-sand">
        <div className="container pt-32 pb-16 lg:pt-40 lg:pb-24">
          <h1 className="text-[clamp(2rem,4.4vw,3.25rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#231C16] max-w-[17ch] text-balance">
            Alguém de confiança para cuidar de quem você ama
          </h1>

          <p className="mt-4 text-lg text-[#4A3B2E] max-w-[46ch] text-pretty">
            Veja perfis, avaliações e preços. Convidar não custa nada.
          </p>

          <div className="mt-8 max-w-[600px]">
            <HeroSearch />
          </div>

          <p className="mt-5 text-sm text-[#4A3B2E]/80 flex items-center gap-x-4 gap-y-1 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <Icons.check className="w-4 h-4" />
              Cuidadores verificados
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icons.check className="w-4 h-4" />
              Cadastro grátis
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icons.check className="w-4 h-4" />
              Pagamento intermediado
            </span>
          </p>
        </div>
      </div>

      <div className="container -mt-10 relative pb-16">
        <div className="bg-card border border-border rounded-2xl shadow-lifted p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular">{s.value}</div>
              <div className="mt-1 text-xs sm:text-sm text-muted-foreground font-medium">{s.label}</div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          É cuidador?{' '}
          <Link href="/register?role=caregiver" className="font-semibold text-primary hover:underline">
            Crie seu perfil profissional
          </Link>
        </p>
      </div>
    </section>
  )
}
