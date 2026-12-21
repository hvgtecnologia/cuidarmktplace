'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { CARE_TAGS } from '@/constants/care-tags'
import { Icons } from '@/components/icons'

/**
 * Barra de busca da tela de entrada.
 *
 * Leva para /family/dashboard já com os filtros na URL. Quem não está logado
 * é desviado pelo middleware para /login?next=<destino>, que devolve a pessoa
 * exatamente a esta busca depois de entrar — por isso o `next` precisa
 * carregar a query string, não só o caminho.
 */
export function HeroSearch() {
  const router = useRouter()
  const [city, setCity] = useState('')
  const [specialty, setSpecialty] = useState('')

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams()
    if (city.trim()) params.set('city', city.trim())
    if (specialty) params.set('specialty', specialty)
    const query = params.toString()
    router.push(`/family/dashboard${query ? `?${query}` : ''}`)
  }

  return (
    <form
      onSubmit={submit}
      className="bg-white rounded-3xl sm:rounded-full p-2 sm:pl-6 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 shadow-[0_10px_30px_-12px_rgba(60,40,20,0.4)]"
    >
      <div className="flex-1 min-w-0 px-4 sm:px-0 pt-2 sm:pt-0">
        <label
          htmlFor="hero-city"
          className="block text-[10.5px] font-bold uppercase tracking-[0.07em] text-[#8A7A6D]"
        >
          Onde
        </label>
        <input
          id="hero-city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Sua cidade ou bairro"
          autoComplete="address-level2"
          className="w-full bg-transparent border-0 p-0 text-[14.5px] text-[#1B1714] placeholder:text-[#8A7A6D]/70 focus:outline-none"
        />
      </div>

      <div className="hidden sm:block w-px h-9 bg-[#EDE5DD]" />

      <div className="flex-1 min-w-0 px-4 sm:px-0 pb-2 sm:pb-0">
        <label
          htmlFor="hero-specialty"
          className="block text-[10.5px] font-bold uppercase tracking-[0.07em] text-[#8A7A6D]"
        >
          Tipo de cuidado
        </label>
        {/* <select> nativo de propósito: no celular abre a roda do sistema,
            que é mais fácil para quem tem pouca intimidade com o aparelho. */}
        <select
          id="hero-specialty"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          className="w-full bg-transparent border-0 p-0 text-[14.5px] text-[#1B1714] focus:outline-none"
        >
          <option value="">Qualquer cuidado</option>
          {CARE_TAGS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="shrink-0 inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground font-bold text-sm rounded-full px-7 py-3.5 hover:bg-primary/90 transition-colors"
      >
        <Icons.search className="w-4 h-4 sm:hidden" />
        Buscar
      </button>
    </form>
  )
}
