import {
  AccountBlockMeta,
  BoletoSubType,
  ExpenseCategory,
  ExpenseCategoryMeta,
  MonthLedger,
  ExpenseItem,
} from '../types/finance';
import { formatInstallment } from '../utils/formatters';

export const ACCOUNT_BLOCKS: AccountBlockMeta[] = [
  {
    id: 'bradesco',
    shortName: 'Bradesco',
    fullTitle: 'Cartão Bradesco - Débito em Conta',
    paymentMethod: 'Débito em Conta',
    owner: 'Família',
    accentColor: '#DC2626',
    group: 'cartao_conta',
    kind: 'cartao',
  },
  {
    id: 'santander',
    shortName: 'Santander',
    fullTitle: 'Cartão Santander - Débito em Conta',
    paymentMethod: 'Débito em Conta',
    owner: 'Família',
    accentColor: '#EA580C',
    group: 'cartao_conta',
    kind: 'cartao',
  },
  {
    id: 'caixa',
    shortName: 'Caixa',
    fullTitle: 'Conta Caixa - Débito em Conta',
    paymentMethod: 'Débito em Conta',
    owner: 'Família',
    accentColor: '#2563EB',
    group: 'cartao_conta',
    kind: 'conta',
  },
  {
    id: 'quero_quero',
    shortName: 'Quero Quero',
    fullTitle: 'Cartão Quero Quero - Direto na Loja',
    paymentMethod: 'Direto na Loja',
    owner: 'Família',
    accentColor: '#16A34A',
    group: 'cartao_conta',
    kind: 'cartao',
  },
  {
    id: 'nubank',
    shortName: 'NuBank',
    fullTitle: 'Cartão NuBank - Débito em Conta',
    paymentMethod: 'Débito em Conta',
    owner: 'Família',
    accentColor: '#7C3AED',
    group: 'cartao_conta',
    kind: 'cartao',
  },
  {
    id: 'sicredi',
    shortName: 'Sicredi',
    fullTitle: 'Cartão Sicredi Viviane - Débito em Conta',
    paymentMethod: 'Débito em Conta',
    owner: 'Viviane',
    accentColor: '#059669',
    group: 'cartao_conta',
    kind: 'cartao',
  },
  {
    id: 'outras',
    shortName: 'Boletos e Fixas',
    fullTitle: 'Outras Despesas - Boletos e Fixas',
    paymentMethod: 'Boletos / Pix',
    owner: 'Família',
    accentColor: '#0F172A',
    group: 'boletos_pix',
    kind: 'boletos',
  },
];

export function getEffectiveBlocks(ledger?: MonthLedger | null): AccountBlockMeta[] {
  if (ledger?.customBlocks && Array.isArray(ledger.customBlocks) && ledger.customBlocks.length > 0) {
    const hasOutras = ledger.customBlocks.some((b) => b.id === 'outras');
    if (hasOutras) {
      return ledger.customBlocks;
    }
    return [...ledger.customBlocks, ACCOUNT_BLOCKS[ACCOUNT_BLOCKS.length - 1]];
  }
  return ACCOUNT_BLOCKS;
}

export function getExpenseBoletoSubType(exp: ExpenseItem): BoletoSubType {
  if (
    exp.boletoSubType === 'fixa' ||
    exp.boletoSubType === 'mensal' ||
    exp.boletoSubType === 'variavel'
  ) {
    return exp.boletoSubType;
  }
  const hasInstallments =
    exp.currentInstallment !== null &&
    exp.totalInstallments !== null &&
    exp.totalInstallments > 0;
  if (hasInstallments) {
    return 'variavel';
  }
  if (!exp.isRecurringFixed) {
    return 'variavel';
  }
  return 'fixa';
}

export const EXPENSE_CATEGORIES: ExpenseCategoryMeta[] = [
  {
    name: 'Consórcios & Patrimônio',
    color: '#1E40AF',
    description: 'Consórcio Virtus, Consórcio Start e formação de patrimônio',
  },
  {
    name: 'Financeiro & Cartões',
    color: '#B91C1C',
    description: 'Giro de cartão, parcelamentos bancários e encargos',
  },
  {
    name: 'Moradia & Financiamento',
    color: '#0369A1',
    description: 'Financiamento habitacional Caixa e manutenção residencial',
  },
  {
    name: 'Transporte & Veículos',
    color: '#D97706',
    description: 'Moto Trilha, manutenção veicular e combustível',
  },
  {
    name: 'Utilidades (Luz & Água)',
    color: '#047857',
    description: 'Fit Energia, Samae (água/esgoto) e serviços essenciais',
  },
  {
    name: 'Lazer & Clube',
    color: '#7C3AED',
    description: 'Clube Candeias, viagens e recreação familiar',
  },
  {
    name: 'Internet & Telefonia',
    color: '#0D9488',
    description: 'Help Telecon, Tim Rodolfo e Tim Viviane',
  },
  {
    name: 'Educação & Filhos',
    color: '#4F46E5',
    description: 'Reforço Lorenzo, Funcional Criança e atividades escolares',
  },
  {
    name: 'Associações & Saúde',
    color: '#BE123C',
    description: 'AAPomil, convênios e bem-estar',
  },
  {
    name: 'Assinaturas & Serviços',
    color: '#475569',
    description: 'Apple, TV P2P e serviços digitais recorrentes',
  },
  {
    name: 'Outros & Jurídico',
    color: '#64748B',
    description: 'Advogados, acordos agendados e despesas do mês',
  },
];

