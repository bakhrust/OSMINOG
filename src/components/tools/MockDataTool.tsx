import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Check, Copy, Download, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { copyToClipboard, downloadBlob, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type FieldKind =
  | 'id'
  | 'fullName'
  | 'email'
  | 'phone'
  | 'inn10'
  | 'city'
  | 'date'
  | 'amount'
  | 'status'
  | 'uuid';

interface FieldCol {
  id: string;
  name: string;
  kind: FieldKind;
}

const FIRST_NAMES_RU = ['Алексей', 'Дмитрий', 'Максим', 'Артём', 'Иван', 'Анна', 'Мария', 'Елена', 'Ольга', 'Дарья'];
const LAST_NAMES_RU = ['Смирнов', 'Иванов', 'Кузнецов', 'Попов', 'Соколов', 'Лебедев', 'Козлов', 'Новиков', 'Морозов', 'Волков'];
const PATRONYMICS_M = ['Александрович', 'Сергеевич', 'Андреевич', 'Дмитриевич', 'Николаевич'];
const PATRONYMICS_F = ['Александровна', 'Сергеевна', 'Андреевна', 'Дмитриевна', 'Николаевна'];
const CITIES_RU = ['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Новосибирск', 'Нижний Новгород', 'Краснодар', 'Самара', 'Тюмень'];

const FIRST_NAMES_INTL = ['Alex', 'Daniel', 'Liam', 'Lucas', 'Noah', 'Emily', 'Sophia', 'Maya', 'Hannah', 'Claire'];
const LAST_NAMES_INTL = ['Mercer', 'Carter', 'Bennett', 'Brooks', 'Hayes', 'Foster', 'Sato', 'Kim', 'Laurent', 'Novak'];
const CITIES_INTL = ['New York', 'London', 'Berlin', 'Tokyo', 'Seoul', 'Toronto', 'Paris', 'Singapore', 'Austin'];

const STATUSES = ['new', 'paid', 'processing', 'shipped', 'done'];
const DOMAINS_RU = ['example.ru', 'mail-test.org', 'corp-demo.ru', 'intab.app'];
const DOMAINS_INTL = ['example.com', 'acme-demo.org', 'studio.dev', 'intab.app'];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

function generateInn10(): string {
  const digits = Array.from({ length: 9 }, (_, i) =>
    i === 0 ? 7 : i === 1 ? 7 : Math.floor(Math.random() * 10)
  );
  const weights = [2, 4, 10, 3, 5, 9, 4, 6, 8];
  const sum = digits.reduce((acc, d, idx) => acc + d * weights[idx], 0);
  const check = (sum % 11) % 10;
  return `${digits.join('')}${check}`;
}

function generateValue(kind: FieldKind, rowIdx: number, isRu: boolean): string | number {
  switch (kind) {
    case 'id':
      return rowIdx + 1;
    case 'fullName': {
      if (!isRu) {
        return `${pick(FIRST_NAMES_INTL)} ${pick(LAST_NAMES_INTL)}`;
      }
      const first = pick(FIRST_NAMES_RU);
      const isFemale = ['Анна', 'Мария', 'Елена', 'Ольга', 'Дарья'].includes(first);
      const last = pick(LAST_NAMES_RU) + (isFemale ? 'а' : '');
      const pat = pick(isFemale ? PATRONYMICS_F : PATRONYMICS_M);
      return `${last} ${first} ${pat}`;
    }
    case 'email':
      return `user${rowIdx + 1}_${Math.floor(100 + Math.random() * 900)}@${pick(isRu ? DOMAINS_RU : DOMAINS_INTL)}`;
    case 'phone': {
      if (!isRu) {
        const area = Math.floor(200 + Math.random() * 799);
        const mid = Math.floor(200 + Math.random() * 799);
        const tail = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
        return `+1 (${area}) ${mid}-${tail}`;
      }
      const p1 = Math.floor(900 + Math.random() * 99);
      const p2 = Math.floor(100 + Math.random() * 899);
      const p3 = String(Math.floor(Math.random() * 100)).padStart(2, '0');
      const p4 = String(Math.floor(Math.random() * 100)).padStart(2, '0');
      return `+7 (${p1}) ${p2}-${p3}-${p4}`;
    }
    case 'inn10':
      return generateInn10();
    case 'city':
      return pick(isRu ? CITIES_RU : CITIES_INTL);
    case 'date': {
      const daysAgo = Math.floor(Math.random() * 365);
      return new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
    }
    case 'amount':
      return isRu
        ? Math.round((500 + Math.random() * 95000) / 10) * 10
        : Math.round((15 + Math.random() * 2400) * 100) / 100;
    case 'status':
      return pick(STATUSES);
    case 'uuid':
      return crypto.randomUUID();
  }
}

const getDefaultCols = (isRu: boolean): FieldCol[] =>
  isRu
    ? [
        { id: 'c1', name: 'id', kind: 'id' },
        { id: 'c2', name: 'full_name', kind: 'fullName' },
        { id: 'c3', name: 'email', kind: 'email' },
        { id: 'c4', name: 'phone', kind: 'phone' },
        { id: 'c5', name: 'inn', kind: 'inn10' },
        { id: 'c6', name: 'city', kind: 'city' },
        { id: 'c7', name: 'amount', kind: 'amount' },
      ]
    : [
        { id: 'c1', name: 'id', kind: 'id' },
        { id: 'c2', name: 'full_name', kind: 'fullName' },
        { id: 'c3', name: 'email', kind: 'email' },
        { id: 'c4', name: 'phone', kind: 'phone' },
        { id: 'c5', name: 'status', kind: 'status' },
        { id: 'c6', name: 'city', kind: 'city' },
        { id: 'c7', name: 'amount', kind: 'amount' },
      ];

export const MockDataTool: React.FC = () => {
  const { lang, tx } = useLang();
  const isRu = lang === 'ru';
  const [cols, setCols] = useState<FieldCol[]>(() => getDefaultCols(isRu));
  const [colsEdited, setColsEdited] = useState(false);
  const [count, setCount] = useState(50);
  const [tableName, setTableName] = useState('clients');
  const [seed, setSeed] = useState(1);
  const [copiedFmt, setCopiedFmt] = useState('');

  useEffect(() => {
    if (!colsEdited) {
      setCols(getDefaultCols(isRu));
    }
  }, [isRu, colsEdited]);

  const rows = useMemo(() => {
    void seed;
    const n = Math.min(2000, Math.max(1, count));
    return Array.from({ length: n }, (_, rowIdx) => {
      const rec: Record<string, string | number> = {};
      cols.forEach((c) => {
        const key = c.name.trim() || c.kind;
        rec[key] = generateValue(c.kind, rowIdx, isRu);
      });
      return rec;
    });
  }, [cols, count, seed, isRu]);

  const toCsv = () => {
    if (rows.length === 0) return '';
    const keys = Object.keys(rows[0]);
    const esc = (v: unknown) => {
      const s = String(v ?? '');
      return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
  };

  const toSql = () => {
    if (rows.length === 0) return '';
    const keys = Object.keys(rows[0]);
    const safeTbl = tableName.replace(/[^a-zA-Z0-9_]/g, '') || 'mock_table';
    return rows
      .map((r) => {
        const vals = keys
          .map((k) => {
            const v = r[k];
            return typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
          })
          .join(', ');
        return `INSERT INTO ${safeTbl} (${keys.join(', ')}) VALUES (${vals});`;
      })
      .join('\n');
  };

  const downloadExcel = () => {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${tableName || 'mock-data'}.xlsx`
    );
  };

  const copyPayload = async (fmt: 'json' | 'csv' | 'sql') => {
    const text =
      fmt === 'json' ? JSON.stringify(rows, null, 2) : fmt === 'csv' ? toCsv() : toSql();
    if (await copyToClipboard(text)) {
      setCopiedFmt(fmt);
      setTimeout(() => setCopiedFmt(''), 1400);
    }
  };

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-4">
      <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2">
              <span className="text-zinc-500">{tx('Строк:')}</span>
              <input
                type="number"
                min={1}
                max={2000}
                value={count}
                onChange={(e) => setCount(Math.min(2000, Math.max(1, Number(e.target.value) || 1)))}
                className="w-20 min-h-[36px] px-2.5 font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <span className="text-zinc-500">{tx('Таблица SQL:')}</span>
              <input
                type="text"
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                className="w-28 min-h-[36px] px-2.5 font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-900 dark:hover:border-zinc-300"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {tx('Перегенерировать')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => downloadText(JSON.stringify(rows, null, 2), `${tableName || 'data'}.json`, 'application/json')}
              className="inline-flex items-center gap-1 px-3 min-h-[36px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-900"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => downloadText(toCsv(), `${tableName || 'data'}.csv`, 'text/csv;charset=utf-8')}
              className="inline-flex items-center gap-1 px-3 min-h-[36px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-900"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => downloadText(toSql(), `${tableName || 'data'}.sql`)}
              className="inline-flex items-center gap-1 px-3 min-h-[36px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-900"
            >
              <Download className="w-3.5 h-3.5" />
              SQL
            </button>
            <button
              type="button"
              onClick={downloadExcel}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
            >
              <Download className="w-3.5 h-3.5" />
              Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Columns Builder */}
        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{tx('Поля таблицы')}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyPayload('json')}
                className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
              >
                {copiedFmt === 'json' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                {copiedFmt === 'json' ? tx('Скопировано') : tx('Копировать JSON')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setColsEdited(true);
                  setCols((prev) => [
                    ...prev,
                    { id: String(Date.now()), name: `col_${prev.length + 1}`, kind: 'status' },
                  ]);
                }}
                className="inline-flex items-center gap-1 px-2.5 min-h-[30px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                {tx('Поле')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {cols.map((col) => (
              <div
                key={col.id}
                className="p-2 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={col.name}
                  onChange={(e) => {
                    setColsEdited(true);
                    setCols((prev) =>
                      prev.map((c) => (c.id === col.id ? { ...c, name: e.target.value } : c))
                    );
                  }}
                  className="w-24 min-h-[30px] px-2 font-mono text-[11px] bg-[#FCFCFD] dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded"
                />
                <select
                  value={col.kind}
                  onChange={(e) => {
                    setColsEdited(true);
                    setCols((prev) =>
                      prev.map((c) => (c.id === col.id ? { ...c, kind: e.target.value as FieldKind } : c))
                    );
                  }}
                  className="flex-1 min-w-0 min-h-[30px] px-1.5 text-[11px] bg-[#FCFCFD] dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded"
                >
                  <option value="id">ID (1..N)</option>
                  <option value="fullName">{tx('ФИО / Имя')}</option>
                  <option value="email">Email</option>
                  <option value="phone">{tx('Телефон')}</option>
                  <option value="inn10">{tx('ИНН (валидный)')}</option>
                  <option value="city">{tx('Город')}</option>
                  <option value="date">{tx('Дата')}</option>
                  <option value="amount">{tx('Сумма')}</option>
                  <option value="status">{tx('Статус')}</option>
                  <option value="uuid">UUID v4</option>
                </select>
                <button
                  type="button"
                  disabled={cols.length === 1}
                  onClick={() => {
                    setColsEdited(true);
                    setCols((prev) => prev.filter((c) => c.id !== col.id));
                  }}
                  className="p-1 text-zinc-400 hover:text-rose-500 disabled:opacity-30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preview Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
              {headers.map((h) => (
                <th key={h} className="py-2.5 px-3 font-mono font-semibold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {rows.slice(0, 12).map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40">
                {headers.map((h) => (
                  <td key={h} className="py-2 px-3 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 whitespace-nowrap tabular-nums">
                    {String(row[h])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 12 && (
          <p className="p-2.5 text-center text-[11px] text-zinc-500 border-t border-zinc-100 dark:border-zinc-800 tabular-nums">
            {tx('Показаны первые 12 строк из')} {rows.length}. {tx('Полный набор доступен при скачивании или копировании.')}
          </p>
        )}
      </div>
    </div>
  );
};
