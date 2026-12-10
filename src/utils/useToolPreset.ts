import { useEffect, useState } from 'react';

const PRESET_PREFIX = 'intab_preset_v1_';

export function useToolPreset<T>(
  presetKey: string,
  defaultValue: T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const storageKey = `${PRESET_PREFIX}${presetKey}`;

  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (
          typeof defaultValue === 'object' &&
          defaultValue !== null &&
          !Array.isArray(defaultValue) &&
          typeof parsed === 'object' &&
          parsed !== null &&
          !Array.isArray(parsed)
        ) {
          return { ...defaultValue, ...parsed };
        }
        return parsed as T;
      }
    } catch {
      // ignore storage errors
    }
    return defaultValue;
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, value]);

  return [value, setValue];
}
