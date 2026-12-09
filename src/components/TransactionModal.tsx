import React, { useState, useEffect } from 'react';
import { X, Plus, Pencil, Check, CalendarRange, Calendar } from 'lucide-react';
import {
  AccountBlockId,
  BoletoSubType,
  ExpenseCategory,
  ExpenseCategoryMeta,
  ExpenseItem,
  FamilyMember,
  IncomeItem,
  MonthLedger,
  PaymentStatus,
} from '../types/finance';
import {
  extractInstallmentFromDescription,
  getEffectiveBlocks,
  getEffectiveCategories,
  getExpenseBoletoSubType,
} from '../data/initialData';
import { formatCurrency } from '../utils/formatters';

export type IncomeUpdateScope = 'this_month' | 'this_and_future';

interface TransactionModalProps {
  isOpen: boolean;
  ledger: MonthLedger;
  initialMode: 'expense' | 'income';
  defaultBlockId?: AccountBlockId;
  defaultBoletoSubType?: BoletoSubType;
  defaultDueDate?: string;
  editingExpense?: ExpenseItem | null;
  editingIncome?: IncomeItem | null;
  onClose: () => void;
  onSaveExpense: (expense: Omit<ExpenseItem, 'id'>, existingId?: string) => void;
  onSaveIncome: (
    income: Omit<IncomeItem, 'id'>,
    existingId?: string,
    scope?: IncomeUpdateScope
  ) => void;
  onSaveCategory?: (category: ExpenseCategoryMeta, oldName?: string) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  ledger,
  initialMode,
  defaultBlockId = 'outras',
  defaultBoletoSubType = 'fixa',
  defaultDueDate = '2026-10-10',
  editingExpense,
  editingIncome,
  onClose,
  onSaveExpense,
  onSaveIncome,
  onSaveCategory,
}) => {
  const [mode, setMode] = useState<'expense' | 'income'>(initialMode);

  // Expense form states
  const [description, setDescription] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [blockId, setBlockId] = useState<AccountBlockId>(defaultBlockId);
  const [boletoSubType, setBoletoSubType] = useState<BoletoSubType>(defaultBoletoSubType);
  const [category, setCategory] = useState<ExpenseCategory>('Utilidades (Luz & Água)');
  const [status, setStatus] = useState<PaymentStatus>('Pendente');
  const [hasInstallments, setHasInstallments] = useState(false);
  const [currentInstallmentStr, setCurrentInstallmentStr] = useState('1');
  const [totalInstallmentsStr, setTotalInstallmentsStr] = useState('12');
  const [notes, setNotes] = useState('');

  // Inline quick category creation/edit states
  const [catEditorMode, setCatEditorMode] = useState<'none' | 'create' | 'edit'>('none');
  const [catEditorName, setCatEditorName] = useState('');

  // Income form states
  const [person, setPerson] = useState<FamilyMember>('Rodolfo');
  const [incDescription, setIncDescription] = useState('');
  const [incAmountStr, setIncAmountStr] = useState('');
  const [incDate, setIncDate] = useState(defaultDueDate);
  const [pendingIncomeConfirm, setPendingIncomeConfirm] = useState<{
    person: FamilyMember;
    description: string;
    amount: number;
    date: string;
    existingId?: string;
  } | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveBlocks = getEffectiveBlocks(ledger);
  const effectiveCategories = getEffectiveCategories(ledger);

  useEffect(() => {
    setErrorMsg(null);
    setCatEditorMode('none');
    setCatEditorName('');
    setPendingIncomeConfirm(null);
    if (editingExpense) {
      setMode('expense');
      setDescription(editingExpense.description);
      setAmountStr(String(editingExpense.amount));
      setDueDate(editingExpense.dueDate);
      setBlockId(editingExpense.blockId);
      setBoletoSubType(getExpenseBoletoSubType(editingExpense));
      setCategory(editingExpense.category);
      setStatus(editingExpense.status);
      const isInst =
        editingExpense.currentInstallment !== null &&
        editingExpense.totalInstallments !== null &&
        editingExpense.totalInstallments > 0;
      setHasInstallments(isInst);
      setCurrentInstallmentStr(
        editingExpense.currentInstallment ? String(editingExpense.currentInstallment) : '1'
      );
      setTotalInstallmentsStr(
        editingExpense.totalInstallments ? String(editingExpense.totalInstallments) : '12'
      );
      setNotes(editingExpense.notes || '');
    } else if (editingIncome) {
      setMode('income');
      setPerson(editingIncome.person);
      setIncDescription(editingIncome.description);
      setIncAmountStr(String(editingIncome.amount));
      setIncDate(editingIncome.date);
    } else {
      setMode(initialMode);
      setDescription('');
      setAmountStr('');
      setDueDate(defaultDueDate);
      setBlockId(defaultBlockId);
      setBoletoSubType(defaultBoletoSubType);
      setCategory(
        defaultBlockId === 'bradesco' || defaultBlockId === 'santander'
          ? 'Financeiro & Cartões'
          : defaultBlockId === 'caixa'
          ? 'Moradia & Financiamento'
          : defaultBlockId === 'outras' && defaultBoletoSubType === 'variavel'
          ? 'Consórcios & Patrimônio'
          : 'Utilidades (Luz & Água)'
      );
      setStatus('Pendente');
      setHasInstallments(
        defaultBlockId === 'outras' && defaultBoletoSubType === 'variavel'
      );
      setCurrentInstallmentStr('1');
      setTotalInstallmentsStr('12');
      setNotes('');

      setPerson('Rodolfo');
      setIncDescription('');
      setIncAmountStr('');
      setIncDate(defaultDueDate);
    }
  }, [
    isOpen,
    initialMode,
    defaultBlockId,
    defaultBoletoSubType,
    defaultDueDate,
    editingExpense,
    editingIncome,
  ]);

  if (!isOpen) return null;

  const parseCurrencyInput = (raw: string): number => {
    const normalized = raw.replace(/\s/g, '').replace(',', '.');
    const num = parseFloat(normalized);
    return isNaN(num) ? 0 : num;
  };

  const handleDescriptionChange = (value: string) => {
    setDescription(value);
    const detected = extractInstallmentFromDescription(value);
    if (detected) {
      setHasInstallments(true);
      setCurrentInstallmentStr(String(detected.currentInstallment));
      setTotalInstallmentsStr(String(detected.totalInstallments));
      if (blockId === 'outras') {
        setBoletoSubType('variavel');
      }
    }
  };

  const handleSelectBoletoSubType = (sub: BoletoSubType) => {
    setBoletoSubType(sub);
    if (sub === 'fixa' || sub === 'mensal') {
      setHasInstallments(false);
    } else if (sub === 'variavel') {
      setHasInstallments(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'expense') {
      if (!description.trim()) {
        setErrorMsg('Informe a descrição do gasto.');
        return;
      }
      const parsedAmount = parseCurrencyInput(amountStr);
      if (parsedAmount < 0) {
        setErrorMsg('O valor não pode ser negativo.');
        return;
      }

      let effectiveHasInstallments = hasInstallments;
      let currInst: number | null = null;
      let totalInst: number | null = null;

      if (!effectiveHasInstallments) {
        const detected = extractInstallmentFromDescription(description);
        if (detected) {
          effectiveHasInstallments = true;
          currInst = detected.currentInstallment;
          totalInst = detected.totalInstallments;
        }
      }

      if (effectiveHasInstallments) {
        if (currInst === null) {
          currInst = parseInt(currentInstallmentStr, 10) || 1;
        }
        if (totalInst === null) {
          totalInst = parseInt(totalInstallmentsStr, 10) || 1;
        }
        if (currInst > totalInst) {
          setErrorMsg('A parcela atual não pode ser maior que o total de parcelas.');
          return;
        }
      }

      const resolvedBoletoSubType: BoletoSubType | undefined =
        blockId === 'outras'
          ? effectiveHasInstallments
            ? 'variavel'
            : boletoSubType
          : undefined;

      const isRecurring =
        blockId === 'outras' &&
        !effectiveHasInstallments &&
        resolvedBoletoSubType === 'fixa';

      onSaveExpense(
        {
          description: description.trim(),
          amount: parsedAmount,
          dueDate,
          blockId,
          boletoSubType: resolvedBoletoSubType,
          category,
          status,
          currentInstallment: currInst,
          totalInstallments: totalInst,
          isRecurringFixed: isRecurring,
          notes: notes.trim() || undefined,
        },
        editingExpense?.id
      );
      onClose();
    } else {
      if (!incDescription.trim()) {
        setErrorMsg('Informe a descrição da entrada (ex: Salário, Pró-labore).');
        return;
      }
      const parsedIncAmount = parseCurrencyInput(incAmountStr);
      if (parsedIncAmount <= 0) {
        setErrorMsg('Informe um valor válido maior que zero para a entrada.');
        return;
      }

      // Show confirmation prompt asking if the user wants to update only this month or this month and all future months
      setPendingIncomeConfirm({
        person,
        description: incDescription.trim(),
        amount: parsedIncAmount,
        date: incDate,
        existingId: editingIncome?.id,
      });
    }
  };

  const handleConfirmIncomeScope = (scope: IncomeUpdateScope) => {
    if (!pendingIncomeConfirm) return;
    onSaveIncome(
      {
        person: pendingIncomeConfirm.person,
        description: pendingIncomeConfirm.description,
        amount: pendingIncomeConfirm.amount,
        date: pendingIncomeConfirm.date,
      },
      pendingIncomeConfirm.existingId,
      scope
    );
    setPendingIncomeConfirm(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 className="text-base font-semibold text-slate-900">
            {editingExpense
              ? 'Editar Despesa'
              : editingIncome
              ? 'Editar Entrada'
              : 'Novo Lançamento Financeiro'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg transition-colors"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!editingExpense && !editingIncome && (
          <div className="px-6 pt-4">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('expense')}
                className={`py-2 px-4 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'expense'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Despesa / Conta a Pagar
              </button>
              <button
                type="button"
                onClick={() => setMode('income')}
                className={`py-2 px-4 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === 'income'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Entrada / Receita da Casa
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
              {errorMsg}
            </div>
          )}

          {mode === 'expense' ? (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cartão, Conta Bancária ou Boletos e Fixas
                </label>
                <select
                  value={blockId}
                  onChange={(e) => setBlockId(e.target.value as AccountBlockId)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {effectiveBlocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id === 'outras'
                        ? 'Boletos e Fixas (Despesas Fixas, Gastos Mensais e Variáveis)'
                        : b.fullTitle}
                    </option>
                  ))}
                </select>
              </div>

              {blockId === 'outras' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Aba dentro de Boletos e Fixas
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => handleSelectBoletoSubType('fixa')}
                      className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        boletoSubType === 'fixa'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Despesa Fixa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectBoletoSubType('mensal')}
                      className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        boletoSubType === 'mensal'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Gasto Mensal
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectBoletoSubType('variavel')}
                      className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        boletoSubType === 'variavel'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Despesa Variável
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Descrição da Conta / Gasto
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Fit Energia, Consórcio..."
                    value={description}
                    onChange={(e) => handleDescriptionChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Categoria para Relatório
                    </label>
                    {onSaveCategory && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (catEditorMode === 'create') {
                              setCatEditorMode('none');
                            } else {
                              setCatEditorMode('create');
                              setCatEditorName('');
                            }
                          }}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors"
                          title="Criar nova categoria"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          Nova
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (catEditorMode === 'edit') {
                              setCatEditorMode('none');
                            } else {
                              setCatEditorMode('edit');
                              setCatEditorName(category);
                            }
                          }}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded transition-colors"
                          title="Renomear categoria selecionada"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                          Editar
                        </button>
                      </div>
                    )}
                  </div>
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value as ExpenseCategory);
                      if (catEditorMode === 'edit') {
                        setCatEditorName(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {effectiveCategories.map((cat) => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  {onSaveCategory && catEditorMode !== 'none' && (
                    <div className="mt-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5">
                      <input
                        type="text"
                        value={catEditorName}
                        onChange={(e) => setCatEditorName(e.target.value)}
                        placeholder={
                          catEditorMode === 'create'
                            ? 'Nome da nova categoria...'
                            : 'Novo nome da categoria...'
                        }
                        className="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = catEditorName.trim();
                          if (!trimmed) return;
                          const currentMeta = effectiveCategories.find(
                            (c) => c.name === category
                          );
                          const color =
                            catEditorMode === 'edit' && currentMeta
                              ? currentMeta.color
                              : '#0D9488';
                          onSaveCategory(
                            { name: trimmed, color },
                            catEditorMode === 'edit' ? category : undefined
                          );
                          setCategory(trimmed);
                          setCatEditorMode('none');
                          setCatEditorName('');
                        }}
                        className="inline-flex items-center gap-0.5 px-2 py-1 text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded transition-colors shrink-0"
                      >
                        <Check className="w-3 h-3" />
                        Salvar
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Data de Vencimento
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-700">
                    Modalidade de Cobrança
                  </span>
                  <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                    <button
                      type="button"
                      onClick={() => setHasInstallments(false)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        !hasInstallments
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sem Parcelas (---)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHasInstallments(true);
                        if (blockId === 'outras') {
                          setBoletoSubType('variavel');
                        }
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        hasInstallments
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Parcelada (Ex: 13/47)
                    </button>
                  </div>
                </div>

                {!hasInstallments && blockId === 'outras' && boletoSubType === 'fixa' && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-1 leading-snug">
                    <strong>Despesa Fixa Contínua:</strong> será repetida automaticamente em todos os meses seguintes. Só deixa de aparecer nos meses futuros se você apagá-la (sem apagar os meses passados).
                  </p>
                )}

                {hasInstallments && (
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg mt-2 space-y-2.5">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Parcela Atual
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={currentInstallmentStr}
                          onChange={(e) => setCurrentInstallmentStr(e.target.value)}
                          className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Total de Parcelas
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          value={totalInstallmentsStr}
                          onChange={(e) => setTotalInstallmentsStr(e.target.value)}
                          className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-emerald-900 font-medium leading-snug">
                      Ao salvar, as próximas parcelas (
                      {Math.min(
                        (parseInt(currentInstallmentStr, 10) || 1) + 1,
                        parseInt(totalInstallmentsStr, 10) || 1
                      )}
                      /{parseInt(totalInstallmentsStr, 10) || 1} até{' '}
                      {parseInt(totalInstallmentsStr, 10) || 1}/
                      {parseInt(totalInstallmentsStr, 10) || 1}) serão lançadas automaticamente
                      nas abas dos meses seguintes.
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status do Pagamento
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setStatus('Pendente')}
                      className={`py-1.5 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        status === 'Pendente'
                          ? 'bg-white text-red-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Pendente
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus('Pago')}
                      className={`py-1.5 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        status === 'Pago'
                          ? 'bg-white text-emerald-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Pago
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Observação (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Débito automático..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Integrante da Família
                  </label>
                  <select
                    value={person}
                    onChange={(e) => setPerson(e.target.value as FamilyMember)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="Rodolfo">Rodolfo</option>
                    <option value="Viviane">Viviane</option>
                    <option value="Família">Família (Conjunto)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Data de Recebimento
                  </label>
                  <input
                    type="date"
                    value={incDate}
                    onChange={(e) => setIncDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fonte de Renda / Informações
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Salário PM, Pró-labore..."
                    value={incDescription}
                    onChange={(e) => {
                      setIncDescription(e.target.value);
                      if (pendingIncomeConfirm) setPendingIncomeConfirm(null);
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Valor Recebido (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={incAmountStr}
                    onChange={(e) => {
                      setIncAmountStr(e.target.value);
                      if (pendingIncomeConfirm) setPendingIncomeConfirm(null);
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              {pendingIncomeConfirm && (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-emerald-950">
                      Como você deseja aplicar a alteração desta entrada ({pendingIncomeConfirm.person} — {pendingIncomeConfirm.description}:{' '}
                      <span className="font-mono">{formatCurrency(pendingIncomeConfirm.amount)}</span>)?
                    </p>
                    <p className="text-[11px] text-emerald-900 leading-relaxed">
                      Escolha se quer atualizar o valor deste recebimento de <strong>{ledger.label} em diante</strong> (alterando automaticamente todos os lançamentos seguintes) ou <strong>somente neste mês</strong>:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleConfirmIncomeScope('this_and_future')}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition-colors shadow-2xs"
                    >
                      <CalendarRange className="w-4 h-4 shrink-0" />
                      <span>Deste Mês em Diante</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirmIncomeScope('this_month')}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white hover:bg-slate-50 text-slate-800 border border-emerald-300 text-xs font-bold rounded-lg transition-colors"
                    >
                      <Calendar className="w-4 h-4 shrink-0 text-emerald-700" />
                      <span>Somente em {ledger.label}</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Cancelar
            </button>
            {!pendingIncomeConfirm && (
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Salvar Lançamento
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
