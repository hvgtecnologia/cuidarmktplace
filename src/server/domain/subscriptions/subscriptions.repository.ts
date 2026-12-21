import { createClient } from '@/server/db/server-client'

export type PlanTier = 'free' | 'pro' | 'premium'

export async function findByUser(userId: string) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('subscriptions')
    .select('plan, status, current_period_end')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return data
}

/** Assinatura ativa e dentro do período? */
export async function hasActivePlan(userId: string) {
  const sub = await findByUser(userId)
  if (sub?.status !== 'active') return false
  if (!sub.current_period_end) return true
  return new Date(sub.current_period_end) > new Date()
}

export type MatchAllowance = {
  /** Plano pago ou teste de 30 dias vigente: sem limite. */
  unlimited: boolean
  used: number
  /** Quanto ainda resta no mês. null quando unlimited. */
  allowance: number | null
}

/**
 * Quantos atendimentos o cuidador ainda pode aceitar neste mês.
 *
 * A regra de verdade está no gatilho matches_quota, no banco — este read
 * existe para a tela avisar ANTES de o clique falhar, não para autorizar.
 */
export async function matchAllowance(caregiverId: string): Promise<MatchAllowance> {
  const supabase = createClient()
  const { data, error } = await supabase
    .rpc('caregiver_match_allowance', { p_caregiver: caregiverId })
    .single<MatchAllowance>()

  if (error) throw error
  return data
}
