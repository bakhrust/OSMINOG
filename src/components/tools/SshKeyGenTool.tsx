import React, { useEffect, useState } from 'react';
import { Download, KeyRound, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type SshAlgo = 'ed25519' | 'ecdsa-p256' | 'ecdsa-p384' | 'rsa-2048' | 'rsa-4096';

function b64UrlToBytes(b64u: string): Uint8Array {
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function writeSshString(buf: number[], bytes: Uint8Array) {
  const len = bytes.length;
  buf.push((len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff);
  for (let i = 0; i < len; i++) buf.push(bytes[i]);
}

function writeSshText(buf: number[], text: string) {
  writeSshString(buf, new TextEncoder().encode(text));
}

function writeSshMpint(buf: number[], raw: Uint8Array) {
  let start = 0;
  while (start < raw.length && raw[start] === 0) start++;
  if (start === raw.length) {
    buf.push(0, 0, 0, 0);
    return;
  }
  const sliced = raw.subarray(start);
  const needPadZero = (sliced[0] & 0x80) !== 0;
  const totalLen = sliced.length + (needPadZero ? 1 : 0);
  buf.push((totalLen >>> 24) & 0xff, (totalLen >>> 16) & 0xff, (totalLen >>> 8) & 0xff, totalLen & 0xff);
  if (needPadZero) buf.push(0);
  for (let i = 0; i < sliced.length; i++) buf.push(sliced[i]);
}

function formatPkcs8Pem(pkcs8: ArrayBuffer): string {
  const b64 = bytesToBase64(new Uint8Array(pkcs8));
  const lines = b64.match(/.{1,64}/g) || [];
  return `-----BEGIN PRIVATE KEY-----\n${lines.join('\n')}\n-----END PRIVATE KEY-----\n`;
}

export const SshKeyGenTool: React.FC = () => {
  const { tx } = useLang();
  const [algo, setAlgo] = useState<SshAlgo>('ecdsa-p256');
  const [comment, setComment] = useState('user@intab');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [usedFallback, setUsedFallback] = useState(false);

  const generateKeys = async (selectedAlgo = algo, keyComment = comment) => {
    setBusy(true);
    setError('');
    setUsedFallback(false);

    try {
      let activeAlgo = selectedAlgo;
      let keyPair: CryptoKeyPair;

      if (activeAlgo === 'ed25519') {
        try {
          keyPair = (await crypto.subtle.generateKey(
            { name: 'Ed25519' } as AlgorithmIdentifier,
            true,
            ['sign', 'verify']
          )) as CryptoKeyPair;
        } catch {
          // Safari/older Chromium versions may not enable WebCrypto Ed25519 yet; fall back cleanly to ECDSA P-256
          activeAlgo = 'ecdsa-p256';
          setAlgo('ecdsa-p256');
          setUsedFallback(true);
          keyPair = (await crypto.subtle.generateKey(
            { name: 'ECDSA', namedCurve: 'P-256' },
            true,
            ['sign', 'verify']
          )) as CryptoKeyPair;
        }
      } else if (activeAlgo === 'ecdsa-p256' || activeAlgo === 'ecdsa-p384') {
        const namedCurve = activeAlgo === 'ecdsa-p384' ? 'P-384' : 'P-256';
        keyPair = (await crypto.subtle.generateKey(
          { name: 'ECDSA', namedCurve },
          true,
          ['sign', 'verify']
        )) as CryptoKeyPair;
      } else {
        const modulusLength = activeAlgo === 'rsa-4096' ? 4096 : 2048;
        keyPair = (await crypto.subtle.generateKey(
          {
            name: 'RSASSA-PKCS1-v1_5',
            modulusLength,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: 'SHA-256',
          },
          true,
          ['sign', 'verify']
        )) as CryptoKeyPair;
      }

      const wire: number[] = [];
      let prefix = '';

      if (activeAlgo === 'ed25519') {
        const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
        prefix = 'ssh-ed25519';
        writeSshText(wire, prefix);
        writeSshString(wire, rawPub);
      } else if (activeAlgo === 'ecdsa-p256' || activeAlgo === 'ecdsa-p384') {
        const jwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
        const curveId = activeAlgo === 'ecdsa-p384' ? 'nistp384' : 'nistp256';
        prefix = `ecdsa-sha2-${curveId}`;
        const xBytes = b64UrlToBytes(jwk.x || '');
        const yBytes = b64UrlToBytes(jwk.y || '');
        const q = new Uint8Array(1 + xBytes.length + yBytes.length);
        q[0] = 0x04;
        q.set(xBytes, 1);
        q.set(yBytes, 1 + xBytes.length);
        writeSshText(wire, prefix);
        writeSshText(wire, curveId);
        writeSshString(wire, q);
      } else {
        const jwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
        prefix = 'ssh-rsa';
        const eBytes = b64UrlToBytes(jwk.e || '');
        const nBytes = b64UrlToBytes(jwk.n || '');
        writeSshText(wire, prefix);
        writeSshMpint(wire, eBytes);
        writeSshMpint(wire, nBytes);
      }

      const wireBytes = new Uint8Array(wire);
      const wireB64 = bytesToBase64(wireBytes);
      const cleanComment = keyComment.trim();
      const fullPub = cleanComment ? `${prefix} ${wireB64} ${cleanComment}` : `${prefix} ${wireB64}`;

      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', wireBytes));
      const fp = `SHA256:${bytesToBase64(digest).replace(/=+$/, '')}`;

      const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
      const pem = formatPkcs8Pem(pkcs8);

      setPublicKey(fullPub);
      setPrivateKey(pem);
      setFingerprint(fp);
    } catch {
      setError('Не удалось сгенерировать ключи в текущем браузере.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    generateKeys('ecdsa-p256', 'user@intab');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filePrefix =
    algo === 'ed25519'
      ? 'id_ed25519'
      : algo === 'ecdsa-p256' || algo === 'ecdsa-p384'
        ? 'id_ecdsa'
        : 'id_rsa';

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {tx('Алгоритм ключа')}
            </label>
            <select
              value={algo}
              onChange={(e) => {
                const next = e.target.value as SshAlgo;
                setAlgo(next);
                generateKeys(next, comment);
              }}
              className="w-full h-10 px-3 rounded-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium"
            >
              <option value="ed25519">Ed25519 (Modern / Fast)</option>
              <option value="ecdsa-p256">ECDSA P-256 (nistp256)</option>
              <option value="ecdsa-p384">ECDSA P-384 (nistp384)</option>
              <option value="rsa-2048">RSA 2048-bit (SHA-256)</option>
              <option value="rsa-4096">RSA 4096-bit (High security)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {tx('Комментарий (email или метка)')}
            </label>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="user@server"
              className="w-full h-10 px-3 rounded-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-mono"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              disabled={busy}
              onClick={() => generateKeys(algo, comment)}
              className="w-full h-10 px-4 rounded-[11px] luma-btn-dark text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              <span>{tx('Сгенерировать новую пару')}</span>
            </button>
          </div>
        </div>

        {usedFallback && (
          <div className="p-3 rounded-[12px] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200">
            {tx('Браузер не поддерживает Ed25519 в WebCrypto — автоматически выбран надёжный ECDSA P-256.')}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-[12px] border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
            {tx(error)}
          </div>
        )}

        {fingerprint && (
          <div className="p-3 rounded-[12px] bg-[#F3F4F6] dark:bg-[#0F1012] border border-zinc-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">{tx('Отпечаток')}:</span>
              <code className="text-xs font-mono text-zinc-900 dark:text-zinc-100 truncate">{fingerprint}</code>
            </div>
            <CopyButton text={fingerprint} />
          </div>
        )}
      </div>

      {/* Public & Private outputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {tx('Публичный ключ (OpenSSH .pub)')}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <CopyButton text={publicKey} />
              <button
                type="button"
                disabled={!publicKey}
                onClick={() => downloadText(publicKey + '\n', `${filePrefix}.pub`)}
                className="h-8 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.pub</span>
              </button>
            </div>
          </div>
          <textarea
            readOnly
            value={publicKey}
            rows={7}
            className="w-full p-3 rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-[#F8F9FA] dark:bg-[#0F1012] font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 resize-none"
          />
        </div>

        <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {tx('Приватный ключ (PKCS#8 .pem)')}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <CopyButton text={privateKey} />
              <button
                type="button"
                disabled={!privateKey}
                onClick={() => downloadText(privateKey, `${filePrefix}.pem`)}
                className="h-8 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.pem</span>
              </button>
            </div>
          </div>
          <textarea
            readOnly
            value={privateKey}
            rows={7}
            className="w-full p-3 rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-[#F8F9FA] dark:bg-[#0F1012] font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 resize-none"
          />
        </div>
      </div>

      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
        {tx('Ключи создаются через встроенный WebCrypto API вашего браузера и никогда не покидают устройство.')}
      </p>
    </div>
  );
};
