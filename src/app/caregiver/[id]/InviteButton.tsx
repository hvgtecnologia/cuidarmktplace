'use client'

import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { InviteDialog, type ElderlyOption } from '@/components/matches/InviteDialog'

export function InvitePanel({
  caregiverUserId,
  caregiverName,
  elderly,
}: {
  caregiverUserId: string
  caregiverName: string
  /** Fichas da família logada. Vazio = visitante ou família sem cadastro. */
  elderly: ElderlyOption[]
}) {
  return (
    /* Sem moldura própria: desde a direção "Vitrine" este painel vive DENTRO
       do cartão de contratação do perfil, e dois cartões aninhados competiam.
       O "voltar à busca" também saiu — já existe no cabeçalho fixo. */
    <div className="w-full">
      <div className="label-micro">Próximo passo</div>
      <div className="mt-1 text-base font-bold leading-snug">Envie um convite para conversar</div>
      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
        O cuidador responde em até 24h. Sem compromisso.
      </p>

      <InviteDialog
        caregiverUserId={caregiverUserId}
        caregiverName={caregiverName}
        elderly={elderly}
        trigger={(open) => (
          <Button type="button" onClick={open} className="w-full h-11 mt-4">
            <Icons.heart className="mr-1.5 w-4 h-4" />
            Convidar agora
          </Button>
        )}
      />
    </div>
  )
}
