const UNITS_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
const UNITS_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
const TEENS = [
  'десять',
  'одиннадцать',
  'двенадцать',
  'тринадцать',
  'четырнадцать',
  'пятнадцать',
  'шестнадцать',
  'семнадцать',
  'восемнадцать',
  'девятнадцать',
];
const TENS = [
  '',
  '',
  'двадцать',
  'тридцать',
  'сорок',
  'пятьдесят',
  'шестьдесят',
  'семьдесят',
  'восемьдесят',
  'девяносто',
];
const HUNDREDS = [
  '',
  'сто',
  'двести',
  'триста',
  'четыреста',
  'пятьсот',
  'шестьсот',
  'семьсот',
  'восемьсот',
  'девятьсот',
];

function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const rem = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (rem === 1) return one;
  if (rem >= 2 && rem <= 4) return few;
  return many;
}

function triadToWords(n: number, female: boolean): string {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  const parts: string[] = [];
  if (h > 0) parts.push(HUNDREDS[h]);
  if (t === 1) {
    parts.push(TEENS[u]);
  } else {
    if (t > 1) parts.push(TENS[t]);
    if (u > 0) parts.push((female ? UNITS_F : UNITS_M)[u]);
  }
  return parts.join(' ');
}

export function amountInWordsRub(amount: number): string {
  const safe = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const rub = Math.floor(safe + 1e-9);
  const kop = Math.round((safe - rub) * 100) % 100;

  let rubText = '';
  if (rub === 0) {
    rubText = 'Ноль';
  } else {
    const billions = Math.floor(rub / 1_000_000_000);
    const millions = Math.floor((rub % 1_000_000_000) / 1_000_000);
    const thousands = Math.floor((rub % 1_000_000) / 1000);
    const rest = rub % 1000;

    const words: string[] = [];
    if (billions > 0) {
      words.push(triadToWords(billions, false), plural(billions, 'миллиард', 'миллиарда', 'миллиардов'));
    }
    if (millions > 0) {
      words.push(triadToWords(millions, false), plural(millions, 'миллион', 'миллиона', 'миллионов'));
    }
    if (thousands > 0) {
      words.push(triadToWords(thousands, true), plural(thousands, 'тысяча', 'тысячи', 'тысяч'));
    }
    if (rest > 0) {
      words.push(triadToWords(rest, false));
    }
    const joined = words.join(' ').trim();
    rubText = joined.charAt(0).toUpperCase() + joined.slice(1);
  }

  const rubUnit = plural(rub, 'рубль', 'рубля', 'рублей');
  const kopStr = String(kop).padStart(2, '0');
  const kopUnit = plural(kop, 'копейка', 'копейки', 'копеек');
  return `${rubText} ${rubUnit} ${kopStr} ${kopUnit}`;
}

export function formatMoney(n: number): string {
  return (Number.isFinite(n) ? n : 0).toLocaleString('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
