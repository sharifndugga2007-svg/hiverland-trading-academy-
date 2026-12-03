import React, { useState } from 'react';
import {
  Download,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { CURRENCY_META, SCHEMA_PROFILES } from '../data/curriculum';
import {
  convertMinorUnitsInteger,
  formatMinorUnits,
} from '../hooks/useAcademyStorage';
import {
  CurrencyCode,
  FxRatesState,
  LedgerEntry,
  LedgerOutcome,
  MatrixColumn,
  SchemaProfileId,
} from '../types/academy';
import { TactileGlassCard } from './TactileGlassCard';

interface TrackingMatrixProps {
  activeSchemaProfile: SchemaProfileId;
  customColumns: MatrixColumn[];
  baseCurrency: CurrencyCode;
  fxRates: FxRatesState;
  entries: LedgerEntry[];
  onSelectSchemaProfile: (profileId: SchemaProfileId) => void;
  onAddCustomColumn: (label: string, type: MatrixColumn['type']) => void;
  onRemoveCustomColumn: (columnId: string) => void;
  onChangeBaseCurrency: (currency: CurrencyCode) => void;
  onUpdateFxRate: (currency: CurrencyCode, decimalRate: number) => void;
  onResetFxRates: () => void;
  onAddEntry: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => void;
  onDeleteEntry: (id: string) => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];

export const TrackingMatrix: React.FC<TrackingMatrixProps> = ({
  activeSchemaProfile,
  customColumns,
  baseCurrency,
  fxRates,
  entries,
  onSelectSchemaProfile,
  onAddCustomColumn,
  onRemoveCustomColumn,
  onChangeBaseCurrency,
  onUpdateFxRate,
  onResetFxRates,
  onAddEntry,
  onDeleteEntry,
}) => {
  const currentProfile =
    SCHEMA_PROFILES.find((p) => p.id === activeSchemaProfile) || SCHEMA_PROFILES[0];
  const allColumns = [...currentProfile.columns, ...customColumns];

  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [instrument, setInstrument] = useState<string>(currentProfile.defaultInstrument);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [amountInput, setAmountInput] = useState<string>('240.00');
  const [rMultipleInput, setRMultipleInput] = useState<string>('2.0');
  const [outcome, setOutcome] = useState<LedgerOutcome>('Win');
  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string>('');

  const [newColLabel, setNewColLabel] = useState<string>('');
  const [newColType, setNewColType] = useState<MatrixColumn['type']>('text');
  const [showFxPanel, setShowFxPanel] = useState<boolean>(false);

  const handleProfileChange = (profileId: SchemaProfileId) => {
    onSelectSchemaProfile(profileId);
    const nextProf = SCHEMA_PROFILES.find((p) => p.id === profileId);
    if (nextProf) {
      setInstrument(nextProf.defaultInstrument);
    }
  };

  const handleAddEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmt = parseFloat(amountInput);
    const safeAmt = Number.isFinite(parsedAmt) ? parsedAmt : 0;
    const factor = CURRENCY_META[currency].minorFactor;
    let minorUnits = Math.round(safeAmt * factor);
    if (outcome === 'Loss' && minorUnits > 0) {
      minorUnits = -minorUnits;
    }

    const parsedR = parseFloat(rMultipleInput);
    const safeR = Number.isFinite(parsedR) ? parsedR : 0;
    let rBps = Math.round(safeR * 100);
    if (outcome === 'Loss' && rBps > 0) {
      rBps = -rBps;
    }

    onAddEntry({
      date: date || new Date().toISOString().slice(0, 10),
      instrument: instrument.trim() || currentProfile.defaultInstrument,
      currency,
      amountMinorUnits: minorUnits,
      rMultipleBasisPoints: rBps,
      outcome,
      dynamicValues: { ...dynamicValues },
      note: note.trim(),
    });

    setNote('');
  };

  const handleLoadSampleEntries = () => {
    const samples: Omit<LedgerEntry, 'id' | 'createdAt'>[] = [
      {
        date: '2026-11-20',
        instrument: 'EUR/USD',
        currency: 'EUR',
        amountMinorUnits: -9500,
        rMultipleBasisPoints: -100,
        outcome: 'Loss',
        dynamicValues: {
          session: 'London Open',
          stop_pips: '18',
          setup_grade: 'A · Followed Rules',
        },
        note: 'Clean stop-out at structural invalidation; stayed under 1% risk.',
      },
      {
        date: '2026-11-22',
        instrument: 'GBP/USD',
        currency: 'GBP',
        amountMinorUnits: 21000,
        rMultipleBasisPoints: 250,
        outcome: 'Win',
        dynamicValues: {
          session: 'LDN-NY Overlap',
          stop_pips: '22',
          setup_grade: 'A · Followed Rules',
        },
        note: 'Limit order filled at higher-timeframe demand zone.',
      },
      {
        date: '2026-11-24',
        instrument: 'USD/JPY',
        currency: 'JPY',
        amountMinorUnits: 32500,
        rMultipleBasisPoints: 210,
        outcome: 'Win',
        dynamicValues: {
          session: 'New York',
          stop_pips: '25',
          setup_grade: 'A · Followed Rules',
        },
        note: 'Held through minor pullback; exited into opposing liquidity.',
      },
    ];
    samples.forEach((s) => onAddEntry(s));
  };

  const handleAddCustomColumnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColLabel.trim()) return;
    onAddCustomColumn(newColLabel, newColType);
    setNewColLabel('');
  };

  const chronological = [...entries].reverse();
  let runningBaseMinor = 0;
  let runningRBps = 0;
  const chartPoints = [{ label: 'Start', baseMinor: 0, rBps: 0 }];

  chronological.forEach((entry) => {
    const convertedMinor = convertMinorUnitsInteger(
      entry.amountMinorUnits,
      entry.currency,
      baseCurrency,
      fxRates.ratesPerUsdScaled
    );
    runningBaseMinor += convertedMinor;
    runningRBps += entry.rMultipleBasisPoints;
    chartPoints.push({
      label: entry.date,
      baseMinor: runningBaseMinor,
      rBps: runningRBps,
    });
  });

  const winCount = entries.filter((e) => e.outcome === 'Win').length;
  const decidedCount = entries.filter(
    (e) => e.outcome === 'Win' || e.outcome === 'Loss'
  ).length;
  const winRatePct = decidedCount > 0 ? (winCount / decidedCount) * 100 : 0;
  const avgRBps = entries.length > 0 ? Math.round(runningRBps / entries.length) : 0;

  const minorValues = chartPoints.map((p) => p.baseMinor);
  const minVal = Math.min(0, ...minorValues);
  const maxVal = Math.max(100, ...minorValues);
  const span = Math.max(maxVal - minVal, 1);
  const toX = (idx: number) =>
    28 + (idx / Math.max(chartPoints.length - 1, 1)) * 504;
  const toY = (val: number) => 145 - ((val - minVal) / span) * 115;
  const svgPolyline = chartPoints
    .map((p, idx) => `${toX(idx).toFixed(1)},${toY(p.baseMinor).toFixed(1)}`)
    .join(' ');
  const zeroY = toY(0);

  const handleExportLedgerCsv = () => {
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const headers = [
      'Date',
      'Instrument',
      'Outcome',
      'Input Currency',
      'Input Amount (Minor Units)',
      `Converted (${baseCurrency})`,
      'R-Multiple',
      ...allColumns.map((c) => c.label),
      'Note',
    ];
    const rows = entries.map((e) => {
      const converted = convertMinorUnitsInteger(
        e.amountMinorUnits,
        e.currency,
        baseCurrency,
        fxRates.ratesPerUsdScaled
      );
      return [
        escapeCsv(e.date),
        escapeCsv(e.instrument),
        escapeCsv(e.outcome),
        escapeCsv(e.currency),
        String(e.amountMinorUnits),
        escapeCsv(formatMinorUnits(converted, baseCurrency, true)),
        (e.rMultipleBasisPoints / 100).toFixed(2),
        ...allColumns.map((c) => escapeCsv(e.dynamicValues[c.id] || '')),
        escapeCsv(e.note),
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-path-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <TactileGlassCard accent="emerald" tiltStrength={1.2} className="p-6 sm:p-8 space-y-8">
      <div className="flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs text-neutral-400">
            Dynamic Matrix Engine · Integer Minor-Unit Storage · Cached Offline FX
          </p>
          <h3 className="font-display mt-1 text-xl sm:text-2xl font-bold text-white">
            Multi-Currency Ledger & Daily Tracking Matrix
          </h3>
          <p className="mt-1.5 text-sm text-neutral-300 max-w-2xl">
            Switch schema profiles to inject domain-specific tracking columns, log multi-currency results in exact integer minor units, and synthesize net equity in your base reporting currency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/75 p-1">
            {SCHEMA_PROFILES.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => handleProfileChange(profile.id)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  activeSchemaProfile === profile.id
                    ? 'liquid-btn-primary font-semibold'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {profile.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-neutral-800 bg-black p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-neutral-400">Net Synthesized ({baseCurrency})</span>
            <select
              aria-label="Base reporting currency"
              value={baseCurrency}
              onChange={(e) => onChangeBaseCurrency(e.target.value as CurrencyCode)}
              className="rounded border border-neutral-700 bg-neutral-950 px-2 py-0.5 font-mono text-xs text-white focus:border-white focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
            {formatMinorUnits(runningBaseMinor, baseCurrency, true)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {runningBaseMinor >= 0 ? '▲ Positive net balance' : '▼ Net drawdown'}
          </p>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-black p-5">
          <p className="text-xs text-neutral-400">Cumulative R-Multiple</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
            {runningRBps >= 0 ? '+' : ''}
            {(runningRBps / 100).toFixed(2)}R
          </p>
          <p className="mt-1 font-mono tabular-nums text-xs text-neutral-500">
            Avg {avgRBps >= 0 ? '+' : ''}
            {(avgRBps / 100).toFixed(2)}R per entry
          </p>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-black p-5">
          <p className="text-xs text-neutral-400">Win Rate (Closed Setups)</p>
          <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
            {winRatePct.toFixed(1)}%
          </p>
          <p className="mt-1 font-mono tabular-nums text-xs text-neutral-500">
            {winCount} wins · {decidedCount} closed · {entries.length} total
          </p>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-black p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-400">Offline FX Cache</span>
            <TrendingUp className="h-4 w-4 text-white" />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowFxPanel((v) => !v)}
              className="liquid-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{showFxPanel ? 'Hide FX Rates' : 'Inspect FX Rates'}</span>
            </button>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={handleExportLedgerCsv}
                className="liquid-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            )}
          </div>
          <p className="mt-2 font-mono tabular-nums text-[11px] text-neutral-500">
            Cached {new Date(fxRates.updatedAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {showFxPanel && (
        <div className="rounded-xl border border-neutral-800 bg-black p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
            <div>
              <h4 className="text-sm font-semibold text-white">
                Cached Reference Exchange Rates (Per 1.00 USD)
              </h4>
              <p className="text-xs text-neutral-400">
                Stored locally for offline calculations with zero paid API dependencies. Edit any rate to test currency sensitivity.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetFxRates}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 px-3 py-1.5 text-xs text-neutral-300 hover:border-white hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Restore Defaults</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {CURRENCIES.map((code) => {
              const rateVal = (fxRates.ratesPerUsdScaled[code] || 10000) / 10000;
              return (
                <div key={code}>
                  <label
                    htmlFor={`fx-rate-${code}`}
                    className="block text-xs font-medium text-neutral-300"
                  >
                    {code} / USD
                  </label>
                  <input
                    id={`fx-rate-${code}`}
                    type="number"
                    step={code === 'JPY' ? '0.1' : '0.001'}
                    disabled={code === 'USD'}
                    value={rateVal}
                    onChange={(e) => onUpdateFxRate(code, parseFloat(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 font-mono tabular-nums text-xs text-white disabled:opacity-50 focus:border-white focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleAddEntrySubmit}
          className="lg:col-span-5 rounded-xl border border-neutral-800 bg-black p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
            <h4 className="text-sm font-semibold text-white">
              Log Daily Matrix Entry
            </h4>
            <span className="text-[11px] text-neutral-400">{currentProfile.name}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ldg-date" className="block text-xs text-neutral-300">
                Date
              </label>
              <input
                id="ldg-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 font-mono tabular-nums text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ldg-inst" className="block text-xs text-neutral-300">
                Instrument / Pair
              </label>
              <input
                id="ldg-inst"
                type="text"
                value={instrument}
                onChange={(e) => setInstrument(e.target.value)}
                placeholder={currentProfile.defaultInstrument}
                className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 font-mono text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="ldg-outcome" className="block text-xs text-neutral-300">
                Outcome
              </label>
              <select
                id="ldg-outcome"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as LedgerOutcome)}
                className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
              >
                <option value="Win">Win</option>
                <option value="Loss">Loss</option>
                <option value="Breakeven">Breakeven</option>
                <option value="Observation">Observation</option>
              </select>
            </div>
            <div>
              <label htmlFor="ldg-curr" className="block text-xs text-neutral-300">
                Currency
              </label>
              <select
                id="ldg-curr"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-2 font-mono text-xs text-white focus:border-white focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ldg-amt" className="block text-xs text-neutral-300">
                Amount ({CURRENCY_META[currency].symbol})
              </label>
              <input
                id="ldg-amt"
                type="number"
                step={CURRENCY_META[currency].decimals === 0 ? '1' : '0.01'}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-2 font-mono tabular-nums text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ldg-r" className="block text-xs text-neutral-300">
                Result (R-Multiple)
              </label>
              <input
                id="ldg-r"
                type="number"
                step="0.1"
                value={rMultipleInput}
                onChange={(e) => setRMultipleInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 font-mono tabular-nums text-xs text-white focus:border-white focus:outline-none"
              />
            </div>

            {allColumns.slice(0, 1).map((col) => (
              <div key={col.id}>
                <label htmlFor={`dyn-${col.id}`} className="block text-xs text-neutral-300">
                  {col.label}
                </label>
                {col.type === 'select' && col.options ? (
                  <select
                    id={`dyn-${col.id}`}
                    value={dynamicValues[col.id] || col.options[0]}
                    onChange={(e) =>
                      setDynamicValues((prev) => ({ ...prev, [col.id]: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                  >
                    {col.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`dyn-${col.id}`}
                    type={col.type}
                    placeholder={col.placeholder}
                    value={dynamicValues[col.id] || ''}
                    onChange={(e) =>
                      setDynamicValues((prev) => ({ ...prev, [col.id]: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>

          {allColumns.length > 1 && (
            <div className="grid grid-cols-2 gap-3">
              {allColumns.slice(1).map((col) => (
                <div key={col.id}>
                  <label htmlFor={`dyn-${col.id}`} className="block text-xs text-neutral-300">
                    {col.label}
                  </label>
                  {col.type === 'select' && col.options ? (
                    <select
                      id={`dyn-${col.id}`}
                      value={dynamicValues[col.id] || col.options[0]}
                      onChange={(e) =>
                        setDynamicValues((prev) => ({
                          ...prev,
                          [col.id]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-2 text-xs text-white focus:border-white focus:outline-none"
                    >
                      {col.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`dyn-${col.id}`}
                      type={col.type}
                      placeholder={col.placeholder}
                      value={dynamicValues[col.id] || ''}
                      onChange={(e) =>
                        setDynamicValues((prev) => ({
                          ...prev,
                          [col.id]: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          <div>
            <label htmlFor="ldg-note" className="block text-xs text-neutral-300">
              Execution Reflection
            </label>
            <input
              id="ldg-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Rule adherence or setup observation..."
              className="mt-1 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="liquid-btn-primary w-full rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            Add Multi-Currency Entry
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl border border-neutral-800 bg-black p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <p className="text-xs font-medium text-neutral-400">
                  Automated Visual Analytics · Zero-Config Vector Canvas
                </p>
                <h4 className="mt-0.5 text-sm font-semibold text-white">
                  Cumulative Synthesized Liquidity Trajectory ({baseCurrency})
                </h4>
              </div>
              <span className="font-mono tabular-nums text-xs text-neutral-400">
                {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-800 bg-[#050505] py-10 px-4 text-center">
                <p className="text-sm font-medium text-neutral-200">
                  No ledger entries logged yet
                </p>
                <p className="mt-1 text-xs text-neutral-500 max-w-md">
                  Log a multi-currency setup on the left or load three realistic EUR, GBP, and JPY study entries to preview automatic integer FX synthesis.
                </p>
                <button
                  type="button"
                  onClick={handleLoadSampleEntries}
                  className="liquid-btn mt-4 rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Load 3 Sample Multi-Currency Entries
                </button>
              </div>
            ) : (
              <svg
                viewBox="0 0 560 175"
                className="w-full rounded-lg border border-neutral-800 bg-[#050505]"
                role="img"
                aria-label="Cumulative synthesized base-currency equity trajectory"
              >
                <line
                  x1="28"
                  y1={zeroY}
                  x2="532"
                  y2={zeroY}
                  stroke="#404040"
                  strokeDasharray="4 4"
                />
                <text
                  x="6"
                  y={zeroY + 3}
                  fill="#737373"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  0
                </text>
                <polyline
                  fill="none"
                  stroke={runningBaseMinor >= 0 ? '#FFFFFF' : '#737373'}
                  strokeWidth="2.5"
                  strokeDasharray={runningBaseMinor >= 0 ? undefined : '5 3'}
                  points={svgPolyline}
                />
                {chartPoints.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={toX(idx)}
                    cy={toY(pt.baseMinor)}
                    r="3.5"
                    fill="#FFFFFF"
                  />
                ))}
              </svg>
            )}
          </div>

          <div className="rounded-xl border border-neutral-800 bg-black p-5 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-white">
                Custom Metric Capture
              </h4>
              <p className="text-xs text-neutral-400">
                Inject non-standard columns on the fly (e.g., Batch ID, Spread Cost, or Emotional Score).
              </p>
            </div>

            <form onSubmit={handleAddCustomColumnSubmit} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newColLabel}
                onChange={(e) => setNewColLabel(e.target.value)}
                placeholder="New metric column name..."
                className="flex-1 min-w-[180px] rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
              />
              <select
                aria-label="Custom column data type"
                value={newColType}
                onChange={(e) => setNewColType(e.target.value as MatrixColumn['type'])}
                className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
              </select>
              <button
                type="submit"
                className="liquid-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Column</span>
              </button>
            </form>

            {customColumns.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {customColumns.map((col) => (
                  <span
                    key={col.id}
                    className="inline-flex items-center gap-2 rounded-md border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-neutral-200"
                  >
                    <span>
                      {col.label} ({col.type})
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveCustomColumn(col.id)}
                      aria-label={`Remove column ${col.label}`}
                      className="text-neutral-500 hover:text-white"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-black">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-800 text-neutral-400">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Instrument</th>
                <th className="px-4 py-3 font-medium">Outcome</th>
                <th className="px-4 py-3 font-medium text-right">Native Entry</th>
                <th className="px-4 py-3 font-medium text-right">
                  Synthesized ({baseCurrency})
                </th>
                <th className="px-4 py-3 font-medium text-right">R-Multiple</th>
                {allColumns.map((col) => (
                  <th key={col.id} className="px-4 py-3 font-medium">
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {entries.map((entry) => {
                const converted = convertMinorUnitsInteger(
                  entry.amountMinorUnits,
                  entry.currency,
                  baseCurrency,
                  fxRates.ratesPerUsdScaled
                );
                return (
                  <tr key={entry.id} className="hover:bg-neutral-900/50">
                    <td className="px-4 py-3 font-mono tabular-nums text-neutral-300 whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-white whitespace-nowrap">
                      {entry.instrument}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          entry.outcome === 'Win'
                            ? 'text-white'
                            : entry.outcome === 'Loss'
                              ? 'text-neutral-400'
                              : 'text-neutral-300'
                        }`}
                      >
                        {entry.outcome === 'Win'
                          ? '▲ Win'
                          : entry.outcome === 'Loss'
                            ? '▼ Loss'
                            : entry.outcome}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-neutral-300 whitespace-nowrap">
                      {formatMinorUnits(entry.amountMinorUnits, entry.currency, true)}{' '}
                      <span className="text-neutral-500">{entry.currency}</span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        converted >= 0 ? 'text-white' : 'text-neutral-400'
                      }`}
                    >
                      {formatMinorUnits(converted, baseCurrency, true)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-neutral-200 whitespace-nowrap">
                      {entry.rMultipleBasisPoints >= 0 ? '+' : ''}
                      {(entry.rMultipleBasisPoints / 100).toFixed(2)}R
                    </td>
                    {allColumns.map((col) => (
                      <td key={col.id} className="px-4 py-3 text-neutral-300 whitespace-nowrap">
                        {entry.dynamicValues[col.id] || '—'}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label="Delete ledger entry"
                        className="text-neutral-500 hover:text-white transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </TactileGlassCard>
  );
};
