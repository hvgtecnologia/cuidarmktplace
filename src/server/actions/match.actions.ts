'use server'

import { revalidatePath } from 'next/cache'
import * as z from 'zod'
import { createSafeAction } from '@/server/actions/safe-action'
import * as matches from '@/server/domain/matches/matches.repository'
import * as subscriptions from '@/server/domain/subscriptions/subscriptions.repository'

const inviteSchema = z.object({
  caregiverId: z.string().uuid(),
  // Obrigatório: é a ficha do idoso que fornece bairro, serviço e sexo — o
  // único que o cuidador vê do pedido. Sem ela ele decidiria às cegas.
  elderlyId: z.string().uuid({ message: 'Escolha para quem é o atendimento.' }),
  // Combinado declarado ANTES do aceite, para o cuidador não descobrir na
  // hora de receber. Não é cobrança da plataforma.
  settlementMethod: z.enum(['pix', 'cash', 'transfer', 'to_agree']),
})

export const inviteCaregiverAction = createSafeAction(
  inviteSchema,
  async ({ caregiverId, elderlyId, settlementMethod }, userId) => {
    // A família não paga nada para convidar (regra de negócio 1).
    // O RLS ainda exige role 'family' E que a ficha seja desta família.
    if (await matches.existsFor(userId, caregiverId, elderlyId)) {
      throw new Error('Você já convidou este cuidador para este idoso.')
    }

    await matches.createInvite(userId, caregiverId, elderlyId, settlementMethod)

    revalidatePath('/family/dashboard/matches')
    return { success: true }
  }
)

const respondSchema = z.object({
  matchId: z.string().uuid(),
  // Valores do enum match_status no Postgres.
  status: z.enum(['accepted', 'rejected', 'completed']),
})

export const respondInviteAction = createSafeAction(
  respondSchema,
  async ({ matchId, status }, userId) => {
    // Cota do gratuito: 3 por mês. Plano pago ou teste de 30 dias = sem limite.
    // Esta checagem é só para a mensagem sair boa; quem de fato barra é o
    // gatilho matches_quota, que vale também para PATCH direto na API.
    if (status === 'accepted') {
      const quota = await subscriptions.matchAllowance(userId)
      if (!quota.unlimited && (quota.allowance ?? 0) <= 0) {
        return {
          _action_business_error: 'SUBSCRIPTION_REQUIRED',
          internalMsg:
            'Você já aceitou 3 atendimentos este mês no plano gratuito. Assine para não ter limite.',
        }
      }
    }

    try {
      await matches.respondAsCaregiver(matchId, userId, status)
    } catch (e) {
      // Rede de segurança: se a cota estourar entre a checagem acima e o
      // UPDATE (duas abas aceitando ao mesmo tempo), o gatilho barra e o erro
      // cru do Postgres chegaria à tela.
      if (e instanceof Error && e.message.includes('MATCH_QUOTA_EXCEEDED')) {
        return {
          _action_business_error: 'SUBSCRIPTION_REQUIRED',
          internalMsg: 'Limite de 3 atendimentos por mês no plano gratuito.',
        }
      }
      throw e
    }

    revalidatePath('/caregiver/dashboard')
    revalidatePath('/caregiver/dashboard/matches')
    return { success: true }
  }
)