export function getEffectiveCategories(ledger?: MonthLedger | null): ExpenseCategoryMeta[] {
  const baseList: ExpenseCategoryMeta[] =
    ledger?.customCategories &&
    Array.isArray(ledger.customCategories) &&
    ledger.customCategories.length > 0
      ? [...ledger.customCategories]
      : [...EXPENSE_CATEGORIES];

  if (ledger?.expenses && Array.isArray(ledger.expenses)) {
    const knownNames = new Set(baseList.map((c) => c.name));
    for (const exp of ledger.expenses) {
      const catName = String(exp.category || '').trim();
      if (catName && !knownNames.has(catName)) {
        knownNames.add(catName);
        baseList.push({
          name: catName,
          color: '#0F172A',
          description: 'Categoria personalizada',
        });
      }
    }
  }
  return baseList;
}

export const INITIAL_OCTOBER_2026: MonthLedger = {
  monthKey: '2026-10',
  label: 'Outubro de 2026',
  year: 2026,
  month: 10,
  customBlocks: ACCOUNT_BLOCKS,
  incomes: [
    {
      id: 'inc-1',
      person: 'Rodolfo',
      description: 'Salário PM',
      amount: 4149.53,
      date: '2026-10-01',
    },
    {
      id: 'inc-2',
      person: 'Rodolfo',
      description: 'Pró-labore Marcenaria',
      amount: 1621.0,
      date: '2026-10-01',
    },
    {
      id: 'inc-3',
      person: 'Viviane',
      description: 'Depilação',
      amount: 1000.0,
      date: '2026-10-01',
    },
    {
      id: 'inc-4',
      person: 'Viviane',
      description: 'Salário Azilo',
      amount: 2480.0,
      date: '2026-10-01',
    },
  ],
  expenses: [
    // Cartão Bradesco - Débito em Conta (Total: R$ 1.508,32)
    {
      id: 'exp-brad-1',
      description: 'Giro Cartão',
      dueDate: '2026-10-02',
      currentInstallment: 9,
      totalInstallments: 9,
      amount: 1055.55,
      status: 'Pendente',
      blockId: 'bradesco',
      category: 'Financeiro & Cartões',
      isRecurringFixed: false,
      notes: 'Última parcela (09/09) — encerra neste mês!',
    },
    {
      id: 'exp-brad-2',
      description: 'Moto Trilha',
      dueDate: '2026-10-02',
      currentInstallment: 18,
      totalInstallments: 18,
      amount: 452.77,
      status: 'Pendente',
      blockId: 'bradesco',
      category: 'Transporte & Veículos',
      isRecurringFixed: false,
      notes: 'Última parcela (18/18) — encerra neste mês!',
    },

    // Conta Caixa - Débito em Conta (Total: R$ 564,89)
    {
      id: 'exp-caixa-1',
      description: 'Fin. Casa',
      dueDate: '2026-10-22',
      currentInstallment: 125,
      totalInstallments: 360,
      amount: 564.89,
      status: 'Pendente',
      blockId: 'caixa',
      category: 'Moradia & Financiamento',
      isRecurringFixed: false,
      notes: 'Financiamento habitacional Caixa',
    },

    // Cartão NuBank - Débito em Conta (Total: R$ 12,50)
    {
      id: 'exp-nubank-1',
      description: 'Apple',
      dueDate: '2026-10-06',
      currentInstallment: null,
      totalInstallments: null,
      amount: 12.5,
      status: 'Pendente',
      blockId: 'nubank',
      category: 'Assinaturas & Serviços',
      isRecurringFixed: true,
    },

    // Outras Despesas - Boletos e Fixas
    {
      id: 'exp-out-1',
      description: 'AAPomil',
      dueDate: '2026-10-01',
      currentInstallment: null,
      totalInstallments: null,
      amount: 65.0,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Associações & Saúde',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-2',
      description: 'Candeias',
      dueDate: '2026-10-20',
      currentInstallment: 20,
      totalInstallments: 24,
      amount: 264.0,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Lazer & Clube',
      isRecurringFixed: false,
      boletoSubType: 'variavel',
    },
    {
      id: 'exp-out-3',
      description: 'Consorcio Start',
      dueDate: '2026-10-05',
      currentInstallment: 30,
      totalInstallments: 53,
      amount: 262.0,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Consórcios & Patrimônio',
      isRecurringFixed: false,
      boletoSubType: 'variavel',
    },
    {
      id: 'exp-out-4',
      description: 'Consorcio Virtus',
      dueDate: '2026-10-28',
      currentInstallment: 13,
      totalInstallments: 47,
      amount: 1403.09,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Consórcios & Patrimônio',
      isRecurringFixed: false,
      boletoSubType: 'variavel',
    },
    {
      id: 'exp-out-5',
      description: 'Fit Energia',
      dueDate: '2026-10-11',
      currentInstallment: null,
      totalInstallments: null,
      amount: 309.74,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Utilidades (Luz & Água)',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-6',
      description: 'Funcional Criança',
      dueDate: '2026-10-10',
      currentInstallment: null,
      totalInstallments: null,
      amount: 100.0,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Educação & Filhos',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-7',
      description: 'Help Telecon',
      dueDate: '2026-10-10',
      currentInstallment: null,
      totalInstallments: null,
      amount: 99.9,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Internet & Telefonia',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-8',
      description: 'Reforço Lorenzo',
      dueDate: '2026-10-10',
      currentInstallment: null,
      totalInstallments: null,
      amount: 120.0,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Educação & Filhos',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-9',
      description: "Saldo dev. Adv's 1",
      dueDate: '2026-11-30',
      currentInstallment: null,
      totalInstallments: null,
      amount: 0.0,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Outros & Jurídico',
      isRecurringFixed: false,
      boletoSubType: 'variavel',
      notes: 'Vencimento programado para 30/11/2026 — valor a definir',
    },
    {
      id: 'exp-out-10',
      description: 'Samae',
      dueDate: '2026-10-10',
      currentInstallment: null,
      totalInstallments: null,
      amount: 133.14,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Utilidades (Luz & Água)',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-11',
      description: 'Tim Rodolfo',
      dueDate: '2026-10-20',
      currentInstallment: null,
      totalInstallments: null,
      amount: 66.99,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Internet & Telefonia',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-12',
      description: 'Tim Viviane',
      dueDate: '2026-10-20',
      currentInstallment: null,
      totalInstallments: null,
      amount: 55.14,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Internet & Telefonia',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
    {
      id: 'exp-out-13',
      description: 'Tv P2P - Maluco',
      dueDate: '2026-10-25',
      currentInstallment: null,
      totalInstallments: null,
      amount: 20.0,
      status: 'Pendente',
      blockId: 'outras',
      category: 'Assinaturas & Serviços',
      isRecurringFixed: true,
      boletoSubType: 'fixa',
    },
  ],
};

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export function formatShortMonthTab(
  yearOrLedger: number | Pick<MonthLedger, 'month' | 'year'>,
  month?: number
): string {
  const y = typeof yearOrLedger === 'number' ? yearOrLedger : yearOrLedger.year;
  const m =
    typeof yearOrLedger === 'number' ? month || 1 : yearOrLedger.month;
  const mName = MONTH_SHORT_PT[(m - 1 + 12) % 12] || 'Mês';
  const yShort = String(y).slice(-2);
  return `${mName}/${yShort}`;
}

export function getNextCalendarMonthInfo(year: number, month: number): {
  year: number;
  month: number;
  monthKey: string;
  label: string;
  shortLabel: string;
  shortTab: string;
} {
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const monthKey = `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
  const label = `${MONTH_NAMES_PT[nextMonth - 1]} de ${nextYear}`;
  const shortLabel = `${MONTH_SHORT_PT[nextMonth - 1]}/${String(nextYear).slice(-2)}`;
  return {
    year: nextYear,
    month: nextMonth,
    monthKey,
    label,
    shortLabel,
    shortTab: shortLabel,
  };
}

export function shiftDateToMonth(isoDate: string, targetYear: number, targetMonth: number): string {
  const parts = String(isoDate || '').split('-');
  const originalDay = parts.length === 3 ? parseInt(parts[2], 10) || 10 : 10;
  const maxDaysInTarget = new Date(targetYear, targetMonth, 0).getDate();
  const safeDay = Math.min(Math.max(1, originalDay), maxDaysInTarget);
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function getBaseExpenseId(id: string): string {
  return String(id || '').replace(/(?:-\d{4}-\d{2})+$/, '');
}

export function buildMonthExpenseId(sourceId: string, targetMonthKey: string): string {
  const base = getBaseExpenseId(sourceId).slice(0, 48);
  return `${base}-${targetMonthKey}`;
}

export function extractInstallmentFromDescription(rawDesc: string): {
  currentInstallment: number;
  totalInstallments: number;
} | null {
  const raw = String(rawDesc || '').trim();
  if (!raw) return null;

  const withoutDates = raw
    .replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, ' ')
    .replace(/\b(?:dia|vence|vencimento|data)\s*(?:dia\s*)?\d{1,2}\/\d{1,2}\b/gi, ' ');

  const slashMatch = withoutDates.match(
    /(?:^|[\s(\[-])(?:parcela\s*|parc\.?\s*)?(\d{1,3})\s*(?:\/|de)\s*(\d{1,3})(?=$|[\s)\],.-])/i
  );
  if (slashMatch) {
    const curr = parseInt(slashMatch[1], 10);
    const tot = parseInt(slashMatch[2], 10);
    if (curr >= 1 && tot >= 2 && tot <= 360 && curr <= tot) {
      return { currentInstallment: curr, totalInstallments: tot };
    }
  }

  const xMatch = withoutDates.match(
    /\b(?:em\s+|parcelad[oa]\s*(?:em\s*)?)?(\d{1,2})\s*(?:x|vezes|parcelas)\b/i
  );
  if (xMatch) {
    const tot = parseInt(xMatch[1], 10);
    if (tot >= 2 && tot <= 120) {
      return { currentInstallment: 1, totalInstallments: tot };
    }
  }

  return null;
}

export function updateDescriptionInstallmentLabel(
  description: string,
  nextInstallment: number,
  totalInstallments: number
): string {
  return String(description || '').replace(
    /(\b(?:parcela\s*|parc\.?\s*)?)(\d{1,3})(\s*\/\s*)(\d{1,3})\b/i,
    (full, prefix, _curr, sep, tot) => {
      if (parseInt(tot, 10) === totalInstallments) {
        return `${prefix}${nextInstallment}${sep}${totalInstallments}`;
      }
      return full;
    }
  );
}

function normalizeDescriptionForSeriesMatch(description: string): string {
  return String(description || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(?:parcela\s*|parc\.?\s*)?\d{1,3}\s*(?:\/|de)\s*\d{1,3}\b/g, '')
    .replace(/\b\d{1,2}\s*(?:x|vezes|parcelas)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function isRecurringFixedExpense(exp: ExpenseItem): boolean {
  const hasInst =
    exp.currentInstallment !== null &&
    exp.totalInstallments !== null &&
    exp.totalInstallments > 0;
  if (hasInst) return false;
  if (exp.blockId === 'outras') {
    return getExpenseBoletoSubType(exp) === 'fixa' && exp.isRecurringFixed !== false;
  }
  return Boolean(exp.isRecurringFixed && exp.id.startsWith('exp-nubank-1'));
}

export function isSameFixedExpenseSeries(expA: ExpenseItem, expB: ExpenseItem): boolean {
  const hasInstA =
    expA.currentInstallment !== null &&
    expA.totalInstallments !== null &&
    expA.totalInstallments > 0;
  const hasInstB =
    expB.currentInstallment !== null &&
    expB.totalInstallments !== null &&
    expB.totalInstallments > 0;
  if (hasInstA || hasInstB) return false;
  if (getBaseExpenseId(expA.id) === getBaseExpenseId(expB.id)) {
    return true;
  }
  if (expA.blockId !== expB.blockId) return false;
  const normA = normalizeDescriptionForSeriesMatch(expA.description);
  const normB = normalizeDescriptionForSeriesMatch(expB.description);
  return Boolean(normA && normA === normB);
}

export function isSameInstallmentSeries(expA: ExpenseItem, expB: ExpenseItem): boolean {
  const hasInstA =
    expA.currentInstallment !== null &&
    expA.totalInstallments !== null &&
    expA.totalInstallments > 0;
  const hasInstB =
    expB.currentInstallment !== null &&
    expB.totalInstallments !== null &&
    expB.totalInstallments > 0;
  if (!hasInstA && !hasInstB) return false;
  if (getBaseExpenseId(expA.id) === getBaseExpenseId(expB.id)) {
    return true;
  }
  if (expA.blockId !== expB.blockId) return false;
  const normA = normalizeDescriptionForSeriesMatch(expA.description);
  const normB = normalizeDescriptionForSeriesMatch(expB.description);
  if (!normA || normA !== normB) return false;
  if (
    expA.totalInstallments &&
    expB.totalInstallments &&
    expA.totalInstallments === expB.totalInstallments
  ) {
    return true;
  }
  return Math.abs(expA.amount - expB.amount) < 0.05;
}

export function generateNextMonthLedger(source: MonthLedger): MonthLedger {
  const {
    year: nextYear,
    month: nextMonth,
    monthKey: nextMonthKey,
    label: nextLabel,
  } = getNextCalendarMonthInfo(source.year, source.month);

  const effectiveBlocks = getEffectiveBlocks(source);
  const effectiveCategories = getEffectiveCategories(source);
  const completedInstallmentsFromPrev: MonthLedger['completedInstallmentsFromPrev'] = [];
  const nextExpenses: ExpenseItem[] = [];

  for (const rawExp of source.expenses) {
    let exp = rawExp;
    if (exp.currentInstallment === null || exp.totalInstallments === null) {
      const inferred = extractInstallmentFromDescription(exp.description);
      if (inferred) {
        exp = {
          ...exp,
          currentInstallment: inferred.currentInstallment,
          totalInstallments: inferred.totalInstallments,
          isRecurringFixed: false,
          boletoSubType: exp.blockId === 'outras' ? 'variavel' : exp.boletoSubType,
        };
      }
    }

    const hasInstallments =
      exp.currentInstallment !== null &&
      exp.totalInstallments !== null &&
      exp.totalInstallments > 0;

    if (hasInstallments) {
      if ((exp.currentInstallment ?? 0) >= (exp.totalInstallments ?? 0)) {
        const blockMeta = effectiveBlocks.find((b) => b.id === exp.blockId);
        completedInstallmentsFromPrev.push({
          description: exp.description,
          amount: exp.amount,
          installmentLabel: formatInstallment(exp.currentInstallment, exp.totalInstallments),
          blockTitle: blockMeta?.shortName || exp.blockId,
        });
        continue; // Parcela encerrada, não vai para o próximo mês!
      }

      const nextInstallment = (exp.currentInstallment ?? 0) + 1;
      const totInstallments = exp.totalInstallments!;
      const cleanPrevNotes =
        exp.notes && !exp.notes.includes('Última parcela') ? exp.notes : undefined;

      nextExpenses.push({
        ...exp,
        id: buildMonthExpenseId(exp.id, nextMonthKey),
        description: updateDescriptionInstallmentLabel(
          exp.description,
          nextInstallment,
          totInstallments
        ),
        dueDate: shiftDateToMonth(exp.dueDate, nextYear, nextMonth),
        currentInstallment: nextInstallment,
        totalInstallments: totInstallments,
        status: 'Pendente',
        isRecurringFixed: false,
        boletoSubType: exp.blockId === 'outras' ? 'variavel' : exp.boletoSubType,
        notes:
          nextInstallment === totInstallments
            ? `Última parcela (${formatInstallment(nextInstallment, totInstallments)}) — encerra neste mês!`
            : cleanPrevNotes,
      });
    } else {
      // Sem parcelas: toda Despesa Fixa ativa repete todo mês até que seja apagada pelo usuário.
      if (!isRecurringFixedExpense(exp)) {
        continue;
      }

      const expParts = exp.dueDate.split('-');
      const expYear = parseInt(expParts[0], 10);
      const expMonth = parseInt(expParts[1], 10);

      const newDueDate =
        expYear === nextYear && expMonth === nextMonth
          ? exp.dueDate
          : shiftDateToMonth(exp.dueDate, nextYear, nextMonth);

      nextExpenses.push({
        ...exp,
        id: buildMonthExpenseId(exp.id, nextMonthKey),
        dueDate: newDueDate,
        status: 'Pendente',
        isRecurringFixed: true,
        boletoSubType: exp.blockId === 'outras' ? 'fixa' : exp.boletoSubType,
      });
    }
  }

  const nextIncomes = source.incomes.map((inc) => ({
    ...inc,
    id: `${getBaseExpenseId(inc.id).slice(0, 48)}-${nextMonthKey}`,
    date: shiftDateToMonth(inc.date, nextYear, nextMonth),
  }));

  return {
    monthKey: nextMonthKey,
    label: nextLabel,
    year: nextYear,
    month: nextMonth,
    customBlocks: effectiveBlocks,
    customCategories: effectiveCategories,
    incomes: nextIncomes,
    expenses: nextExpenses,
    generatedFrom: source.label,
    completedInstallmentsFromPrev,
  };
}

export function syncInstallmentsAcrossLedgers(
  rawLedgers: MonthLedger[],
  options?: {
    ensureMonthsCountAhead?: { fromMonthKey: string; count: number };
    editedExpense?: {
      sourceMonthKey: string;
      previousExpense?: ExpenseItem;
      updatedExpense: ExpenseItem;
    };
  }
): { ledgers: MonthLedger[]; changed: boolean } {
  if (!Array.isArray(rawLedgers) || rawLedgers.length === 0) {
    return { ledgers: [INITIAL_OCTOBER_2026], changed: false };
  }

  let changed = false;
  const sorted: MonthLedger[] = [...rawLedgers]
    .map((l) => ({
      ...l,
      incomes: Array.isArray(l.incomes) ? [...l.incomes] : [],
      expenses: Array.isArray(l.expenses) ? [...l.expenses] : [],
      customBlocks: getEffectiveBlocks(l),
      customCategories: getEffectiveCategories(l),
    }))
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  if (
    sorted.length === rawLedgers.length &&
    sorted.some((l, idx) => l.monthKey !== rawLedgers[idx]?.monthKey)
  ) {
    changed = true;
  }

  // 1. Normalize expenses:
  // - Detect installment notation in description if currentInstallment is null
  // - Ensure every Despesa Fixa in blockId === 'outras' explicitly has boletoSubType: 'fixa' so past months stay in Despesas Fixas even if terminated later
  // - Fix legacy one-off card purchases that were marked isRecurringFixed: true without installments
  for (let i = 0; i < sorted.length; i++) {
    const ledger = sorted[i];
    const updatedExpenses = ledger.expenses.map((exp) => {
      let nextExp = exp;
      if (nextExp.currentInstallment === null || nextExp.totalInstallments === null) {
        const inferred = extractInstallmentFromDescription(nextExp.description);
        if (inferred) {
          nextExp = {
            ...nextExp,
            currentInstallment: inferred.currentInstallment,
            totalInstallments: inferred.totalInstallments,
            isRecurringFixed: false,
            boletoSubType: nextExp.blockId === 'outras' ? 'variavel' : nextExp.boletoSubType,
          };
          changed = true;
        }
      }
      if (
        nextExp.blockId === 'outras' &&
        nextExp.currentInstallment === null &&
        nextExp.totalInstallments === null &&
        getExpenseBoletoSubType(nextExp) === 'fixa' &&
        nextExp.boletoSubType !== 'fixa'
      ) {
        nextExp = {
          ...nextExp,
          boletoSubType: 'fixa',
        };
        changed = true;
      }
      if (
        nextExp.blockId !== 'outras' &&
        nextExp.currentInstallment === null &&
        nextExp.totalInstallments === null &&
        nextExp.isRecurringFixed &&
        !nextExp.id.startsWith('exp-nubank-1')
      ) {
        nextExp = {
          ...nextExp,
          isRecurringFixed: false,
        };
        changed = true;
      }
      return nextExp;
    });
    sorted[i] = { ...ledger, expenses: updatedExpenses };
  }

  // 2. If user just launched or edited a parcelada expense, ensure future months exist as requested (capped safely at 60 total ledgers)
  if (options?.ensureMonthsCountAhead && options.ensureMonthsCountAhead.count > 0) {
    const { fromMonthKey, count } = options.ensureMonthsCountAhead;
    const startIdx = sorted.findIndex((l) => l.monthKey === fromMonthKey);
    if (startIdx !== -1) {
      let cursorLedger = sorted[startIdx];
      const safeCount = Math.min(count, 24);
      for (let step = 1; step <= safeCount; step++) {
        if (sorted.length >= 55) break;
        const nextInfo = getNextCalendarMonthInfo(cursorLedger.year, cursorLedger.month);
        let existingNext = sorted.find((l) => l.monthKey === nextInfo.monthKey);
        if (!existingNext) {
          existingNext = generateNextMonthLedger(cursorLedger);
          sorted.push(existingNext);
          sorted.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
          changed = true;
        }
        cursorLedger = existingNext;
      }
    }
  }

  // 3. If a specific expense was edited, update or trim its matching projections in future months (NEVER deleting Despesas Fixas!)
  if (options?.editedExpense) {
    const { sourceMonthKey, previousExpense, updatedExpense } = options.editedExpense;
    const sourceLedger = sorted.find((l) => l.monthKey === sourceMonthKey);
    if (sourceLedger) {
      const refSeriesExp = previousExpense || updatedExpense;
      const hasInst =
        updatedExpense.currentInstallment !== null &&
        updatedExpense.totalInstallments !== null &&
        updatedExpense.totalInstallments > 0;
      const isFixedNow = isRecurringFixedExpense(updatedExpense);

      for (let i = 0; i < sorted.length; i++) {
        const targetLedger = sorted[i];
        if (targetLedger.monthKey <= sourceMonthKey) continue;
        const monthOffset =
          (targetLedger.year - sourceLedger.year) * 12 +
          (targetLedger.month - sourceLedger.month);
        if (monthOffset <= 0) continue;

        const expectedInst = hasInst
          ? (updatedExpense.currentInstallment ?? 1) + monthOffset
          : null;

        const nextExps: ExpenseItem[] = [];
        for (const item of targetLedger.expenses) {
          const matchesInstallmentSeries = isSameInstallmentSeries(refSeriesExp, item);
          const matchesFixedSeries = isSameFixedExpenseSeries(refSeriesExp, item);

          if (!matchesInstallmentSeries && !matchesFixedSeries) {
            nextExps.push(item);
            continue;
          }

          if (hasInst) {
            if (expectedInst !== null && expectedInst > (updatedExpense.totalInstallments ?? 0)) {
              changed = true;
              continue;
            }
            const totInst = updatedExpense.totalInstallments!;
            const instNum = expectedInst!;
            const cleanNotes =
              updatedExpense.notes && !updatedExpense.notes.includes('Última parcela')
                ? updatedExpense.notes
                : undefined;
            nextExps.push({
              ...item,
              description: updateDescriptionInstallmentLabel(
                updatedExpense.description,
                instNum,
                totInst
              ),
              amount: updatedExpense.amount,
              blockId: updatedExpense.blockId,
              category: updatedExpense.category,
              boletoSubType:
                updatedExpense.blockId === 'outras' ? 'variavel' : updatedExpense.boletoSubType,
              dueDate: shiftDateToMonth(
                updatedExpense.dueDate,
                targetLedger.year,
                targetLedger.month
              ),
              currentInstallment: instNum,
              totalInstallments: totInst,
              isRecurringFixed: false,
              notes:
                instNum === totInst
                  ? `Última parcela (${formatInstallment(instNum, totInst)}) — encerra neste mês!`
                  : cleanNotes,
            });
            changed = true;
          } else if (isFixedNow) {
            // Despesa Fixa edited: keep it in all future months and update metadata (and amount if future item is Pendente and had previous amount or 0)
            const shouldUpdateFutureAmount =
              item.status === 'Pendente' &&
              (item.amount === 0 ||
                (previousExpense && Math.abs(item.amount - previousExpense.amount) < 0.05));
            nextExps.push({
              ...item,
              description: updatedExpense.description,
              amount: shouldUpdateFutureAmount ? updatedExpense.amount : item.amount,
              blockId: updatedExpense.blockId,
              category: updatedExpense.category,
              boletoSubType:
                updatedExpense.blockId === 'outras' ? 'fixa' : updatedExpense.boletoSubType,
              isRecurringFixed: true,
              currentInstallment: null,
              totalInstallments: null,
              dueDate: shiftDateToMonth(
                updatedExpense.dueDate,
                targetLedger.year,
                targetLedger.month
              ),
            });
            changed = true;
          } else {
            // User explicitly changed a previously recurring/installment expense to a one-off Gasto Mensal
            if (item.status === 'Pendente') {
              changed = true;
              continue;
            }
            nextExps.push(item);
          }
        }
        sorted[i] = { ...targetLedger, expenses: nextExps };
      }
    }
  }

  // 4. Cascade forward from month[i] -> month[i+1]:
  // - Every installment expense with currentInstallment < totalInstallments MUST exist in month[i+1] with currentInstallment + 1
  // - Every active Despesa Fixa (isRecurringFixedExpense) MUST exist in month[i+1] (unless deleted in month[i+1] or earlier)
  for (let i = 0; i < sorted.length - 1; i++) {
    const currLedger = sorted[i];
    const nextLedger = sorted[i + 1];
    const expectedNextInfo = getNextCalendarMonthInfo(currLedger.year, currLedger.month);
    if (nextLedger.monthKey !== expectedNextInfo.monthKey) {
      continue;
    }

    // Merge customBlocks
    const currBlocks = getEffectiveBlocks(currLedger);
    const nextBlocks = getEffectiveBlocks(nextLedger);
    const missingBlocks = currBlocks.filter(
      (cb) => !nextBlocks.some((nb) => nb.id === cb.id)
    );
    let mergedBlocks = nextBlocks;
    if (missingBlocks.length > 0) {
      const outrasBlk = nextBlocks.find((b) => b.id === 'outras');
      const nonOutras = nextBlocks.filter((b) => b.id !== 'outras');
      mergedBlocks = [
        ...nonOutras,
        ...missingBlocks,
        ...(outrasBlk ? [outrasBlk] : []),
      ];
      changed = true;
    }

    // Merge customCategories
    const currCategories = getEffectiveCategories(currLedger);
    const nextCategories = getEffectiveCategories(nextLedger);
    const missingCategories = currCategories.filter(
      (cc) => !nextCategories.some((nc) => nc.name === cc.name)
    );
    let mergedCategories = nextCategories;
    if (missingCategories.length > 0) {
      mergedCategories = [...nextCategories, ...missingCategories];
      changed = true;
    }

    const nextExpenses = [...nextLedger.expenses];
    const completedList = Array.isArray(nextLedger.completedInstallmentsFromPrev)
      ? [...nextLedger.completedInstallmentsFromPrev]
      : [];
    const currBaseIds = new Set(currLedger.expenses.map((e) => getBaseExpenseId(e.id)));

    for (const exp of currLedger.expenses) {
      const hasInstallments =
        exp.currentInstallment !== null &&
        exp.totalInstallments !== null &&
        exp.totalInstallments > 0;

      if (hasInstallments) {
        const currInst = exp.currentInstallment ?? 0;
        const totInst = exp.totalInstallments ?? 0;

        if (currInst >= totInst) {
          const instLabel = formatInstallment(currInst, totInst);
          const alreadyRecorded = completedList.some(
            (c) => c.description === exp.description && c.installmentLabel === instLabel
          );
          if (!alreadyRecorded) {
            const blkMeta = currBlocks.find((b) => b.id === exp.blockId);
            completedList.push({
              description: exp.description,
              amount: exp.amount,
              installmentLabel: instLabel,
              blockTitle: blkMeta?.shortName || exp.blockId,
            });
            changed = true;
          }
          continue;
        }

        const expectedNextInst = currInst + 1;
        const baseId = getBaseExpenseId(exp.id);
        let matchIdx = nextExpenses.findIndex((c) => getBaseExpenseId(c.id) === baseId);
        if (matchIdx === -1) {
          matchIdx = nextExpenses.findIndex(
            (c) => !currBaseIds.has(getBaseExpenseId(c.id)) && isSameInstallmentSeries(exp, c)
          );
        }

        if (matchIdx === -1) {
          const cleanPrevNotes =
            exp.notes && !exp.notes.includes('Última parcela') ? exp.notes : undefined;
          nextExpenses.push({
            ...exp,
            id: buildMonthExpenseId(exp.id, nextLedger.monthKey),
            description: updateDescriptionInstallmentLabel(
              exp.description,
              expectedNextInst,
              totInst
            ),
            dueDate: shiftDateToMonth(exp.dueDate, nextLedger.year, nextLedger.month),
            currentInstallment: expectedNextInst,
            totalInstallments: totInst,
            status: 'Pendente',
            isRecurringFixed: false,
            boletoSubType: exp.blockId === 'outras' ? 'variavel' : exp.boletoSubType,
            notes:
              expectedNextInst === totInst
                ? `Última parcela (${formatInstallment(expectedNextInst, totInst)}) — encerra neste mês!`
                : cleanPrevNotes,
          });
          changed = true;
        } else {
          const existingItem = nextExpenses[matchIdx];
          const expectedDesc = updateDescriptionInstallmentLabel(
            existingItem.description,
            expectedNextInst,
            totInst
          );
          if (
            existingItem.currentInstallment !== expectedNextInst ||
            existingItem.totalInstallments !== totInst ||
            existingItem.description !== expectedDesc
          ) {
            nextExpenses[matchIdx] = {
              ...existingItem,
              description: expectedDesc,
              currentInstallment: expectedNextInst,
              totalInstallments: totInst,
              isRecurringFixed: false,
              boletoSubType:
                existingItem.blockId === 'outras' ? 'variavel' : existingItem.boletoSubType,
              notes:
                expectedNextInst === totInst
                  ? `Última parcela (${formatInstallment(expectedNextInst, totInst)}) — encerra neste mês!`
                  : existingItem.notes,
            };
            changed = true;
          }
        }
        continue;
      }

      // Active Despesa Fixa: ensure it carries forward to nextLedger unless already present!
      if (isRecurringFixedExpense(exp)) {
        const matchFixedIdx = nextExpenses.findIndex((c) =>
          isSameFixedExpenseSeries(exp, c)
        );
        if (matchFixedIdx === -1) {
          nextExpenses.push({
            ...exp,
            id: buildMonthExpenseId(exp.id, nextLedger.monthKey),
            dueDate: shiftDateToMonth(exp.dueDate, nextLedger.year, nextLedger.month),
            status: 'Pendente',
            isRecurringFixed: true,
            boletoSubType: exp.blockId === 'outras' ? 'fixa' : exp.boletoSubType,
          });
          changed = true;
        }
      }
    }

    sorted[i + 1] = {
      ...nextLedger,
      customBlocks: mergedBlocks,
      customCategories: mergedCategories,
      expenses: nextExpenses,
      completedInstallmentsFromPrev: completedList,
    };
  }

  return { ledgers: sorted, changed };
}

export function isSameIncomeSeries(
  incA: { id: string; person: string; description: string },
  incB: { id: string; person: string; description: string }
): boolean {
  if (getBaseExpenseId(incA.id) === getBaseExpenseId(incB.id)) {
    return true;
  }
  if (incA.person !== incB.person) return false;
  const normA = normalizeDescriptionForSeriesMatch(incA.description);
  const normB = normalizeDescriptionForSeriesMatch(incB.description);
  return Boolean(normA && normA === normB);
}

export function applyIncomeChangeAcrossLedgers(
  rawLedgers: MonthLedger[],
  sourceMonthKey: string,
  incomeData: Omit<MonthLedger['incomes'][0], 'id'>,
  existingId: string | undefined,
  scope: 'this_month' | 'this_and_future'
): MonthLedger[] {
  const sourceLedger = rawLedgers.find((l) => l.monthKey === sourceMonthKey);
  const previousIncome = existingId
    ? sourceLedger?.incomes.find((i) => i.id === existingId)
    : undefined;

  const targetId = existingId || `inc-${Date.now()}`;
  const updatedSourceIncome = {
    ...incomeData,
    id: targetId,
  };
  const referenceForSeries = previousIncome || updatedSourceIncome;

  return rawLedgers.map((ledger) => {
    if (ledger.monthKey < sourceMonthKey) {
      return ledger;
    }

    if (ledger.monthKey === sourceMonthKey) {
      const existsInCurrent = existingId
        ? ledger.incomes.some((inc) => inc.id === existingId)
        : false;
      return {
        ...ledger,
        incomes: existsInCurrent
          ? ledger.incomes.map((inc) =>
              inc.id === existingId ? updatedSourceIncome : inc
            )
          : [...ledger.incomes, updatedSourceIncome],
      };
    }

    // Future months (> sourceMonthKey)
    if (scope !== 'this_and_future') {
      return ledger;
    }

    let matched = false;
    const updatedFutureIncomes = ledger.incomes.map((inc) => {
      if (
        isSameIncomeSeries(referenceForSeries, inc) ||
        isSameIncomeSeries(updatedSourceIncome, inc)
      ) {
        matched = true;
        return {
          ...inc,
          person: incomeData.person,
          description: incomeData.description,
          amount: incomeData.amount,
          date: shiftDateToMonth(incomeData.date, ledger.year, ledger.month),
        };
      }
      return inc;
    });

    if (!matched) {
      updatedFutureIncomes.push({
        id: buildMonthExpenseId(targetId, ledger.monthKey),
        person: incomeData.person,
        description: incomeData.description,
        amount: incomeData.amount,
        date: shiftDateToMonth(incomeData.date, ledger.year, ledger.month),
      });
    }

    return {
      ...ledger,
      incomes: updatedFutureIncomes,
    };
  });
}

export function removeExpenseSeriesFromLedgers(
  rawLedgers: MonthLedger[],
  sourceMonthKey: string,
  targetExpense: ExpenseItem
): MonthLedger[] {
  const hasInst =
    targetExpense.currentInstallment !== null &&
    targetExpense.totalInstallments !== null &&
    targetExpense.totalInstallments > 0;

  const isFixedTarget =
    !hasInst &&
    (isRecurringFixedExpense(targetExpense) ||
      (targetExpense.blockId === 'outras' &&
        getExpenseBoletoSubType(targetExpense) === 'fixa'));

  return rawLedgers.map((ledger) => {
    if (ledger.monthKey === sourceMonthKey) {
      return {
        ...ledger,
        expenses: ledger.expenses.filter((e) => e.id !== targetExpense.id),
      };
    }

    if (hasInst) {
      if (ledger.monthKey > sourceMonthKey) {
        // Remove unpaid future projections of this installment series
        return {
          ...ledger,
          expenses: ledger.expenses.filter(
            (e) => !(isSameInstallmentSeries(targetExpense, e) && e.status === 'Pendente')
          ),
        };
      }
      // For past months (< sourceMonthKey), cap totalInstallments = currentInstallment on the matching series
      return {
        ...ledger,
        expenses: ledger.expenses.map((e) => {
          if (
            isSameInstallmentSeries(targetExpense, e) &&
            e.currentInstallment !== null &&
            e.totalInstallments !== null &&
            e.currentInstallment < e.totalInstallments
          ) {
            return {
              ...e,
              totalInstallments: e.currentInstallment,
            };
          }
          return e;
        }),
      };
    }

    if (isFixedTarget) {
      if (ledger.monthKey > sourceMonthKey) {
        // When a Despesa Fixa is deleted in sourceMonthKey, remove it from all future months (> sourceMonthKey)
        return {
          ...ledger,
          expenses: ledger.expenses.filter(
            (e) => !isSameFixedExpenseSeries(targetExpense, e)
          ),
        };
      }
      // For past months (< sourceMonthKey): NEVER delete from past months!
      // Instead, keep boletoSubType: 'fixa' so it remains visible in past months' "Despesas Fixas" tab,
      // and set isRecurringFixed: false so forward cascade from past months won't re-create it in sourceMonthKey or later.
      return {
        ...ledger,
        expenses: ledger.expenses.map((e) => {
          if (isSameFixedExpenseSeries(targetExpense, e)) {
            return {
              ...e,
              boletoSubType: e.blockId === 'outras' ? 'fixa' : e.boletoSubType,
              isRecurringFixed: false,
            };
          }
          return e;
        }),
      };
    }

    return ledger;
  });
}



