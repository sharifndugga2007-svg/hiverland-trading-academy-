import React, { useState } from 'react';
import { AlertTriangle, BookmarkPlus, CheckCircle2, Info, Layers, RotateCcw } from 'lucide-react';
import { LedgerEntry } from '../types/academy';
import { TactileGlassCard } from './TactileGlassCard';

interface PositionCalculatorProps {
  onSaveToNotes: (title: string, content: string) => void;
  onLogToMatrix?: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => void;
}

type AssetMode = 'forex' | 'index_crypto';

export const PositionCalculator: React.FC<PositionCalculatorProps> = ({
  onSaveToNotes,
  onLogToMatrix,
}) => {
  const [assetMode, setAssetMode] = useState<AssetMode>('forex');
  const [balance, setBalance] = useState<string>('10000');
  const [riskPct, setRiskPct] = useState<string>('1.0');
  const [stopDistance, setStopDistance] = useState<string>('20');
  const [pipValuePerLot, setPipValuePerLot] = useState<string>('10');
  const [pointValuePerUnit, setPointValuePerUnit] = useState<string>('1');
  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [loggedMatrixToast, setLoggedMatrixToast] = useState<boolean>(false);

  const numBalance = Math.max(0, parseFloat(balance) || 0);
  const numRiskPct = Math.max(0, Math.min(100, parseFloat(riskPct) || 0));
  const numStop = Math.max(0, parseFloat(stopDistance) || 0);
  const numPipVal = Math.max(0.01, parseFloat(pipValuePerLot) || 10);
  const numPointVal = Math.max(0.0001, parseFloat(pointValuePerUnit) || 1);

  const maxRiskAmount = numBalance * (numRiskPct / 100);

  let standardLots = 0;
  let unitsOrContracts = 0;
  if (numStop > 0) {
    if (assetMode === 'forex') {
      standardLots = maxRiskAmount / (numStop * numPipVal);
      unitsOrContracts = Math.round(standardLots * 100000);
    } else {
      unitsOrContracts = maxRiskAmount / (numStop * numPointVal);
    }
  }

  const miniLots = standardLots * 10;
  const microLots = standardLots * 100;

  const isHighRisk = numRiskPct > 2.0;
  const isModerateRisk = numRiskPct > 1.0 && numRiskPct <= 2.0;

  const rrMultiples = [1, 2, 3, 4];

  const handleReset = () => {
    setBalance('10000');
    setRiskPct('1.0');
    setStopDistance('20');
    setPipValuePerLot('10');
    setPointValuePerUnit('1');
  };

  const handleSaveNote = () => {
    const modeLabel = assetMode === 'forex' ? 'Forex' : 'Index / Crypto';
    const sizeText =
      assetMode === 'forex'
        ? `${standardLots.toFixed(2)} standard lots (${microLots.toFixed(0)} micro lots)`
        : `${unitsOrContracts.toFixed(2)} units/contracts`;
    const title = `Position Sizing Study (${modeLabel} · ${numRiskPct.toFixed(1)}% Risk)`;
    const content = [
      `Account Balance: $${numBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      `Risk Setting: ${numRiskPct.toFixed(2)}% ($${maxRiskAmount.toFixed(2)} max loss)`,
      `Stop-Loss Distance: ${numStop} ${assetMode === 'forex' ? 'pips' : 'points'}`,
      `Recommended Position Size: ${sizeText}`,
      `2R Target Profit: +$${(maxRiskAmount * 2).toFixed(2)} | 3R Target Profit: +$${(maxRiskAmount * 3).toFixed(2)}`,
    ].join('\n');
    onSaveToNotes(title, content);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleLogToMatrix = () => {
    if (!onLogToMatrix) return;
    const sizeText =
      assetMode === 'forex'
        ? `${standardLots.toFixed(2)} lots`
        : `${unitsOrContracts.toFixed(2)} units`;
    onLogToMatrix({
      date: new Date().toISOString().slice(0, 10),
      instrument: assetMode === 'forex' ? 'EUR/USD (Plan)' : 'NAS100 (Plan)',
      currency: 'USD',
      amountMinorUnits: 0,
      rMultipleBasisPoints: 0,
      outcome: 'Observation',
      dynamicValues: {
        stop_pips: String(numStop),
        points_risked: String(numStop),
        setup_grade: numRiskPct <= 1.0 ? 'A · Followed Rules' : 'B · Minor Hesitation',
      },
      note: `Pre-trade sizing: ${numRiskPct.toFixed(1)}% risk ($${maxRiskAmount.toFixed(2)}) · ${sizeText} · ${numStop} stop`,
    });
    setLoggedMatrixToast(true);
    setTimeout(() => setLoggedMatrixToast(false), 2500);
  };

  return (
    <TactileGlassCard accent="emerald" tiltStrength={1.8} className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="font-mono text-xs text-neutral-400">Interactive Study Tool · Zero External APIs</p>
          <h3 className="font-display mt-1 text-xl font-bold text-white">
            Position Size & Risk Calculator
          </h3>
          <p className="mt-1 text-sm text-neutral-300">
            Compute exact lot or unit size from your stop-loss distance before entering any simulated or study setup.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl bg-black/75 p-1 border border-white/15">
            <button
              type="button"
              onClick={() => setAssetMode('forex')}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                assetMode === 'forex'
                  ? 'liquid-btn-primary font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Forex Pairs
            </button>
            <button
              type="button"
              onClick={() => setAssetMode('index_crypto')}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                assetMode === 'index_crypto'
                  ? 'liquid-btn-primary font-semibold'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              Indices / Crypto
            </button>
          </div>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset calculator defaults"
            className="liquid-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <label htmlFor="calc-balance" className="block text-xs font-medium text-neutral-300">
              Account Balance (USD)
            </label>
            <input
              id="calc-balance"
              type="number"
              min={0}
              step={100}
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2.5 font-mono tabular-nums text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="calc-risk" className="text-xs font-medium text-neutral-300">
                Risk Per Trade (%)
              </label>
              <div className="flex items-center gap-1.5">
                {['0.5', '1.0', '1.5', '2.0'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRiskPct(preset)}
                    className={`rounded border px-2 py-0.5 font-mono tabular-nums text-[11px] transition-colors ${
                      riskPct === preset
                        ? 'border-white bg-white text-black font-semibold'
                        : 'border-neutral-700 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>
            <input
              id="calc-risk"
              type="number"
              min={0.1}
              max={25}
              step={0.1}
              value={riskPct}
              onChange={(e) => setRiskPct(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2.5 font-mono tabular-nums text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="calc-stop" className="block text-xs font-medium text-neutral-300">
              Stop-Loss Distance ({assetMode === 'forex' ? 'Pips' : 'Points / Price Units'})
            </label>
            <input
              id="calc-stop"
              type="number"
              min={0.1}
              step={1}
              value={stopDistance}
              onChange={(e) => setStopDistance(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2.5 font-mono tabular-nums text-sm text-white focus:border-white focus:outline-none"
            />
          </div>

          {assetMode === 'forex' ? (
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="calc-pip-val" className="text-xs font-medium text-neutral-300">
                  Pip Value per 1.00 Standard Lot ($)
                </label>
                <span className="text-[11px] text-neutral-500">Default $10/pip</span>
              </div>
              <input
                id="calc-pip-val"
                type="number"
                min={0.1}
                step={0.1}
                value={pipValuePerLot}
                onChange={(e) => setPipValuePerLot(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2.5 font-mono tabular-nums text-sm text-white focus:border-white focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="calc-point-val" className="block text-xs font-medium text-neutral-300">
                Dollar Value per 1.0 Point Move (per 1 unit/contract)
              </label>
              <input
                id="calc-point-val"
                type="number"
                min={0.01}
                step={0.1}
                value={pointValuePerUnit}
                onChange={(e) => setPointValuePerUnit(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-neutral-700 bg-black px-3.5 py-2.5 font-mono tabular-nums text-sm text-white focus:border-white focus:outline-none"
              />
            </div>
          )}

          <div
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs ${
              isHighRisk
                ? 'border-white bg-white text-black'
                : isModerateRisk
                  ? 'border-neutral-600 bg-black text-neutral-200'
                  : 'border-neutral-800 bg-black text-neutral-200'
            }`}
          >
            {isHighRisk ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-black" />
            ) : isModerateRisk ? (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-neutral-300" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-white" />
            )}
            <div>
              <p className="font-semibold">
                {isHighRisk
                  ? 'Warning: Excessive Risk Per Trade (> 2.0%)'
                  : isModerateRisk
                    ? 'Moderate Exposure (1.1%–2.0%)'
                    : 'Nominal Risk Discipline (<= 1.0%)'}
              </p>
              <p className="mt-0.5 opacity-85">
                {isHighRisk
                  ? 'Risking over 2% accelerates drawdown sharply during normal losing streaks. Consider reducing to 0.5%–1.0%.'
                  : isModerateRisk
                    ? 'Acceptable for high-conviction setups, though beginners retain more runway at 0.5%–1.0%.'
                    : 'Aligns with the 1% Capital Preservation Rule—survives a 10-loss streak with over 90% capital intact.'}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-neutral-800 bg-black p-5">
            <div>
              <p className="text-xs text-neutral-400">Suggested Max Risk Amount</p>
              <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-white">
                ${maxRiskAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="mt-1 text-xs font-mono tabular-nums text-neutral-400">
                {numRiskPct.toFixed(2)}% of ${numBalance.toLocaleString('en-US')}
              </p>
            </div>

            <div>
              <p className="text-xs text-neutral-400">
                {assetMode === 'forex' ? 'Recommended Lot Size' : 'Recommended Position Size'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-white">
                {assetMode === 'forex'
                  ? `${standardLots.toFixed(2)} lots`
                  : `${unitsOrContracts.toFixed(2)} units`}
              </p>
              <p className="mt-1 text-xs font-mono tabular-nums text-neutral-400">
                {assetMode === 'forex'
                  ? `${miniLots.toFixed(1)} mini · ${microLots.toFixed(0)} micro · ${unitsOrContracts.toLocaleString('en-US')} units`
                  : `${numStop} pts stop @ $${numPointVal}/pt`}
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-white">
                Risk-to-Reward (R:R) Target Scenarios
              </h4>
              <span className="text-xs text-neutral-400 font-mono tabular-nums">
                Base 1R = ${maxRiskAmount.toFixed(2)}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-black">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-neutral-800 text-neutral-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Target Ratio</th>
                    <th className="px-4 py-3 font-medium text-right">
                      {assetMode === 'forex' ? 'Target Pips' : 'Target Points'}
                    </th>
                    <th className="px-4 py-3 font-medium text-right">Potential Gain</th>
                    <th className="px-4 py-3 font-medium text-right">Account Gain</th>
                    <th className="px-4 py-3 font-medium text-right">Break-Even Win Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800 font-mono tabular-nums">
                  {rrMultiples.map((r) => {
                    const targetDist = numStop * r;
                    const potentialGain = maxRiskAmount * r;
                    const pctGain = numRiskPct * r;
                    const beWinRate = (1 / (1 + r)) * 100;
                    return (
                      <tr key={r} className="hover:bg-neutral-900/60">
                        <td className="px-4 py-3 font-semibold text-white">
                          1 : {r} ({r}R)
                        </td>
                        <td className="px-4 py-3 text-right text-neutral-300">
                          {targetDist.toFixed(1)}
                        </td>
                        <td className="px-4 py-3 text-right text-white font-semibold">
                          +${potentialGain.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3 text-right text-neutral-200">
                          +{pctGain.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 text-right text-neutral-400">
                          {beWinRate.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-neutral-500">
              Educational math reference only—verify broker contract specs on demo before practicing.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {onLogToMatrix && (
                <button
                  type="button"
                  onClick={handleLogToMatrix}
                  className="liquid-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>{loggedMatrixToast ? 'Logged to Tracking Matrix' : 'Log Setup to Matrix'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveNote}
                className="liquid-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>{savedToast ? 'Saved to Session Notes' : 'Save Setup to Session Notes'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </TactileGlassCard>
  );
};
