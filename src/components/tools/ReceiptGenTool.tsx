import React, { useEffect, useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download, Loader2, Plus, Trash2 } from 'lucide-react';
import { downloadBlob } from '../../utils/format';
import { formatMoney } from '../../utils/rubWords';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

interface ReceiptItem {
  id: string;
  name: string;
  qty: number;
  price: number;
}

const getDefaultReceipt = (lang: Lang) =>
  lang === 'ru'
    ? {
        receiptNo: 'Ч-0048',
        seller: 'ИП Соколова Марина Андреевна',
        inn: '772401234567',
        address: 'г. Москва, ул. Тверская, д. 14',
        buyer: 'Частный клиент',
        currency: '₽',
        items: [
          { id: '1', name: 'Клавиатура механическая компактная', qty: 1, price: 6900 },
          { id: '2', name: 'Кабель USB-C плетёный 1.5 м', qty: 2, price: 650 },
        ],
      }
    : {
        receiptNo: 'R-0048',
        seller: 'Northstar Studio LLC',
        inn: '94-3829104',
        address: '548 Market St, San Francisco, CA',
        buyer: 'Walk-in Client',
        currency: '$',
        items: [
          { id: '1', name: 'Compact Mechanical Keyboard', qty: 1, price: 89 },
          { id: '2', name: 'Braided USB-C Cable 1.5m', qty: 2, price: 14 },
        ],
      };

