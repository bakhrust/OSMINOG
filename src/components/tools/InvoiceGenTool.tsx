import React, { useMemo, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download, Plus, Stamp, Trash2 } from 'lucide-react';
import { downloadBlob } from '../../utils/format';
import { amountInWordsRub, formatMoney } from '../../utils/rubWords';
import { useLang } from '../../utils/langContext';

interface InvoiceRow {
  id: string;
  name: string;
  unit: string;
  qty: number;
  price: number;
}

export const InvoiceGenTool: React.FC = () => {
  const { tx } = useLang();
  const [number, setNumber] = useState('142');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sellerName, setSellerName] = useState('ООО «ВЕКТОР ТЕХНОЛОГИЙ»');
  const [sellerInn, setSellerInn] = useState('7707083893');
  const [sellerKpp, setSellerKpp] = useState('770701001');
  const [sellerAddress, setSellerAddress] = useState('127051, г. Москва, ул. Примерная, д. 10');
  const [bankName, setBankName] = useState('ПАО СБЕРБАНК г. Москва');
  const [bik, setBik] = useState('044525225');
  const [rs, setRs] = useState('40702810938000000001');
  const [ks, setKs] = useState('30101810400000000225');

  const [buyerName, setBuyerName] = useState('ИП Смирнов Алексей Петрович');
  const [buyerInn, setBuyerInn] = useState('771200012345');
  const [buyerAddress, setBuyerAddress] = useState('г. Москва, пр-т Мира, д. 25');

  const [vatRate, setVatRate] = useState<number>(0);
  const [rows, setRows] = useState<InvoiceRow[]>([
    { id: '1', name: 'Разработка веб-интерфейса и настройка форм', unit: 'усл', qty: 1, price: 45000 },
    { id: '2', name: 'Техническая поддержка (декабрь)', unit: 'мес', qty: 1, price: 15000 },
  ]);
  const [stampUrl, setStampUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const stampInputRef = useRef<HTMLInputElement>(null);

  const subtotal = useMemo(
    () => rows.reduce((sum, r) => sum + (Number(r.qty) || 0) * (Number(r.price) || 0), 0),
    [rows]
  );
  const vatAmount = useMemo(() => (vatRate > 0 ? (subtotal * vatRate) / 100 : 0), [subtotal, vatRate]);
  const grandTotal = subtotal + vatAmount;

  const formattedDateRu = useMemo(() => {
    const [y, m, d] = date.split('-').map(Number);
    if (!y || !m || !d) return date;
    return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [date]);

  const handleStampUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < data.data.length; i += 4) {
        if (data.data[i] > 225 && data.data[i + 1] > 225 && data.data[i + 2] > 225) {
          data.data[i + 3] = 0;
        }
      }
      ctx.putImageData(data, 0, 0);
      setStampUrl(c.toDataURL('image/png'));
    };
    img.src = URL.createObjectURL(f);
    e.target.value = '';
  };

  const exportPdf = async () => {
    setBusy(true);
    try {
      // A4 portrait at 2x (1190 x 1684)
      const W = 1190;
      const H = 1684;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      const L = 72;
      const R = W - 72;
      const CW = R - L;
      ctx.strokeStyle = '#18181B';
      ctx.fillStyle = '#18181B';
      ctx.textBaseline = 'top';

      const drawText = (
        txt: string,
        x: number,
        y: number,
        font: string,
        align: CanvasTextAlign = 'left'
      ) => {
        ctx.font = font;
        ctx.textAlign = align;
        ctx.fillText(txt, x, y);
      };

      const wrapText = (txt: string, x: number, y: number, maxW: number, lineH: number, font: string) => {
        ctx.font = font;
        ctx.textAlign = 'left';
        const words = txt.split(/\s+/);
        let line = '';
        let curY = y;
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > maxW && line) {
            ctx.fillText(line, x, curY);
            curY += lineH;
            line = w;
          } else {
            line = test;
          }
        }
        if (line) {
          ctx.fillText(line, x, curY);
          curY += lineH;
        }
        return curY;
      };

      // Bank details box
      let y = 76;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(L, y, CW, 176);
      // Horizontal splits inside bank block
      ctx.beginPath();
      ctx.moveTo(L, y + 66);
      ctx.lineTo(R, y + 66);
      ctx.moveTo(L, y + 102);
      ctx.lineTo(R, y + 102);
      // Vertical split for BIK/Account
      const splitX = L + CW * 0.6;
      ctx.moveTo(splitX, y);
      ctx.lineTo(splitX, y + 176);
      const smallSplit = splitX + 120;
      ctx.moveTo(smallSplit, y);
      ctx.lineTo(smallSplit, y + 176);
      ctx.moveTo(splitX, y + 32);
      ctx.lineTo(R, y + 32);
      ctx.stroke();

      drawText(bankName, L + 12, y + 12, '500 20px "Golos Text", sans-serif');
      drawText('Банк получателя', L + 12, y + 42, '400 15px "Golos Text", sans-serif');
      drawText('БИК', splitX + 12, y + 7, '400 16px "Golos Text", sans-serif');
      drawText(bik, smallSplit + 12, y + 7, '500 18px "JetBrains Mono", monospace');
      drawText('Сч. №', splitX + 12, y + 41, '400 16px "Golos Text", sans-serif');
      drawText(ks, smallSplit + 12, y + 41, '500 18px "JetBrains Mono", monospace');

      drawText(`ИНН ${sellerInn}`, L + 12, y + 75, '500 18px "Golos Text", sans-serif');
      if (sellerKpp) drawText(`КПП ${sellerKpp}`, L + 260, y + 75, '500 18px "Golos Text", sans-serif');
      drawText(sellerName, L + 12, y + 114, '600 19px "Golos Text", sans-serif');
      drawText('Получатель', L + 12, y + 146, '400 15px "Golos Text", sans-serif');
      drawText('Сч. №', splitX + 12, y + 114, '400 16px "Golos Text", sans-serif');
      drawText(rs, smallSplit + 12, y + 114, '500 18px "JetBrains Mono", monospace');

      // Title
      y += 216;
      drawText(`Счёт на оплату № ${number} от ${formattedDateRu}`, L, y, '700 32px "Golos Text", sans-serif');
      y += 50;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(L, y);
      ctx.lineTo(R, y);
      ctx.stroke();

      // Parties
      y += 24;
      drawText('Поставщик:', L, y, '600 18px "Golos Text", sans-serif');
      y = wrapText(
        `${sellerName}, ИНН ${sellerInn}${sellerKpp ? `, КПП ${sellerKpp}` : ''}, ${sellerAddress}`,
        L + 145,
        y,
        CW - 145,
        26,
        '400 18px "Golos Text", sans-serif'
      );
      y += 10;
      drawText('Покупатель:', L, y, '600 18px "Golos Text", sans-serif');
      y = wrapText(
        `${buyerName}, ИНН ${buyerInn}, ${buyerAddress}`,
        L + 145,
        y,
        CW - 145,
        26,
        '400 18px "Golos Text", sans-serif'
      );

      // Table Header
      y += 26;
      ctx.lineWidth = 1.6;
      const colX = [L, L + 54, L + 570, L + 660, L + 740, L + 890, R];
      const hdrH = 44;
      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(L, y, CW, hdrH);
      ctx.fillStyle = '#18181B';
      ctx.strokeRect(L, y, CW, hdrH);
      for (let c = 1; c < colX.length - 1; c += 1) {
        ctx.beginPath();
        ctx.moveTo(colX[c], y);
        ctx.lineTo(colX[c], y + hdrH);
        ctx.stroke();
      }
      drawText('№', colX[0] + 27, y + 12, '600 17px "Golos Text", sans-serif', 'center');
      drawText('Товары (работы, услуги)', colX[1] + 12, y + 12, '600 17px "Golos Text", sans-serif');
      drawText('Кол-во', colX[2] + 45, y + 12, '600 17px "Golos Text", sans-serif', 'center');
      drawText('Ед.', colX[3] + 40, y + 12, '600 17px "Golos Text", sans-serif', 'center');
      drawText('Цена', colX[5] - 10, y + 12, '600 17px "Golos Text", sans-serif', 'right');
      drawText('Сумма', colX[6] - 10, y + 12, '600 17px "Golos Text", sans-serif', 'right');

      y += hdrH;

      rows.forEach((row, idx) => {
        const rowH = 48;
        ctx.strokeRect(L, y, CW, rowH);
        for (let c = 1; c < colX.length - 1; c += 1) {
          ctx.beginPath();
          ctx.moveTo(colX[c], y);
          ctx.lineTo(colX[c], y + rowH);
          ctx.stroke();
        }
        const sum = (Number(row.qty) || 0) * (Number(row.price) || 0);
        drawText(String(idx + 1), colX[0] + 27, y + 14, '400 17px "Golos Text", sans-serif', 'center');
        drawText(row.name.slice(0, 48), colX[1] + 12, y + 14, '400 17px "Golos Text", sans-serif');
        drawText(String(row.qty), colX[2] + 45, y + 14, '400 17px "JetBrains Mono", monospace', 'center');
        drawText(row.unit, colX[3] + 40, y + 14, '400 17px "Golos Text", sans-serif', 'center');
        drawText(formatMoney(row.price), colX[5] - 10, y + 14, '400 17px "JetBrains Mono", monospace', 'right');
        drawText(formatMoney(sum), colX[6] - 10, y + 14, '500 17px "JetBrains Mono", monospace', 'right');
        y += rowH;
      });

      // Totals
      y += 24;
      drawText('Итого:', R - 210, y, '600 19px "Golos Text", sans-serif', 'right');
      drawText(`${formatMoney(subtotal)} ₽`, R, y, '600 19px "JetBrains Mono", monospace', 'right');
      y += 30;
      drawText(
        vatRate > 0 ? `В том числе / сверх НДС (${vatRate}%):` : 'Без налога (НДС):',
        R - 210,
        y,
        '400 18px "Golos Text", sans-serif',
        'right'
      );
      drawText(
        vatRate > 0 ? `${formatMoney(vatAmount)} ₽` : '—',
        R,
        y,
        '500 18px "JetBrains Mono", monospace',
        'right'
      );
      y += 32;
      drawText('Всего к оплате:', R - 210, y, '700 21px "Golos Text", sans-serif', 'right');
      drawText(`${formatMoney(grandTotal)} ₽`, R, y, '700 21px "JetBrains Mono", monospace', 'right');

      y += 50;
      drawText(
        `Всего наименований ${rows.length}, на сумму ${formatMoney(grandTotal)} руб.`,
        L,
        y,
        '400 18px "Golos Text", sans-serif'
      );
      y += 28;
      drawText(amountInWordsRub(grandTotal), L, y, '700 19px "Golos Text", sans-serif');

      // Signature line
      y += 72;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(L, y);
      ctx.lineTo(R, y);
      ctx.stroke();

      y += 42;
      drawText('Руководитель ____________________', L, y, '600 19px "Golos Text", sans-serif');
      drawText('Бухгалтер ____________________', L + 480, y, '600 19px "Golos Text", sans-serif');

      if (stampUrl) {
        const sImg = await new Promise<HTMLImageElement>((res) => {
          const im = new Image();
          im.onload = () => res(im);
          im.src = stampUrl;
        });
        const maxW = 200;
        const ratio = sImg.height / Math.max(1, sImg.width);
        ctx.drawImage(sImg, L + 165, y - 55, maxW, maxW * ratio);
      }

      const pngBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (!pngBlob) return;
      const pdf = await PDFDocument.create();
      pdf.setTitle(`Счёт на оплату № ${number}`);
      const pngImg = await pdf.embedPng(await pngBlob.arrayBuffer());
      const page = pdf.addPage([595.28, 841.89]);
      page.drawImage(pngImg, { x: 0, y: 0, width: 595.28, height: 841.89 });
      const bytes = await pdf.save();
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `invoice-${number}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs">
              <span className="text-zinc-500">{tx('Счёт №')}</span>
              <input
                type="text"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="w-24 min-h-[36px] px-2.5 font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <span className="text-zinc-500">{tx('от (дата)')}</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[36px] px-2.5 font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <span className="text-zinc-500">{tx('НДС:')}</span>
              <select
                value={vatRate}
                onChange={(e) => setVatRate(Number(e.target.value))}
                className="min-h-[36px] px-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <option value={0}>{tx('Без НДС')}</option>
                <option value={5}>+ 5%</option>
                <option value={7}>+ 7%</option>
                <option value={10}>+ 10%</option>
                <option value={20}>+ 20%</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={stampInputRef}
              type="file"
              accept="image/*"
              onChange={handleStampUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => stampInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-900"
            >
              <Stamp className="w-3.5 h-3.5" />
              {stampUrl ? tx('Сменить печать') : tx('Добавить печать (PNG)')}
            </button>

            <button
              type="button"
              disabled={busy || rows.length === 0}
              onClick={exportPdf}
              className="inline-flex items-center gap-2 px-4 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md disabled:opacity-45"
            >
              <Download className="w-4 h-4" />
              {busy ? tx('Формирование...') : tx('Скачать счёт (PDF)')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{tx('Поставщик и банк')}</p>
            <input
              type="text"
              value={sellerName}
              onChange={(e) => setSellerName(e.target.value)}
              placeholder={tx('Название ООО / ИП')}
              className="w-full min-h-[36px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={sellerInn}
                onChange={(e) => setSellerInn(e.target.value)}
                placeholder={tx('ИНН')}
                className="min-h-[36px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
              <input
                type="text"
                value={sellerKpp}
                onChange={(e) => setSellerKpp(e.target.value)}
                placeholder={tx('КПП (необязательно)')}
                className="min-h-[36px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </div>
            <input
              type="text"
              value={sellerAddress}
              onChange={(e) => setSellerAddress(e.target.value)}
              placeholder={tx('Юридический адрес')}
              className="w-full min-h-[36px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder={tx('Банк')}
                className="min-h-[36px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
              <input
                type="text"
                value={bik}
                onChange={(e) => setBik(e.target.value)}
                placeholder={tx('БИК')}
                className="min-h-[36px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
              <input
                type="text"
                value={rs}
                onChange={(e) => setRs(e.target.value)}
                placeholder={tx('Расчётный счёт')}
                className="min-h-[36px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
              <input
                type="text"
                value={ks}
                onChange={(e) => setKs(e.target.value)}
                placeholder={tx('Корр. счёт')}
                className="min-h-[36px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{tx('Покупатель')}</p>
            <input
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder={tx('Название или ФИО покупателя')}
              className="w-full min-h-[36px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
            />
            <input
              type="text"
              value={buyerInn}
              onChange={(e) => setBuyerInn(e.target.value)}
              placeholder={tx('ИНН покупателя')}
              className="w-full min-h-[36px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
            />
            <input
              type="text"
              value={buyerAddress}
              onChange={(e) => setBuyerAddress(e.target.value)}
              placeholder={tx('Адрес покупателя')}
              className="w-full min-h-[36px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
            />

            <div className="p-3.5 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1 mt-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">{tx('Итого к оплате:')}</span>
                <span className="font-mono font-bold text-sm text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {formatMoney(grandTotal)} ₽
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-snug">{amountInWordsRub(grandTotal)}</p>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{tx('Позиции в счёте')}</p>
            <button
              type="button"
              onClick={() =>
                setRows((prev) => [
                  ...prev,
                  { id: String(Date.now()), name: tx('Новая позиция'), unit: tx('шт'), qty: 1, price: 1000 },
                ])
              }
              className="inline-flex items-center gap-1 px-2.5 min-h-[32px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              {tx('Добавить строку')}
            </button>
          </div>

          <div className="space-y-2">
            {rows.map((row) => (
              <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r))
                    )
                  }
                  placeholder={tx('Наименование товара или услуги')}
                  className="col-span-12 sm:col-span-6 min-h-[36px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                />
                <input
                  type="number"
                  value={row.qty}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, qty: Number(e.target.value) } : r))
                    )
                  }
                  placeholder={tx('Кол-во')}
                  className="col-span-4 sm:col-span-2 min-h-[36px] px-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                />
                <input
                  type="text"
                  value={row.unit}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, unit: e.target.value } : r))
                    )
                  }
                  placeholder={tx('Ед.')}
                  className="col-span-3 sm:col-span-1 min-h-[36px] px-2 text-center text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                />
                <input
                  type="number"
                  value={row.price}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, price: Number(e.target.value) } : r))
                    )
                  }
                  placeholder={tx('Цена')}
                  className="col-span-4 sm:col-span-2 min-h-[36px] px-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                />
                <button
                  type="button"
                  disabled={rows.length === 1}
                  onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                  className="col-span-1 min-h-[36px] inline-flex items-center justify-center text-zinc-400 hover:text-rose-500 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
