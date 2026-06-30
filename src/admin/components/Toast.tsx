import { useEffect, useState } from 'react';

import { onToast, type ToastEvent } from '../lib/toast';

const AUTO_DISMISS_MS = 5_000;

const TYPE_STYLES: Record<ToastEvent['type'], string> = {
  success: 'bg-green-600 text-white',
  error: 'bg-red-600 text-white',
  warning: 'bg-yellow-500 text-white',
  info: 'bg-blue-600 text-white',
};

export function Toast() {
  const [toasts, setToasts] = useState<ToastEvent[]>([]);

  useEffect(() => {
    const unsubscribe = onToast((event) => {
      setToasts((prev) => [...prev, event]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== event.id));
      }, AUTO_DISMISS_MS);
    });

    return unsubscribe;
  }, []);

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="alert"
          className={`flex items-center gap-3 rounded-lg px-4 py-3 shadow-lg ${TYPE_STYLES[t.type]}`}
        >
          <span className="text-sm font-medium">{t.message}</span>
          <button
            type="button"
            aria-label="Bildirimi kapat"
            className="ml-auto shrink-0 opacity-80 hover:opacity-100"
            onClick={() => dismiss(t.id)}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