export const ReceiptGenTool: React.FC = () => {
  const { lang, tx } = useLang();
  const initial = getDefaultReceipt(lang);
  const [receiptNo, setReceiptNo] = useState(initial.receiptNo);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [seller, setSeller] = useState(initial.seller);
  const [inn, setInn] = useState(initial.inn);
  const [address, setAddress] = useState(initial.address);
  const [buyer, setBuyer] = useState(initial.buyer);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash' | 'sbp'>('card');
  const [discountPct, setDiscountPct] = useState(0);
  const [currency, setCurrency] = useState(initial.currency);
  const [items, setItems] = useState<ReceiptItem[]>(initial.items);
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!edited) {
      const next = getDefaultReceipt(lang);
      setReceiptNo(next.receiptNo);
      setSeller(next.seller);
      setInn(next.inn);
      setAddress(next.address);
      setBuyer(next.buyer);
      setCurrency(next.currency);
      setItems(next.items);
    }
  }, [lang, edited]);

  const subtotal = useMemo(
    () => items.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.price) || 0), 0),
    [items]
  );
  const discountVal = useMemo(() => (subtotal * Math.max(0, Math.min(100, discountPct))) / 100, [subtotal, discountPct]);
  const total = Math.max(0, subtotal - discountVal);

  const paymentLabel =
    paymentMethod === 'card'
      ? tx('Банковская карта')
      : paymentMethod === 'cash'
        ? tx('Наличные')
        : tx('СБП / Перевод');

  const exportPdf = async () => {
    setBusy(true);
    try {
      const W = 1000;
      const H = 1280;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#D1D5DB';
      ctx.textBaseline = 'top';

      let y = 70;
      const L = 70;
      const R = W - 70;

      ctx.font = '700 32px sans-serif';
      ctx.fillText(`${tx('ТОВАРНЫЙ ЧЕК')} № ${receiptNo}`, L, y);
      ctx.font = '400 20px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(date, R, y + 6);
      ctx.textAlign = 'left';

      y += 56;
      ctx.font = '600 22px sans-serif';
      ctx.fillText(seller, L, y);
      y += 32;
      ctx.font = '400 18px sans-serif';
      ctx.fillStyle = '#4B5563';
      if (inn) {
        ctx.fillText(`${tx('ИНН')}: ${inn} · ${address}`, L, y);
        y += 28;
      }
      ctx.fillText(`${tx('Покупатель')}: ${buyer} · ${tx('Оплата')}: ${paymentLabel}`, L, y);
      y += 40;

      // Table header
      ctx.fillStyle = '#F3F4F6';
      ctx.fillRect(L, y, R - L, 44);
      ctx.strokeRect(L, y, R - L, 44);
      ctx.fillStyle = '#111827';
      ctx.font = '600 18px sans-serif';
      ctx.fillText('№', L + 12, y + 13);
      ctx.fillText(tx('Наименование'), L + 60, y + 13);
      ctx.textAlign = 'right';
      ctx.fillText(tx('Кол-во'), R - 280, y + 13);
      ctx.fillText(tx('Цена'), R - 150, y + 13);
      ctx.fillText(tx('Сумма'), R - 14, y + 13);
      ctx.textAlign = 'left';
      y += 44;

      items.forEach((item, idx) => {
        const lineSum = (Number(item.qty) || 0) * (Number(item.price) || 0);
        ctx.strokeRect(L, y, R - L, 46);
        ctx.font = '400 18px sans-serif';
        ctx.fillText(String(idx + 1), L + 12, y + 14);
        ctx.fillText(item.name.slice(0, 42), L + 60, y + 14);
        ctx.font = '400 18px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(String(item.qty), R - 280, y + 14);
        ctx.fillText(`${formatMoney(item.price)} ${currency}`, R - 150, y + 14);
        ctx.fillText(`${formatMoney(lineSum)} ${currency}`, R - 14, y + 14);
        ctx.textAlign = 'left';
        y += 46;
      });

      y += 32;
      ctx.textAlign = 'right';
      ctx.font = '400 20px sans-serif';
      ctx.fillText(`${tx('Подытог')}: ${formatMoney(subtotal)} ${currency}`, R, y);
      if (discountPct > 0) {
        y += 30;
        ctx.fillText(`${tx('Скидка')} (${discountPct}%): -${formatMoney(discountVal)} ${currency}`, R, y);
      }
      y += 38;
      ctx.font = '700 26px sans-serif';
      ctx.fillText(`${tx('ИТОГО К ОПЛАТЕ')}: ${formatMoney(total)} ${currency}`, R, y);
      ctx.textAlign = 'left';

      y += 90;
      ctx.font = '400 18px sans-serif';
      ctx.fillStyle = '#4B5563';
      ctx.fillText(`${tx('Подпись продавца')}: ________________________`, L, y);

      const pngBytes = await new Promise<Uint8Array>((resolve) => {
        canvas.toBlob(async (b) => resolve(new Uint8Array(await b!.arrayBuffer())), 'image/png');
      });

      const doc = await PDFDocument.create();
      const page = doc.addPage([595, 761]);
      const img = await doc.embedPng(pngBytes);
      page.drawImage(img, { x: 0, y: 0, width: 595, height: 761 });
      const pdfBytes = await doc.save();
      downloadBlob(new Blob([pdfBytes as BlobPart], { type: 'application/pdf' }), `receipt-${receiptNo}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Editor */}
      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Номер чека')}</label>
            <input
              type="text"
              value={receiptNo}
              onChange={(e) => {
                setEdited(true);
                setReceiptNo(e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Дата')}</label>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setEdited(true);
                setDate(e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Валюта')}</label>
            <select
              value={currency}
              onChange={(e) => {
                setEdited(true);
                setCurrency(e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
            >
              <option value="₽">₽ (RUB)</option>
              <option value="$">$ (USD)</option>
              <option value="€">€ (EUR)</option>
              <option value="₸">₸ (KZT)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Продавец / Компания')}</label>
            <input
              type="text"
              value={seller}
              onChange={(e) => {
                setEdited(true);
                setSeller(e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5"
            />
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">{tx('ИНН')}</label>
            <input
              type="text"
              value={inn}
              onChange={(e) => {
                setEdited(true);
                setInn(e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Адрес')}</label>
            <input
              type="text"
              value={address}
              onChange={(e) => {
                setEdited(true);
                setAddress(e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5"
            />
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Покупатель')}</label>
            <input
              type="text"
              value={buyer}
              onChange={(e) => {
                setEdited(true);
                setBuyer(e.target.value);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Способ оплаты')}</label>
            <select
              value={paymentMethod}
              onChange={(e) => {
                setEdited(true);
                setPaymentMethod(e.target.value as 'card' | 'cash' | 'sbp');
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5"
            >
              <option value="card">{tx('Банковская карта')}</option>
              <option value="cash">{tx('Наличные')}</option>
              <option value="sbp">{tx('СБП / Перевод')}</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-500 mb-1">{tx('Скидка (%)')}</label>
            <input
              type="number"
              min={0}
              max={100}
              value={discountPct}
              onChange={(e) => {
                setEdited(true);
                setDiscountPct(Number(e.target.value));
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
            />
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">{tx('Позиции чека')}</span>
            <button
              type="button"
              onClick={() => {
                setEdited(true);
                setItems((prev) => [
                  ...prev,
                  {
                    id: `${Date.now()}`,
                    name: tx('Новый товар / услуга'),
                    qty: 1,
                    price: currency === '₽' || currency === '₸' ? 1000 : 25,
                  },
                ]);
              }}
              className="px-2.5 py-1 rounded-md bg-blue-600 text-white text-[11px] font-medium flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              {tx('Добавить позицию')}
            </button>
          </div>

          {items.map((item) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={item.name}
                onChange={(e) => {
                  setEdited(true);
                  setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, name: e.target.value } : it)));
                }}
                className="col-span-6 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2 py-1.5"
              />
              <input
                type="number"
                min={1}
                value={item.qty}
                onChange={(e) => {
                  setEdited(true);
                  setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, qty: Number(e.target.value) } : it)));
                }}
                className="col-span-2 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2 py-1.5 font-mono"
              />
              <input
                type="number"
                min={0}
                value={item.price}
                onChange={(e) => {
                  setEdited(true);
                  setItems((prev) =>
                    prev.map((it) => (it.id === item.id ? { ...it, price: Number(e.target.value) } : it))
                  );
                }}
                className="col-span-3 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2 py-1.5 font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  setEdited(true);
                  setItems((prev) => prev.filter((it) => it.id !== item.id));
                }}
                disabled={items.length <= 1}
                className="col-span-1 text-zinc-400 hover:text-red-500 disabled:opacity-30 flex justify-center"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Live Preview + PDF Export */}
      <div className="space-y-4">
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white text-zinc-900 p-6 space-y-4">
          <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
            <div>
              <h3 className="text-base font-bold">
                {tx('ТОВАРНЫЙ ЧЕК')} № {receiptNo}
              </h3>
              <p className="text-xs text-zinc-600 mt-1">{seller}</p>
              <p className="text-[11px] text-zinc-500">
                {inn ? `${tx('ИНН')}: ${inn} · ` : ''}
                {address}
              </p>
            </div>
            <span className="text-xs font-mono text-zinc-500">{date}</span>
          </div>

          <div className="text-xs text-zinc-600 flex flex-wrap justify-between gap-2">
            <span>
              {tx('Покупатель')}: <strong className="text-zinc-900">{buyer}</strong>
            </span>
            <span>
              {tx('Оплата')}: <strong className="text-zinc-900">{paymentLabel}</strong>
            </span>
          </div>

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-y border-zinc-200 bg-zinc-50 text-zinc-600">
                <th className="py-2 text-left font-medium">#</th>
                <th className="py-2 text-left font-medium">{tx('Наименование')}</th>
                <th className="py-2 text-right font-medium">{tx('Кол-во')}</th>
                <th className="py-2 text-right font-medium">{tx('Цена')}</th>
                <th className="py-2 text-right font-medium">{tx('Сумма')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id} className="border-b border-zinc-100">
                  <td className="py-2 font-mono text-zinc-500">{idx + 1}</td>
                  <td className="py-2">{item.name}</td>
                  <td className="py-2 text-right font-mono tabular-nums">{item.qty}</td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {formatMoney(item.price)} {currency}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums font-medium">
                    {formatMoney((Number(item.qty) || 0) * (Number(item.price) || 0))} {currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="text-right space-y-1 pt-2">
            <p className="text-xs text-zinc-500 font-mono tabular-nums">
              {tx('Подытог')}: {formatMoney(subtotal)} {currency}
            </p>
            {discountPct > 0 && (
              <p className="text-xs text-emerald-600 font-mono tabular-nums">
                {tx('Скидка')} ({discountPct}%): -{formatMoney(discountVal)} {currency}
              </p>
            )}
            <p className="text-base font-bold font-mono tabular-nums">
              {tx('ИТОГО К ОПЛАТЕ')}: {formatMoney(total)} {currency}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={exportPdf}
          disabled={busy}
          className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {tx('Скачать товарный чек (PDF)')}
        </button>
      </div>
    </div>
  );
};
