import React, { useMemo, useState } from 'react';
import { useLang } from '../../utils/langContext';

export const UnitEconomicsTool: React.FC = () => {
  const { tx } = useLang();
  const [price, setPrice] = useState(2490);
  const [cogs, setCogs] = useState(780);
  const [commissionPct, setCommissionPct] = useState(19);
  const [logistics, setLogistics] = useState(165);
  const [buyoutPct, setBuyoutPct] = useState(82);
  const [acquiringPct, setAcquiringPct] = useState(1.5);
  const [taxPct, setTaxPct] = useState(6);
  const [adSpendPerOrder, setAdSpendPerOrder] = useState(180);
  const [fixedCostsMonth, setFixedCostsMonth] = useState(65000);

  const calcForPrice = (p: number) => {
    const buyoutRatio = Math.max(0.1, Math.min(1, buyoutPct / 100));
    const effLogistics = logistics / buyoutRatio; // reverse logistics on returns raises cost per sold unit
    const effAds = adSpendPerOrder / buyoutRatio;
    const commissionVal = (p * commissionPct) / 100;
    const acquiringVal = (p * acquiringPct) / 100;
    const taxVal = (p * taxPct) / 100;

    const totalVarCost = cogs + commissionVal + acquiringVal + taxVal + effLogistics + effAds;
    const netProfit = p - totalVarCost;
    const marginPct = p > 0 ? (netProfit / p) * 100 : 0;
    const roiPct = totalVarCost > 0 ? (netProfit / totalVarCost) * 100 : 0;
    const breakEvenUnits = netProfit > 0 ? Math.ceil(fixedCostsMonth / netProfit) : null;
    const breakEvenRev = breakEvenUnits !== null ? breakEvenUnits * p : null;

    return {
      effLogistics,
      effAds,
      commissionVal,
      acquiringVal,
      taxVal,
      totalVarCost,
      netProfit,
      marginPct,
      roiPct,
      breakEvenUnits,
      breakEvenRev,
    };
  };

  const metrics = useMemo(
    () => calcForPrice(price),
    [price, cogs, commissionPct, logistics, buyoutPct, acquiringPct, taxPct, adSpendPerOrder, fixedCostsMonth]
  );

  const scenarios = useMemo(
    () =>
      [-0.2, -0.1, 0, 0.1, 0.2].map((delta) => {
        const p = Math.max(1, Math.round(price * (1 + delta)));
        return { delta, price: p, ...calcForPrice(p) };
      }),
    [price, cogs, commissionPct, logistics, buyoutPct, acquiringPct, taxPct, adSpendPerOrder, fixedCostsMonth]
  );

  const applyPreset = (kind: 'mp' | 'ecom' | 'digital') => {
    if (kind === 'mp') {
      setPrice(2490);
      setCogs(780);
      setCommissionPct(19);
      setLogistics(165);
      setBuyoutPct(82);
      setAcquiringPct(1.5);
      setTaxPct(6);
      setAdSpendPerOrder(180);
      setFixedCostsMonth(65000);
    } else if (kind === 'ecom') {
      setPrice(4500);
      setCogs(1900);
      setCommissionPct(0);
      setLogistics(320);
      setBuyoutPct(95);
      setAcquiringPct(2.2);
      setTaxPct(6);
      setAdSpendPerOrder(450);
      setFixedCostsMonth(120000);
    } else {
      setPrice(1990);
      setCogs(120);
      setCommissionPct(0);
      setLogistics(0);
      setBuyoutPct(100);
      setAcquiringPct(2.8);
      setTaxPct(6);
      setAdSpendPerOrder(480);
      setFixedCostsMonth(90000);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => applyPreset('mp')}
          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          WB / Ozon
        </button>
        <button
          type="button"
          onClick={() => applyPreset('ecom')}
          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          {tx('Интернет-магазин')}
        </button>
        <button
          type="button"
          onClick={() => applyPreset('digital')}
          className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          {tx('Цифровой продукт / SaaS')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Inputs */}
        <div className="lg:col-span-1 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3 text-xs">
          {[
            { label: tx('Цена продажи'), val: price, set: setPrice, step: 50 },
            { label: tx('Себестоимость (COGS)'), val: cogs, set: setCogs, step: 20 },
            { label: tx('Комиссия площадки (%)'), val: commissionPct, set: setCommissionPct, step: 0.5 },
            { label: tx('Логистика и сборка'), val: logistics, set: setLogistics, step: 10 },
            { label: tx('Процент выкупа (%)'), val: buyoutPct, set: setBuyoutPct, step: 1 },
            { label: tx('Эквайринг (%)'), val: acquiringPct, set: setAcquiringPct, step: 0.1 },
            { label: tx('Налог (%)'), val: taxPct, set: setTaxPct, step: 0.5 },
            { label: tx('Реклама на заказ'), val: adSpendPerOrder, set: setAdSpendPerOrder, step: 20 },
            { label: tx('Фиксированные расходы / мес'), val: fixedCostsMonth, set: setFixedCostsMonth, step: 1000 },
          ].map((field) => (
            <div key={field.label} className="flex items-center justify-between gap-3">
              <label className="text-zinc-600 dark:text-zinc-300">{field.label}</label>
              <input
                type="number"
                step={field.step}
                value={field.val}
                onChange={(e) => field.set(Number(e.target.value))}
                className="w-28 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-right font-mono tabular-nums"
              />
            </div>
          ))}
        </div>

        {/* Outputs & Sensitivity Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('Чистая прибыль с ед.')}</p>
              <p
                className={`text-xl font-mono tabular-nums font-semibold mt-0.5 ${
                  metrics.netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                }`}
              >
                {metrics.netProfit.toFixed(0)}
              </p>
            </div>
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('Маржинальность')}</p>
              <p className="text-xl font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                {metrics.marginPct.toFixed(1)}%
              </p>
            </div>
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">ROI</p>
              <p className="text-xl font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                {metrics.roiPct.toFixed(1)}%
              </p>
            </div>
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('Расходы на 1 ед.')}</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                {metrics.totalVarCost.toFixed(0)}
              </p>
            </div>
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('Точка безубыточности (шт)')}</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                {metrics.breakEvenUnits !== null ? metrics.breakEvenUnits.toLocaleString() : '∞'}
              </p>
            </div>
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('Выручка безубыточности')}</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                {metrics.breakEvenRev !== null ? metrics.breakEvenRev.toLocaleString() : '∞'}
              </p>
            </div>
          </div>

          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {tx('Сценарии изменения цены продажи')}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                    <th className="py-2 text-left font-medium">{tx('Сдвиг цены')}</th>
                    <th className="py-2 text-right font-medium">{tx('Цена')}</th>
                    <th className="py-2 text-right font-medium">{tx('Прибыль / ед.')}</th>
                    <th className="py-2 text-right font-medium">{tx('Маржа')}</th>
                    <th className="py-2 text-right font-medium">{tx('Безубыт. (шт)')}</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((row) => (
                    <tr
                      key={row.delta}
                      className={`border-b border-zinc-100 dark:border-zinc-800/70 font-mono tabular-nums ${
                        row.delta === 0 ? 'bg-blue-50/50 dark:bg-blue-950/20 font-medium' : ''
                      }`}
                    >
                      <td className="py-2 text-left">
                        {row.delta > 0 ? `+${row.delta * 100}%` : row.delta === 0 ? tx('Текущая') : `${row.delta * 100}%`}
                      </td>
                      <td className="py-2 text-right">{row.price}</td>
                      <td
                        className={`py-2 text-right ${
                          row.netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                        }`}
                      >
                        {row.netProfit.toFixed(0)}
                      </td>
                      <td className="py-2 text-right">{row.marginPct.toFixed(1)}%</td>
                      <td className="py-2 text-right">
                        {row.breakEvenUnits !== null ? row.breakEvenUnits : '∞'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
