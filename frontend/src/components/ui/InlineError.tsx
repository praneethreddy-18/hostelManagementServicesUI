import { AlertCircle } from 'lucide-react';

export function InlineError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="inline-error">
      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{message}</span>
    </div>
  );
}
