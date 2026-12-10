import { ToolId } from '../types/tools';
import { matchToolsForFile } from './fileMatch';

export interface ToolOutputRecord {
  file: File;
  name: string;
  ext: string;
  sizeLabel: string;
  matchedIds: ToolId[];
  createdAt: number;
}

let lastOutput: ToolOutputRecord | null = null;
let pendingHandoffFiles: File[] | null = null;
let pendingHandoffText: string | null = null;
const outputListeners = new Set<(record: ToolOutputRecord | null) => void>();

function formatQuickSize(bytes: number): string {
  if (bytes < 1024) return `${Math.max(1, bytes)} B`;
  const kb = bytes / 1024;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(kb))} KB`;
}

export function recordToolOutput(file: File): void {
  const ext = (file.name.split('.').pop() || 'FILE').toUpperCase();
  lastOutput = {
    file,
    name: file.name,
    ext,
    sizeLabel: formatQuickSize(file.size),
    matchedIds: matchToolsForFile(file.name, file.type),
    createdAt: Date.now(),
  };
  outputListeners.forEach((listener) => listener(lastOutput));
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

const dropZoneHandlers: DropZonePasteHandler[] = [];

export function registerDropZoneHandler(handler: DropZonePasteHandler): () => void {
  dropZoneHandlers.push(handler);
  return () => {
    const idx = dropZoneHandlers.indexOf(handler);
    if (idx !== -1) dropZoneHandlers.splice(idx, 1);
  };
}

export function dispatchPasteFiles(files: File[]): boolean {
  if (files.length === 0 || dropZoneHandlers.length === 0) return false;
  dropZoneHandlers[0](files);
  return true;
}
