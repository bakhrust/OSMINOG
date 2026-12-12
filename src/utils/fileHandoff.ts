import { ToolId } from '../types/tools';
import { matchToolsForFile } from './fileMatch';

export interface ToolOutputRecord {
  id: string;
  file: File;
  name: string;
  ext: string;
  sizeLabel: string;
  matchedIds: ToolId[];
  createdAt: number;
}

const MAX_SESSION_OUTPUTS = 12;

let lastOutput: ToolOutputRecord | null = null;
let sessionOutputs: ToolOutputRecord[] = [];
let pendingHandoffFiles: File[] | null = null;
let pendingHandoffText: string | null = null;
const outputListeners = new Set<(record: ToolOutputRecord | null) => void>();
const sessionListeners = new Set<(records: ToolOutputRecord[]) => void>();

function formatQuickSize(bytes: number): string {
  if (bytes < 1024) return `${Math.max(1, bytes)} B`;
  const kb = bytes / 1024;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(kb))} KB`;
}

export function recordToolOutput(file: File): void {
  const ext = (file.name.split('.').pop() || 'FILE').toUpperCase();
  const record: ToolOutputRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    file,
    name: file.name,
    ext,
    sizeLabel: formatQuickSize(file.size),
    matchedIds: matchToolsForFile(file.name, file.type),
    createdAt: Date.now(),
  };
  lastOutput = record;
  sessionOutputs = [record, ...sessionOutputs].slice(0, MAX_SESSION_OUTPUTS);
  outputListeners.forEach((listener) => listener(lastOutput));
  sessionListeners.forEach((listener) => listener(sessionOutputs));
}

export function clearLastOutput(): void {
  if (!lastOutput) return;
  lastOutput = null;
  outputListeners.forEach((listener) => listener(null));
}

export function getLastOutput(): ToolOutputRecord | null {
  return lastOutput;
}

export function subscribeLastOutput(listener: (record: ToolOutputRecord | null) => void): () => void {
  outputListeners.add(listener);
  listener(lastOutput);
  return () => {
    outputListeners.delete(listener);
  };
}

export function clearSessionOutputs(): void {
  if (sessionOutputs.length === 0) return;
  sessionOutputs = [];
  sessionListeners.forEach((listener) => listener(sessionOutputs));
}

export function subscribeSessionOutputs(listener: (records: ToolOutputRecord[]) => void): () => void {
  sessionListeners.add(listener);
  listener(sessionOutputs);
  return () => {
    sessionListeners.delete(listener);
  };
}

export function setPendingHandoffFiles(files: File[]): void {
  pendingHandoffFiles = files.length > 0 ? files : null;
}

export function consumePendingHandoffFiles(): File[] | null {
  const files = pendingHandoffFiles;
  pendingHandoffFiles = null;
  return files;
}

export function setPendingHandoffText(text: string | null): void {
  pendingHandoffText = text;
}

export function consumePendingHandoffText(): string | null {
  const text = pendingHandoffText;
  pendingHandoffText = null;
  return text;
}

type DropZonePasteHandler = (files: File[]) => void;

interface DropZoneEntry {
  handler: DropZonePasteHandler;
  isActive?: () => boolean;
}

const dropZoneHandlers: DropZoneEntry[] = [];

export function registerDropZoneHandler(
  handler: DropZonePasteHandler,
  isActive?: () => boolean
): () => void {
  const entry: DropZoneEntry = { handler, isActive };
  dropZoneHandlers.push(entry);
  return () => {
    const idx = dropZoneHandlers.indexOf(entry);
    if (idx !== -1) dropZoneHandlers.splice(idx, 1);
  };
}

export function dispatchPasteFiles(files: File[]): boolean {
  if (files.length === 0 || dropZoneHandlers.length === 0) return false;
  const activeEntry =
    dropZoneHandlers.find((entry) => (entry.isActive ? entry.isActive() : true)) ??
    dropZoneHandlers[0];
  if (!activeEntry) return false;
  activeEntry.handler(files);
  return true;
}
