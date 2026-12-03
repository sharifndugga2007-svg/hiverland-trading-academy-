import { useCallback, useEffect, useState } from 'react';
import {
  CURRENCY_META,
  DEFAULT_CHECKLIST,
  DEFAULT_FX_RATES,
} from '../data/curriculum';
import {
  AcademyStorageState,
  ChecklistItem,
  CurrencyCode,
  LedgerEntry,
  MatrixColumn,
  SchemaProfileId,
  SessionNote,
  WaitlistEntry,
} from '../types/academy';

const STORAGE_KEY = 'hiverland_academy_v1';
const LEGACY_STORAGE_KEY = 'trading_academy_beta_v1';

/**
 * Pure integer conversion between currencies using scaled rates (10,000 = 1.0000 per USD).
 * Converts minor units of `fromCurrency` into minor units of `toCurrency` without float drift.
 */
export function convertMinorUnitsInteger(
  amountMinorUnits: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  ratesPerUsdScaled: Record<CurrencyCode, number>
): number {
  const fromMeta = CURRENCY_META[fromCurrency];
  const toMeta = CURRENCY_META[toCurrency];
  if (!fromMeta || !toMeta) return Math.round(amountMinorUnits || 0);
  if (fromCurrency === toCurrency) return Math.round(amountMinorUnits);
  const fromFactor = fromMeta.minorFactor;
  const toFactor = toMeta.minorFactor;
  const fromRate = Math.max(1, ratesPerUsdScaled?.[fromCurrency] || 10000);
  const toRate = Math.max(1, ratesPerUsdScaled?.[toCurrency] || 10000);

  // Use BigInt for intermediate integer multiplication to prevent precision loss
  const numerator =
    BigInt(Math.round(amountMinorUnits)) * BigInt(toRate) * BigInt(toFactor);
  const denominator = BigInt(fromRate) * BigInt(fromFactor);
  // Half-away-from-zero integer rounding
  const absNum = numerator < 0n ? -numerator : numerator;
  const rounded = (absNum + denominator / 2n) / denominator;
  return Number(numerator < 0n ? -rounded : rounded);
}

export function formatMinorUnits(
  minorUnits: number,
  currency: CurrencyCode,
  includePlus = false
): string {
  const meta = CURRENCY_META[currency] || CURRENCY_META.USD;
  const sign = minorUnits < 0 ? '-' : includePlus && minorUnits > 0 ? '+' : '';
  const absMinor = Math.abs(Math.round(minorUnits || 0));
  if (meta.decimals === 0) {
    return `${sign}${meta.symbol}${absMinor.toLocaleString('en-US')}`;
  }
  const major = Math.floor(absMinor / meta.minorFactor);
  const frac = absMinor % meta.minorFactor;
  const fracStr = String(frac).padStart(meta.decimals, '0');
  return `${sign}${meta.symbol}${major.toLocaleString('en-US')}.${fracStr}`;
}

const getInitialState = (): AcademyStorageState => {
  const fallback: AcademyStorageState = {
    completedModuleIds: [],
    quizAnswers: {},
    checklist: DEFAULT_CHECKLIST,
    notes: [],
    waitlist: [],
    activeSchemaProfile: 'fx_intraday',
    customColumns: [],
    baseCurrency: 'USD',
    fxRates: DEFAULT_FX_RATES,
    ledgerEntries: [],
  };

  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AcademyStorageState>;
    return {
      completedModuleIds: Array.isArray(parsed.completedModuleIds)
        ? parsed.completedModuleIds
        : [],
      quizAnswers:
        parsed.quizAnswers && typeof parsed.quizAnswers === 'object'
          ? parsed.quizAnswers
          : {},
      checklist:
        Array.isArray(parsed.checklist) && parsed.checklist.length > 0
          ? parsed.checklist
          : DEFAULT_CHECKLIST,
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      waitlist: Array.isArray(parsed.waitlist) ? parsed.waitlist : [],
      activeSchemaProfile: parsed.activeSchemaProfile || 'fx_intraday',
      customColumns: Array.isArray(parsed.customColumns)
        ? parsed.customColumns
        : [],
      baseCurrency: parsed.baseCurrency || 'USD',
      fxRates:
        parsed.fxRates && parsed.fxRates.ratesPerUsdScaled
          ? parsed.fxRates
          : DEFAULT_FX_RATES,
      ledgerEntries: Array.isArray(parsed.ledgerEntries)
        ? parsed.ledgerEntries
        : [],
    };
  } catch {
    return fallback;
  }
};

