import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  Layers,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AccountBlockId,
  ExpenseCategory,
  ExpenseCategoryMeta,
  MonthLedger,
} from '../types/finance';
import {
  FinancialSummary,
  formatCurrency,
  formatDateBR,
  formatInstallment,
} from '../utils/formatters';
import {
  getEffectiveBlocks,
  getEffectiveCategories,
  getExpenseBoletoSubType,
} from '../data/initialData';

interface ReportsTabProps {
  ledger: MonthLedger;
  summary: FinancialSummary;
  onSaveCategory: (category: ExpenseCategoryMeta, oldName?: string) => void;
  onDeleteCategory: (categoryName: string) => void;
}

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

const CATEGORY_COLOR_PRESETS = [
  '#0F172A',
  '#1E40AF',
  '#0369A1',
  '#0D9488',
  '#047857',
  '#16A34A',
  '#D97706',
  '#EA580C',
  '#B91C1C',
  '#BE123C',
  '#7C3AED',
  '#4F46E5',
  '#475569',
];

function estimateEndMonthLabel(
  baseYear: number,
  baseMonth: number,
  currentInst: number,
  totalInst: number
): string {
  const remainingAfterThis = Math.max(0, totalInst - currentInst);
  if (remainingAfterThis === 0) {
    return `Encerra em ${MONTH_SHORT_PT[baseMonth - 1]}/${baseYear}`;
  }
  const totalMonthsFromZero = baseYear * 12 + (baseMonth - 1) + remainingAfterThis;
  const targetYear = Math.floor(totalMonthsFromZero / 12);
  const targetMonthIdx = totalMonthsFromZero % 12;
  return `${MONTH_SHORT_PT[targetMonthIdx]}/${targetYear}`;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  ledger,
  summary,
  onSaveCategory,
  onDeleteCategory,
}) => {
  const [activeReportSubTab, setActiveReportSubTab] = useState<
    'saldo_devedor' | 'categorias'
  >('saldo_devedor');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);
  const [selectedBlockFilter, setSelectedBlockFilter] = useState<AccountBlockId | 'all'>(
    'all'
  );

  // Category creation / editing state
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [editingOriginalName, setEditingOriginalName] = useState<string | null>(null);
  const [catNameInput, setCatNameInput] = useState('');
  const [catDescInput, setCatDescInput] = useState('');
  const [catColorInput, setCatColorInput] = useState('#047857');
  const [catFormError, setCatFormError] = useState<string | null>(null);

  const effectiveBlocks = getEffectiveBlocks(ledger);
  const effectiveCategories = getEffectiveCategories(ledger);

  const openNewCategoryForm = () => {
    setEditingOriginalName(null);
    setCatNameInput('');
    setCatDescInput('');
    setCatColorInput('#047857');
    setCatFormError(null);
    setShowCategoryManager(true);
  };

  const openEditCategoryForm = (cat: ExpenseCategoryMeta) => {
    setEditingOriginalName(cat.name);
    setCatNameInput(cat.name);
    setCatDescInput(cat.description || '');
    setCatColorInput(cat.color || '#0F172A');
    setCatFormError(null);
    setShowCategoryManager(true);
  };

  const handleCategoryFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCatFormError(null);
    const trimmedName = catNameInput.trim();
    if (!trimmedName) {
      setCatFormError('Informe o nome da categoria.');
      return;
    }

    const duplicate = effectiveCategories.some(
      (c) =>
        c.name.toLowerCase() === trimmedName.toLowerCase() &&
        (!editingOriginalName ||
          c.name.toLowerCase() !== editingOriginalName.toLowerCase())
    );
    if (duplicate) {
      setCatFormError('Já existe uma categoria com esse nome.');
      return;
    }

    onSaveCategory(
      {
        name: trimmedName,
        color: catColorInput || '#0F172A',
        description:
          catDescInput.trim() || `Gastos classificados em ${trimmedName}`,
      },
      editingOriginalName || undefined
    );

    if (editingOriginalName && selectedCategory === editingOriginalName) {
      setSelectedCategory(trimmedName);
    }

    setEditingOriginalName(null);
    setCatNameInput('');
    setCatDescInput('');
  };

  // Monthly breakdown by expense group for the Monthly Summary Report Card
  const cardsAndAccountsExpenses = ledger.expenses
    .filter((e) => e.blockId !== 'outras')
    .reduce((acc, e) => acc + e.amount, 0);

  const fixedBoletosExpenses = ledger.expenses
    .filter((e) => e.blockId === 'outras' && getExpenseBoletoSubType(e) === 'fixa')
    .reduce((acc, e) => acc + e.amount, 0);

  const variableBoletosExpenses = ledger.expenses
    .filter((e) => e.blockId === 'outras' && getExpenseBoletoSubType(e) === 'variavel')
    .reduce((acc, e) => acc + e.amount, 0);

  const monthlyBoletosExpenses = ledger.expenses
    .filter((e) => e.blockId === 'outras' && getExpenseBoletoSubType(e) === 'mensal')
    .reduce((acc, e) => acc + e.amount, 0);

  const isOverBudget = summary.totalExpenses > summary.totalIncome;
  const monthNetDifference = summary.totalIncome - summary.totalExpenses;
  const currentCashOnHand = summary.totalIncome - summary.totalPaid;
  const paidPctOfIncome =
    summary.totalIncome > 0
      ? Math.min(100, (summary.totalPaid / summary.totalIncome) * 100)
      : summary.totalPaid > 0
      ? 100
      : 0;
  const pendingPctOfIncome =
    summary.totalIncome > 0
      ? Math.min(100 - paidPctOfIncome, (summary.totalPending / summary.totalIncome) * 100)
      : summary.totalPending > 0
      ? 100 - paidPctOfIncome
      : 0;

  // Aggregate expenses by category
  const allCategoryStats = effectiveCategories.map((catMeta) => {
    const items = ledger.expenses.filter((e) => e.category === catMeta.name);
    const total = items.reduce((acc, i) => acc + i.amount, 0);
    const paid = items
      .filter((i) => i.status === 'Pago')
      .reduce((acc, i) => acc + i.amount, 0);
    const pending = items
      .filter((i) => i.status === 'Pendente')
      .reduce((acc, i) => acc + i.amount, 0);
    const pctOfExpenses =
      summary.totalExpenses > 0 ? (total / summary.totalExpenses) * 100 : 0;
    const pctOfIncome =
      summary.totalIncome > 0 ? (total / summary.totalIncome) * 100 : 0;

    return {
      ...catMeta,
      items,
      total,
      paid,
      pending,
      pctOfExpenses,
      pctOfIncome,
    };
  });

  const categoryStats = [...allCategoryStats].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    return b.items.length - a.items.length;
  });

  const activeCategoryObj =
    categoryStats.find((c) => c.name === selectedCategory) || categoryStats[0] || null;

  // All installment accounts with exact Saldo Devedor calculation
  const rawInstallmentItems = ledger.expenses.filter(
    (e) =>
      e.currentInstallment !== null &&
      e.totalInstallments !== null &&
      e.totalInstallments > 0
  );

  const enrichedInstallments = rawInstallmentItems
    .map((item) => {
      const curr = item.currentInstallment ?? 1;
      const tot = item.totalInstallments ?? 1;
      const isPaidThisMonth = item.status === 'Pago';

      const paidInstallmentsCount = isPaidThisMonth
        ? Math.min(tot, curr)
        : Math.max(0, curr - 1);
      const unpaidInstallmentsCount = Math.max(0, tot - paidInstallmentsCount);

      const totalContracted = tot * item.amount;
      const amountAlreadyPaid = paidInstallmentsCount * item.amount;
      const saldoDevedor = unpaidInstallmentsCount * item.amount;
      const progressPct = tot > 0 ? Math.min(100, (paidInstallmentsCount / tot) * 100) : 0;
      const blockMeta = effectiveBlocks.find((b) => b.id === item.blockId);

      return {
        ...item,
        curr,
        tot,
        paidInstallmentsCount,
        unpaidInstallmentsCount,
        totalContracted,
        amountAlreadyPaid,
        saldoDevedor,
        progressPct,
        blockShortName:
          item.blockId === 'outras'
            ? 'Despesas Variáveis (Boletos/Consórcios)'
            : blockMeta?.fullTitle || item.blockId,
      };
    })
    .filter((item) =>
      selectedBlockFilter === 'all' ? true : item.blockId === selectedBlockFilter
    )
    .sort((a, b) => b.saldoDevedor - a.saldoDevedor);

  const totalContractedAll = enrichedInstallments.reduce(
    (acc, i) => acc + i.totalContracted,
    0
  );
  const totalAlreadyPaidAll = enrichedInstallments.reduce(
    (acc, i) => acc + i.amountAlreadyPaid,
    0
  );
  const totalSaldoDevedorAll = enrichedInstallments.reduce(
    (acc, i) => acc + i.saldoDevedor,
    0
  );
  const totalMonthlyInstallmentFiltered = enrichedInstallments.reduce(
    (acc, i) => acc + i.amount,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tab Selector + Botão Gerenciar Categorias */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Relatórios Financeiros & Balanço Mensal — {ledger.label}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Confira se os gastos do mês ficaram dentro do saldo que entrou, o saldo devedor das parcelas e gerencie as categorias
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveReportSubTab('saldo_devedor')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeReportSubTab === 'saldo_devedor'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              Saldo Devedor & Balanço
            </button>
            <button
              type="button"
              onClick={() => setActiveReportSubTab('categorias')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeReportSubTab === 'categorias'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Gastos por Categoria ({effectiveCategories.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (showCategoryManager && !editingOriginalName) {
                setShowCategoryManager(false);
              } else {
                openNewCategoryForm();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-700" />
            <span>Criar / Editar Categorias</span>
          </button>
        </div>
      </div>

      {/* Category Creation & Editing Panel (when opened) */}
      {showCategoryManager && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold">
                {editingOriginalName
                  ? `Editando Categoria: "${editingOriginalName}"`
                  : 'Gerenciar Categorias de Gastos (Criar ou Editar)'}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Ao renomear uma categoria existente, todos os gastos lançados nela são atualizados automaticamente em todos os meses
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowCategoryManager(false);
                setEditingOriginalName(null);
                setCatFormError(null);
              }}
              className="p-1.5 text-slate-300 hover:text-white rounded-lg transition-colors"
              aria-label="Fechar gerenciador de categorias"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form to create or edit a category */}
            <form
              onSubmit={handleCategoryFormSubmit}
              className="lg:col-span-5 space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  {editingOriginalName ? 'Editar Categoria Selecionada' : 'Nova Categoria de Gasto'}
                </span>
                {editingOriginalName && (
                  <button
                    type="button"
                    onClick={openNewCategoryForm}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    + Mudar para Criar Nova
                  </button>
                )}
              </div>

              {catFormError && (
                <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
                  {catFormError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome da Categoria
                </label>
                <input
                  type="text"
                  placeholder="Ex: Alimentação & Mercado, Pets, Impostos..."
                  value={catNameInput}
                  onChange={(e) => setCatNameInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Descrição / Exemplos (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Supermercado, padaria, açougue e feira"
                  value={catDescInput}
                  onChange={(e) => setCatDescInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Cor no Relatório
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {CATEGORY_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCatColorInput(hex)}
                      className={`w-6 h-6 rounded-md border transition-transform ${
                        catColorInput.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-slate-900 scale-110 border-white'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={`Cor ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={catColorInput}
                    onChange={(e) => setCatColorInput(e.target.value)}
                    className="w-7 h-7 rounded cursor-pointer border border-slate-300 bg-white p-0.5"
                    title="Escolher outra cor"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {editingOriginalName && (
                  <button
                    type="button"
                    onClick={openNewCategoryForm}
                    className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancelar Edição
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  {editingOriginalName ? 'Salvar Alterações na Categoria' : 'Criar Categoria'}
                </button>
              </div>
            </form>

            {/* Existing categories list with quick Edit / Delete */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-900">
                    Categorias Cadastradas ({effectiveCategories.length}) — Clique em Editar para alterar
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {allCategoryStats.map((cat) => {
                    const isBeingEdited = editingOriginalName === cat.name;
                    return (
                      <div
                        key={cat.name}
                        className={`p-3 rounded-xl border flex items-start justify-between gap-2 transition-colors ${
                          isBeingEdited
                            ? 'bg-emerald-50/70 border-emerald-400'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-xs shrink-0"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {cat.name}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {cat.description}
                          </p>
                          <p className="text-[11px] font-mono text-slate-600 mt-1">
                            {cat.items.length} conta(s) neste mês · {formatCurrency(cat.total)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditCategoryForm(cat)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                            title={`Editar categoria ${cat.name}`}
                          >
                            <Edit3 className="w-3 h-3" />
                            Editar
                          </button>
                          {effectiveCategories.length > 1 && cat.name !== 'Outros & Jurídico' && (
                            <button
                              type="button"
                              onClick={() => onDeleteCategory(cat.name)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                              title={`Excluir categoria ${cat.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUADRO DE RELATÓRIO RESUMIDO DO MÊS (Entradas vs. Gastos) — Sempre visível acima do quadro de Saldo Devedor */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div
          className={`px-6 py-4 border-b flex flex-col md:flex-row md:items-center justify-between gap-3 ${
            isOverBudget
              ? 'bg-red-50/80 border-red-200'
              : 'bg-emerald-50/70 border-emerald-200'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                isOverBudget
                  ? 'bg-red-600 text-white'
                  : 'bg-emerald-700 text-white'
              }`}
            >
              {isOverBudget ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <TrendingUp className="w-4 h-4" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Relatório Resumido do Mês ({ledger.label}) — Entradas vs. Gastos
              </h3>
              <p
                className={`text-xs font-semibold mt-0.5 ${
                  isOverBudget ? 'text-red-800' : 'text-emerald-900'
                }`}
              >
                {isOverBudget ? (
                  <>
                    Atenção: Neste mês os gastos superaram o valor que entrou em{' '}
                    <span className="font-mono font-bold underline">
                      {formatCurrency(Math.abs(monthNetDifference))}
                    </span>{' '}
                    ({summary.expenseToIncomeRatio.toFixed(1)}% da renda comprometida).
                  </>
                ) : summary.totalIncome > 0 ? (
                  <>
                    Dentro do Orçamento: Os gastos deste mês estão abaixo do que entrou! Sobram{' '}
                    <span className="font-mono font-bold">
                      {formatCurrency(monthNetDifference)}
                    </span>{' '}
                    livres ({summary.savingsCapacityRatio.toFixed(1)}% das entradas).
                  </>
                ) : (
                  <>
                    Nenhuma entrada cadastrada neste mês ainda · Total de gastos lançados:{' '}
                    <span className="font-mono font-bold">
                      {formatCurrency(summary.totalExpenses)}
                    </span>
                    .
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="text-left md:text-right font-mono tabular-nums shrink-0">
            <span className="text-[11px] font-sans font-semibold text-slate-600 block">
              {isOverBudget
                ? 'Excesso de Gastos (Gastou a Mais que Entrou)'
                : 'Saldo Livre do Mês (Após Todos os Gastos)'}
            </span>
            <span
              className={`text-xl font-bold ${
                isOverBudget ? 'text-red-700' : 'text-emerald-800'
              }`}
            >
              {monthNetDifference >= 0
                ? `+ ${formatCurrency(monthNetDifference)}`
                : `- ${formatCurrency(Math.abs(monthNetDifference))}`}
            </span>
          </div>
        </div>

        {/* 4 Columns comparing Income, Expenses, Paid/Pending, and Net Balance */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Total que Entrou */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-600">
                  1. Tudo que Entrou no Mês
                </span>
                <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-emerald-700">
                  {formatCurrency(summary.totalIncome)}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-200/80 text-[11px] text-slate-600 font-mono tabular-nums space-y-0.5">
                <div className="flex justify-between">
                  <span className="font-sans">Rodolfo:</span>
                  <strong>{formatCurrency(summary.incomeByPerson.Rodolfo)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans">Viviane:</span>
                  <strong>{formatCurrency(summary.incomeByPerson.Viviane)}</strong>
                </div>
                {summary.incomeByPerson.Família > 0 && (
                  <div className="flex justify-between">
                    <span className="font-sans">Família:</span>
                    <strong>{formatCurrency(summary.incomeByPerson.Família)}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Total de Gastos do Mês */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-600">
                  2. Total de Gastos do Mês
                </span>
                <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900">
                  {formatCurrency(summary.totalExpenses)}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-200/80 text-[11px] text-slate-600 space-y-0.5">
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="font-sans">Contas lançadas:</span>
                  <strong>{ledger.expenses.length} contas</strong>
                </div>
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="font-sans">Comprometimento:</span>
                  <strong className={isOverBudget ? 'text-red-700' : 'text-slate-900'}>
                    {summary.expenseToIncomeRatio.toFixed(1)}% da renda
                  </strong>
                </div>
              </div>
            </div>

            {/* 3. Já Pago vs Falta Pagar */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-600">
                  3. Já Pago vs. Falta Pagar
                </span>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                  <div>
                    <span className="text-[10px] font-sans text-slate-500 block">
                      Já Pago
                    </span>
                    <span className="text-base font-bold text-emerald-700">
                      {formatCurrency(summary.totalPaid)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-sans text-slate-500 block">
                      Falta Pagar
                    </span>
                    <span className="text-base font-bold text-red-600">
                      {formatCurrency(summary.totalPending)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-200/80 text-[11px] text-slate-600 flex justify-between font-mono tabular-nums">
                <span className="font-sans">Caixa Hoje (Entrou − Pago):</span>
                <strong
                  className={
                    currentCashOnHand >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }
                >
                  {formatCurrency(currentCashOnHand)}
                </strong>
              </div>
            </div>

            {/* 4. Resultado Final do Mês (Sobra ou Falta) */}
            <div
              className={`p-4 border rounded-xl flex flex-col justify-between ${
                isOverBudget
                  ? 'bg-red-50/70 border-red-200'
                  : 'bg-emerald-50/60 border-emerald-200'
              }`}
            >
              <div>
                <span className="text-xs font-semibold text-slate-700">
                  4. Balanço Final (Entrou − Gastos)
                </span>
                <p
                  className={`mt-1.5 text-xl font-bold font-mono tabular-nums ${
                    isOverBudget ? 'text-red-700' : 'text-emerald-800'
                  }`}
                >
                  {monthNetDifference >= 0
                    ? `+ ${formatCurrency(monthNetDifference)}`
                    : `- ${formatCurrency(Math.abs(monthNetDifference))}`}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-200/80 text-[11px] text-slate-700">
                {isOverBudget ? (
                  <span className="font-semibold text-red-800">
                    Gastamos {formatCurrency(Math.abs(monthNetDifference))} a mais do que entrou
                  </span>
                ) : (
                  <span className="font-semibold text-emerald-900">
                    Sobra prevista após quitar 100% das contas
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Termômetro Visual Entradas vs Gastos + Resumo por Onde Saiu */}
          <div className="pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
              <span className="font-semibold text-slate-700">
                Termômetro do Mês: Proporção dos Gastos sobre o Saldo que Entrou
              </span>
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono tabular-nums">
                <span className="text-emerald-700 font-semibold">
                  Pago: {formatCurrency(summary.totalPaid)} ({paidPctOfIncome.toFixed(1)}%)
                </span>
                <span className="text-amber-700 font-semibold">
                  A Pagar: {formatCurrency(summary.totalPending)} (
                  {summary.totalIncome > 0
                    ? ((summary.totalPending / summary.totalIncome) * 100).toFixed(1)
                    : '0.0'}
                  %)
                </span>
              </div>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex border border-slate-200">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${paidPctOfIncome}%` }}
                title={`Já Pago: ${formatCurrency(summary.totalPaid)}`}
              />
              <div
                className={`h-full transition-all ${
                  isOverBudget ? 'bg-red-600' : 'bg-amber-500'
                }`}
                style={{ width: `${pendingPctOfIncome}%` }}
                title={`Falta Pagar: ${formatCurrency(summary.totalPending)}`}
              />
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">
                Onde estão os gastos deste mês:
              </span>
              <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                <span>
                  Cartões e Contas:{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(cardsAndAccountsExpenses)}
                  </strong>
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  Despesas Fixas:{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(fixedBoletosExpenses)}
                  </strong>
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  Parceladas / Variáveis:{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(variableBoletosExpenses)}
                  </strong>
                </span>
                {monthlyBoletosExpenses > 0 && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>
                      Gastos Mensais:{' '}
                      <strong className="text-slate-900">
                        {formatCurrency(monthlyBoletosExpenses)}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {activeReportSubTab === 'saldo_devedor' ? (
        <div className="space-y-6">
          {/* 4 KPI Cards for Installment Debt Balance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-slate-900 text-white border border-slate-900 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Saldo Devedor Total Restante</span>
                  <span className="font-mono tabular-nums text-red-400 font-semibold">
                    {enrichedInstallments.length} contas
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-white">
                  {formatCurrency(totalSaldoDevedorAll)}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300">
                <span>Soma de todas as parcelas a vencer</span>
              </div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Valor Total Já Quitado</span>
                  <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                    {totalContractedAll > 0
                      ? ((totalAlreadyPaidAll / totalContractedAll) * 100).toFixed(1)
                      : '0.0'}
                    % amortizado
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                  {formatCurrency(totalAlreadyPaidAll)}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Parcelas anteriores + pagas no mês</span>
              </div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Parcelas Neste Mês ({ledger.label})</span>
                  <span className="font-mono tabular-nums text-slate-700 font-medium">
                    Mensal
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {formatCurrency(totalMonthlyInstallmentFiltered)}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Comprometimento mensal com parcelas</span>
              </div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Valor Total Contratado</span>
                  <span className="text-slate-500">100% dos contratos</span>
                </div>
                <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {formatCurrency(totalContractedAll)}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Pago + Saldo Devedor</span>
              </div>
            </div>
          </div>

          {/* Filter by Block / Origin */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
              <button
                type="button"
                onClick={() => setSelectedBlockFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedBlockFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas as Origens ({rawInstallmentItems.length})
              </button>
              {effectiveBlocks.map((b) => {
                const count = rawInstallmentItems.filter((i) => i.blockId === b.id).length;
                if (count === 0) return null;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBlockFilter(b.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      selectedBlockFilter === b.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {b.id === 'outras' ? 'Despesas Variáveis' : b.shortName} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Saldo Devedor Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Saldo Devedor de Todas as Contas Parceladas ({enrichedInstallments.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  O saldo devedor considera todas as parcelas que ainda estão em aberto (se a parcela atual já foi marcada como Paga, ela já foi abatida do saldo devedor)
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <span className="text-xs text-slate-500 block font-sans">
                  Saldo Devedor Consolidado
                </span>
                <span className="text-base font-bold text-red-600">
                  {formatCurrency(totalSaldoDevedorAll)}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-100/60 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="py-3 px-6">Conta Parcelada / Origem</th>
                    <th className="py-3 px-3 text-center">No Mês</th>
                    <th className="py-3 px-3 text-center">Parcela Atual</th>
                    <th className="py-3 px-4">Progresso Pago</th>
                    <th className="py-3 px-3 text-center">Parcelas em Aberto</th>
                    <th className="py-3 px-3">Previsão de Término</th>
                    <th className="py-3 px-4 text-right">Valor da Parcela</th>
                    <th className="py-3 px-4 text-right">Total Já Pago</th>
                    <th className="py-3 px-6 text-right">Saldo Devedor Atual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {enrichedInstallments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-400">
                        Nenhuma conta parcelada encontrada para este filtro.
                      </td>
                    </tr>
                  ) : (
                    enrichedInstallments.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="font-bold text-slate-900">{item.description}</div>
                          <div className="text-[11px] text-slate-500">
                            <span>{item.blockShortName}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{item.category}</span>
                            <span aria-hidden="true"> · </span>
                            <span>Vence {formatDateBR(item.dueDate)}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              item.status === 'Pago' ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {item.status === 'Pago' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Pago
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5" />
                                A Pagar
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-center font-semibold text-slate-800 whitespace-nowrap">
                          {formatInstallment(item.curr, item.tot)}
                        </td>
                        <td className="py-3.5 px-4 min-w-[150px]">
                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 mb-1">
                            <span>{item.progressPct.toFixed(0)}% quitado</span>
                            <span>
                              {item.paidInstallmentsCount}/{item.tot}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${
                                item.unpaidInstallmentsCount === 0
                                  ? 'bg-emerald-600'
                                  : 'bg-slate-900'
                              }`}
                              style={{ width: `${item.progressPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-center whitespace-nowrap">
                          {item.unpaidInstallmentsCount === 0 ? (
                            <span className="font-semibold text-emerald-700">Quitado!</span>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              Faltam {item.unpaidInstallmentsCount}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {estimateEndMonthLabel(
                            ledger.year,
                            ledger.month,
                            item.curr,
                            item.tot
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrency(item.amount)}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-right font-semibold text-emerald-700 whitespace-nowrap">
                          {formatCurrency(item.amountAlreadyPaid)}
                        </td>
                        <td className="py-3.5 px-6 font-mono tabular-nums text-right font-bold text-red-600 whitespace-nowrap">
                          {item.saldoDevedor === 0
                            ? 'R$ 0,00 (Quitado)'
                            : formatCurrency(item.saldoDevedor)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono tabular-nums">
              <span className="font-sans font-semibold text-slate-300">
                TOTAIS CONSOLIDADOS DAS CONTAS PARCELADAS
              </span>
              <div className="flex flex-wrap items-center gap-6">
                <span>
                  Contratado:{' '}
                  <strong className="text-white">
                    {formatCurrency(totalContractedAll)}
                  </strong>
                </span>
                <span>
                  Já Pago:{' '}
                  <strong className="text-emerald-400">
                    {formatCurrency(totalAlreadyPaidAll)}
                  </strong>
                </span>
                <span className="text-sm">
                  Saldo Devedor Total:{' '}
                  <strong className="text-red-400">
                    {formatCurrency(totalSaldoDevedorAll)}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Category Breakdown & Drilldown */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 5 cols: Selected Category Drilldown */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Detalhamento da Categoria Selecionada
                </h3>
                {activeCategoryObj && (
                  <button
                    type="button"
                    onClick={() => openEditCategoryForm(activeCategoryObj)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar Categoria
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Clique em qualquer categoria ao lado para ver as contas correspondentes ou editá-la
              </p>
            </div>

            {activeCategoryObj && (
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: activeCategoryObj.color }}
                    />
                    <span className="text-xs font-bold text-slate-900">
                      {activeCategoryObj.name}
                    </span>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-bold text-slate-900">
                    {formatCurrency(activeCategoryObj.total)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mb-3">
                  {activeCategoryObj.description} · Representa{' '}
                  <strong className="font-mono">
                    {activeCategoryObj.pctOfExpenses.toFixed(1)}%
                  </strong>{' '}
                  das despesas e{' '}
                  <strong className="font-mono">
                    {activeCategoryObj.pctOfIncome.toFixed(1)}%
                  </strong>{' '}
                  da renda da casa.
                </p>

                <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                  {activeCategoryObj.items.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-slate-200/70">
                      Nenhum gasto lançado nesta categoria em {ledger.label}.
                    </div>
                  ) : (
                    activeCategoryObj.items.map((item) => {
                      const blockMeta = effectiveBlocks.find((b) => b.id === item.blockId);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between py-2 px-3 bg-slate-50 border border-slate-200/80 rounded-lg text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-800">
                              {item.description}
                            </span>
                            <span className="text-slate-400"> · </span>
                            <span className="text-slate-500">
                              {blockMeta?.shortName || item.blockId}
                            </span>
                            {item.currentInstallment && item.totalInstallments && (
                              <>
                                <span className="text-slate-400"> · </span>
                                <span className="font-mono text-slate-600">
                                  {formatInstallment(
                                    item.currentInstallment,
                                    item.totalInstallments
                                  )}
                                </span>
                              </>
                            )}
                          </div>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {item.amount > 0 ? formatCurrency(item.amount) : 'A definir'}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right 7 cols: Full Ranked Table by Category */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Ranking Mensal de Gastos por Categoria
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Peso de cada categoria sobre o total de despesas (
                    {formatCurrency(summary.totalExpenses)}) e sobre a renda (
                    {formatCurrency(summary.totalIncome)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewCategoryForm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova Categoria
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {categoryStats.map((cat, idx) => {
                  const isSelected = activeCategoryObj?.name === cat.name;
                  return (
                    <div
                      key={cat.name}
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-50 border-slate-300'
                          : 'bg-white border-slate-200/70 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-slate-400 font-semibold">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="font-bold text-slate-900">{cat.name}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500">
                            {cat.items.length} {cat.items.length === 1 ? 'conta' : 'contas'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
                          <span className="text-slate-500">
                            {cat.pctOfExpenses.toFixed(1)}% dos gastos
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-600">
                            {cat.pctOfIncome.toFixed(1)}% da renda
                          </span>
                          <span className="font-bold text-slate-900 text-sm">
                            {formatCurrency(cat.total)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditCategoryForm(cat);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-900 rounded transition-colors"
                            title={`Editar categoria ${cat.name}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${Math.max(cat.total > 0 ? 2 : 0, cat.pctOfExpenses)}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-slate-500">
                Maior categoria do mês:{' '}
                <strong className="text-slate-900">
                  {categoryStats[0]?.name} ({formatCurrency(categoryStats[0]?.total || 0)})
                </strong>
              </span>
              <span
                className={`font-mono tabular-nums font-bold ${
                  summary.familyProjectedBalance >= 0
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}
              >
                Margem Livre: {formatCurrency(summary.familyProjectedBalance)} (
                {summary.savingsCapacityRatio.toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
