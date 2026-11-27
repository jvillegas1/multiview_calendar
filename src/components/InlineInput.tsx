import { useState, useRef, useEffect, useCallback } from 'react';
import { useRefresh } from '@/lib/refresh';
import clsx from 'clsx';

type FieldStatus = 'idle' | 'saving' | 'success' | 'warning' | 'error';

interface InlineInputProps {
  value: string | null;
  onSave: (value: string | null) => Promise<{ success: boolean; warnings?: string[] }>;
  placeholder?: string;
  className?: string;
  mono?: boolean;
  debounceMs?: number;
}

export function InlineInput({ value, onSave, placeholder = '', className = '', mono = false, debounceMs = 800 }: InlineInputProps) {
  const { refresh } = useRefresh();
  const [localValue, setLocalValue] = useState(value || '');
  const [status, setStatus] = useState<FieldStatus>('idle');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setLocalValue(value || ''); }, [value]);

  const saveValue = useCallback(async (newValue: string) => {
    setStatus('saving');
    try {
      const result = await onSave(newValue || null);
      setStatus(result.success ? (result.warnings?.length ? 'warning' : 'success') : 'error');
      if (result.success) {
        await refresh();
      }
    } catch { setStatus('error'); }
    setTimeout(() => setStatus('idle'), 2000);
  }, [onSave, refresh]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      if (newValue !== (value || '')) saveValue(newValue);
    }, debounceMs);
  };

  const handleBlur = () => {
    if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
    if (localValue !== (value || '')) saveValue(localValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') inputRef.current?.blur();
    if (e.key === 'Escape') { setLocalValue(value || ''); inputRef.current?.blur(); }
  };

  const icons: Record<FieldStatus, string | null> = { idle: null, saving: '⟳', success: '✓', warning: '⚠', error: '✕' };
  const colors: Record<string, string> = { saving: 'var(--status-info)', success: 'var(--status-ready)', warning: 'var(--status-warning)', error: 'var(--status-live)' };

  return (
    <div className={clsx('inline-field', status, className)}>
      <input ref={inputRef} type="text" value={localValue} onChange={handleChange} onBlur={handleBlur} onKeyDown={handleKeyDown} placeholder={placeholder} className={clsx('w-full', mono && 'mono')} style={{ paddingRight: status !== 'idle' ? '28px' : undefined }} />
      {status !== 'idle' && <span className="field-status" style={{ color: colors[status] }}>{icons[status]}</span>}
    </div>
  );
}
