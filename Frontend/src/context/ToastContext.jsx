import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Icon } from '../components/ui/Icon';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const remove = useCallback((id) => {
    setToasts((liste) => liste.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message, ton = 'info') => {
      if (!message) return;
      const id = ++idRef.current;
      setToasts((liste) => [...liste.slice(-2), { id, message, ton }]);
      window.setTimeout(() => remove(id), 4200);
    },
    [remove]
  );

  const value = useMemo(
    () => ({
      toast: push,
      success: (m) => push(m, 'success'),
      error: (m) => push(m, 'error'),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.ton}`}>
            <span className="toast-icon" aria-hidden="true">
              <Icon name={t.ton === 'error' ? 'alert' : 'check'} size={16} />
            </span>
            <p>{t.message}</p>
            <button
              type="button"
              className="toast-close"
              onClick={() => remove(t.id)}
              aria-label="Fermer la notification"
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext);
}
