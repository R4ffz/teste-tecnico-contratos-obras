export type StatusTone = 'vigente' | 'vencendo' | 'vencido' | 'info' | 'neutral';

export type StatusKey =
  | 'RASCUNHO'
  | 'AGUARDANDO_ASSINATURA'
  | 'ASSINADO'
  | 'EXPIRADO'
  | 'ATIVO'
  | 'VIGENTE'
  | 'VENCENDO'
  | 'ENCERRADO'
  | 'PLANEJAMENTO'
  | 'EXECUCAO'
  | 'ENTREGA'
  | 'CONCLUIDA'
  | 'PAUSADA'
  | 'CANCELADA'
  | 'EMITIDA'
  | 'APROVADA'
  | 'ESTOURO_ORCAMENTO';

type StatusDef = { label: string; tone: StatusTone };

export const STATUS: Record<StatusKey, StatusDef> = {
  RASCUNHO: { label: 'Rascunho', tone: 'info' },
  AGUARDANDO_ASSINATURA: { label: 'Aguardando assinatura', tone: 'vencendo' },
  ASSINADO: { label: 'Assinado', tone: 'vigente' },
  EXPIRADO: { label: 'Expirado', tone: 'vencido' },
  ATIVO: { label: 'Ativo', tone: 'vigente' },
  VIGENTE: { label: 'Vigente', tone: 'vigente' },
  VENCENDO: { label: 'Vencendo', tone: 'vencendo' },
  ENCERRADO: { label: 'Encerrado', tone: 'neutral' },
  PLANEJAMENTO: { label: 'Planejamento', tone: 'info' },
  EXECUCAO: { label: 'Em execução', tone: 'vencendo' },
  ENTREGA: { label: 'Entrega', tone: 'info' },
  CONCLUIDA: { label: 'Concluída', tone: 'vigente' },
  PAUSADA: { label: 'Pausada', tone: 'neutral' },
  CANCELADA: { label: 'Cancelada', tone: 'neutral' },
  EMITIDA: { label: 'Emitida', tone: 'info' },
  APROVADA: { label: 'Aprovada', tone: 'vigente' },
  ESTOURO_ORCAMENTO: { label: 'Estouro de orçamento', tone: 'vencido' },
};

export function resolveStatus(key: string): StatusDef {
  return STATUS[key as StatusKey] ?? { label: key, tone: 'neutral' };
}
