import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  variant: ToastVariant;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastRecord extends ToastOptions {
  id: string;
  exiting: boolean;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => string;
  success: (message: string, title?: string, duration?: number) => string;
  error: (message: string, title?: string, duration?: number) => string;
  warning: (message: string, title?: string, duration?: number) => string;
  info: (message: string, title?: string, duration?: number) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_TITLES: Record<ToastVariant, string> = {
  success: 'Success',
  error: 'Something went wrong',
  warning: 'Attention Needed',
  info: 'Update'
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  switch (variant) {
    case 'success':
      return <CheckCircle2 size={20} />;
    case 'error':
      return <AlertCircle size={20} />;
    case 'warning':
      return <AlertTriangle size={20} />;
    case 'info':
      return <Info size={20} />;
  }
}

function ToastItem({
  toast,
  onDismiss
}: {
  toast: ToastRecord;
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      role={toast.variant === 'error' ? 'alert' : 'status'}
      aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
      className={`toast-item toast-${toast.variant} ${toast.exiting ? 'toast-exit' : ''}`}
    >
      <div className="toast-icon-wrap">
        <ToastIcon variant={toast.variant} />
      </div>
      <div className="toast-content">
        <div className="toast-title">{toast.title || DEFAULT_TITLES[toast.variant]}</div>
        <div className="toast-message">{toast.message}</div>
      </div>
      <button
        type="button"
        className="toast-close-btn"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const removeNow = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const dismissToast = useCallback(
    (id: string) => {
      const existing = timersRef.current.get(id);
      if (existing) {
        window.clearTimeout(existing);
        timersRef.current.delete(id);
      }
      setToasts(prev => prev.map(t => (t.id === id ? { ...t, exiting: true } : t)));
      window.setTimeout(() => removeNow(id), 220);
    },
    [removeNow]
  );

  const showToast = useCallback(
    ({ variant, title, message, duration }: ToastOptions) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const ms = duration ?? (variant === 'error' ? 6000 : 4200);

      setToasts(prev => [...prev.slice(-4), { id, variant, title, message, duration: ms, exiting: false }]);

      if (ms > 0) {
        const timer = window.setTimeout(() => dismissToast(id), ms);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (message, title, duration) => showToast({ variant: 'success', title, message, duration }),
      error: (message, title, duration) => showToast({ variant: 'error', title, message, duration }),
      warning: (message, title, duration) => showToast({ variant: 'warning', title, message, duration }),
      info: (message, title, duration) => showToast({ variant: 'info', title, message, duration }),
      dismissToast
    }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container" aria-label="Notifications">
        {toasts.map(toast => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