export function useAcademyStorage() {
  const [state, setState] = useState<AcademyStorageState>(getInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const toggleModuleCompleted = useCallback((moduleId: string) => {
    setState((prev) => {
      const exists = prev.completedModuleIds.includes(moduleId);
      return {
        ...prev,
        completedModuleIds: exists
          ? prev.completedModuleIds.filter((id) => id !== moduleId)
          : [...prev.completedModuleIds, moduleId],
      };
    });
  }, []);

  const setQuizAnswer = useCallback((questionId: string, optionIndex: number) => {
    setState((prev) => ({
      ...prev,
      quizAnswers: {
        ...prev.quizAnswers,
        [questionId]: optionIndex,
      },
    }));
  }, []);

  const resetQuiz = useCallback(() => {
    setState((prev) => ({
      ...prev,
      quizAnswers: {},
    }));
  }, []);

  const toggleChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    }));
  }, []);

  const addChecklistItem = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const newItem: ChecklistItem = {
      id: `chk-${Date.now()}`,
      text: trimmed,
      completed: false,
      isCustom: true,
    };
    setState((prev) => ({
      ...prev,
      checklist: [...prev.checklist, newItem],
    }));
  }, []);

  const removeChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((item) => item.id !== id),
    }));
  }, []);

  const addNote = useCallback((title: string, content: string) => {
    const now = new Date().toISOString();
    const newNote: SessionNote = {
      id: `note-${Date.now()}`,
      title: title.trim() || 'Untitled Study Note',
      content: content.trim(),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
    }));
    return newNote.id;
  }, []);

  const updateNote = useCallback((id: string, title: string, content: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id
          ? {
              ...n,
              title: title.trim() || 'Untitled Study Note',
              content,
              updatedAt: now,
            }
          : n
      ),
    }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const addWaitlistEntry = useCallback(
    (entry: Omit<WaitlistEntry, 'id' | 'submittedAt'>) => {
      const record: WaitlistEntry = {
        ...entry,
        id: `wl-${Date.now()}`,
        submittedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        waitlist: [record, ...prev.waitlist],
      }));
      return record;
    },
    []
  );

  const removeWaitlistEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      waitlist: prev.waitlist.filter((w) => w.id !== id),
    }));
  }, []);

  // Multi-Currency Ledger & Dynamic Matrix actions
  const setSchemaProfile = useCallback((profileId: SchemaProfileId) => {
    setState((prev) => ({
      ...prev,
      activeSchemaProfile: profileId,
    }));
  }, []);

  const addCustomColumn = useCallback(
    (label: string, type: MatrixColumn['type']) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      const col: MatrixColumn = {
        id: `custom_${Date.now()}`,
        label: trimmed,
        type,
        placeholder: type === 'number' ? '0' : 'Enter value',
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customColumns: [...prev.customColumns, col],
      }));
    },
    []
  );

  const removeCustomColumn = useCallback((columnId: string) => {
    setState((prev) => ({
      ...prev,
      customColumns: prev.customColumns.filter((c) => c.id !== columnId),
    }));
  }, []);

  const setBaseCurrency = useCallback((currency: CurrencyCode) => {
    setState((prev) => ({
      ...prev,
      baseCurrency: currency,
    }));
  }, []);

  const updateFxRate = useCallback((currency: CurrencyCode, decimalRate: number) => {
    if (currency === 'USD' || !(decimalRate > 0)) return;
    const scaled = Math.max(1, Math.round(decimalRate * 10000));
    setState((prev) => ({
      ...prev,
      fxRates: {
        ratesPerUsdScaled: {
          ...prev.fxRates.ratesPerUsdScaled,
          [currency]: scaled,
        },
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const resetFxRates = useCallback(() => {
    setState((prev) => ({
      ...prev,
      fxRates: {
        ...DEFAULT_FX_RATES,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const addLedgerEntry = useCallback(
    (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => {
      const record: LedgerEntry = {
        ...entry,
        id: `ldg-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        ledgerEntries: [record, ...prev.ledgerEntries],
      }));
      return record;
    },
    []
  );

  const deleteLedgerEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      ledgerEntries: prev.ledgerEntries.filter((e) => e.id !== id),
    }));
  }, []);

  const resetStudyProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      completedModuleIds: [],
      quizAnswers: {},
      checklist: DEFAULT_CHECKLIST,
      notes: [],
      ledgerEntries: [],
      customColumns: [],
    }));
  }, []);

  const exportStudyDataJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'Hiverland Academy',
      completedModuleIds: state.completedModuleIds,
      quizAnswers: state.quizAnswers,
      checklist: state.checklist,
      notes: state.notes,
      baseCurrency: state.baseCurrency,
      activeSchemaProfile: state.activeSchemaProfile,
      customColumns: state.customColumns,
      ledgerEntries: state.ledgerEntries,
    };
    return JSON.stringify(payload, null, 2);
  }, [state]);

  return {
    state,
    toggleModuleCompleted,
    setQuizAnswer,
    resetQuiz,
    toggleChecklistItem,
    addChecklistItem,
    removeChecklistItem,
    addNote,
    updateNote,
    deleteNote,
    addWaitlistEntry,
    removeWaitlistEntry,
    setSchemaProfile,
    addCustomColumn,
    removeCustomColumn,
    setBaseCurrency,
    updateFxRate,
    resetFxRates,
    addLedgerEntry,
    deleteLedgerEntry,
    resetStudyProgress,
    exportStudyDataJson,
  };
}
