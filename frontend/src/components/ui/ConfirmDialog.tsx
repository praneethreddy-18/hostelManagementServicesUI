import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle, Loader2, ShieldAlert, X } from 'lucide-react';

export type ConfirmVariant = 'danger' | 'warning' | 'primary';

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  onConfirm?: () => Promise<void> | void;
}

interface ActiveConfirmState extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<ActiveConfirmState | null>(null);
  const [processing, setProcessing] = useState(false);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>(resolve => {
      setProcessing(false);
      setDialog({ ...options, resolve });
    });
  }, []);

  const handleCancel = useCallback(() => {
    if (processing || !dialog) return;
    dialog.resolve(false);
    setDialog(null);
  }, [dialog, processing]);

  const handleAccept = useCallback(async () => {
    if (processing || !dialog) return;
    if (dialog.onConfirm) {
      setProcessing(true);
      try {
        await dialog.onConfirm();
        dialog.resolve(true);
        setDialog(null);
      } catch {
        setProcessing(false);
      }
      return;
    }
    dialog.resolve(true);
    setDialog(null);
  }, [dialog, processing]);

  useEffect(() => {
    if (!dialog) return;
    const focusTimer = window.setTimeout(() => {
      confirmBtnRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) {
        e.preventDefault();
        handleCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dialog, processing, handleCancel]);

  const variant: ConfirmVariant = dialog?.variant || 'warning';

  const confirmButtonStyle: React.CSSProperties =
    variant === 'danger'
      ? { background: 'linear-gradient(135deg, #ef4444, #dc2626)', boxShadow: '0 6px 18px rgba(239, 68, 68, 0.35)' }
      : variant === 'warning'
      ? { background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#0b1120', fontWeight: 700, boxShadow: '0 6px 18px rgba(245, 158, 11, 0.3)' }
      : {};

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {dialog && (
        <div
          className="modal-overlay"
          style={{ zIndex: 250 }}
          onClick={e => {
            if (e.target === e.currentTarget && !processing) {
              handleCancel();
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-desc"
            className="glass-panel animate-fade-in modal-card-sm"
            style={{ maxWidth: 440, borderRadius: 20 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className={`confirm-icon-badge confirm-icon-${variant}`}>
                  {variant === 'danger' ? (
                    <ShieldAlert size={22} />
                  ) : variant === 'warning' ? (
                    <AlertTriangle size={22} />
                  ) : (
                    <HelpCircle size={22} />
                  )}
                </div>
                <h3 id="confirm-dialog-title" style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                  {dialog.title}
                </h3>
              </div>
              <button
                type="button"
                disabled={processing}
                onClick={handleCancel}
                aria-label="Close confirmation dialog"
                className="btn-glass"
                style={{ width: 32, height: 32, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
              >
                <X size={16} />
              </button>
            </div>

            <p id="confirm-dialog-desc" style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: 24 }}>
              {dialog.description}
            </p>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                type="button"
                className="btn btn-glass"
                style={{ flex: 1 }}
                disabled={processing}
                onClick={handleCancel}
              >
                {dialog.cancelText || 'Cancel'}
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, ...confirmButtonStyle }}
                disabled={processing}
                onClick={handleAccept}
              >
                {processing ? (
                  <>
                    <Loader2 size={16} className="spin-icon" /> Processing...
                  </>
                ) : (
                  dialog.confirmText || 'Confirm'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return ctx.confirm;
}
