import { CustoCategoria, ObraStepPhase, ObraStepStatus } from '@prisma/client';

const DAY_MS = 86_400_000;

function dayDiff(target: Date, ref: Date): number {
  const a = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  const b = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  return Math.round((a - b) / DAY_MS);
}

type StepInput = { phase: ObraStepPhase; status: ObraStepStatus };

export function physicalProgress(steps: StepInput[]) {
  const total = steps.length;
  const done = steps.filter((s) => s.status === ObraStepStatus.CONCLUIDA).length;
  const inProgress = steps.filter((s) => s.status === ObraStepStatus.EM_ANDAMENTO).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  const phases = [...new Set(steps.map((s) => s.phase))];
  const byPhase = phases.map((phase) => {
    const phaseSteps = steps.filter((s) => s.phase === phase);
    const phaseDone = phaseSteps.filter((s) => s.status === ObraStepStatus.CONCLUIDA).length;
    return {
      phase,
      total: phaseSteps.length,
      done: phaseDone,
      percent: phaseSteps.length === 0 ? 0 : Math.round((phaseDone / phaseSteps.length) * 100),
    };
  });

  return { total, done, inProgress, pending: total - done - inProgress, percent, byPhase };
}

type CustoInput = { categoria: CustoCategoria; amount: number };

export function financialProgress(planned: number | null, custos: CustoInput[]) {
  const realized = Math.round(custos.reduce((sum, c) => sum + c.amount, 0) * 100) / 100;
  const plannedValue = planned ?? 0;
  const variance = Math.round((plannedValue - realized) * 100) / 100;
  const percentConsumed =
    plannedValue === 0 ? null : Math.round((realized / plannedValue) * 10000) / 100;
  const overBudget = plannedValue > 0 && realized > plannedValue;

  return { planned: plannedValue, realized, variance, percentConsumed, overBudget };
}

export function costSummaryByCategory(custos: CustoInput[]) {
  const byCategory: Record<string, number> = {};
  for (const custo of custos) {
    byCategory[custo.categoria] = Math.round(((byCategory[custo.categoria] ?? 0) + custo.amount) * 100) / 100;
  }
  const total = Math.round(custos.reduce((sum, c) => sum + c.amount, 0) * 100) / 100;
  return { total, byCategory };
}

type MilestoneInput = {
  title: string;
  phase: ObraStepPhase;
  dueDate: Date | null;
  status: ObraStepStatus;
};

export function nextMilestones(steps: MilestoneInput[], ref: Date, limit = 5) {
  return steps
    .filter((s) => s.status !== ObraStepStatus.CONCLUIDA && s.dueDate !== null)
    .sort((a, b) => (a.dueDate as Date).getTime() - (b.dueDate as Date).getTime())
    .slice(0, limit)
    .map((s) => ({
      title: s.title,
      phase: s.phase,
      dueDate: s.dueDate,
      daysUntil: dayDiff(s.dueDate as Date, ref),
    }));
}
