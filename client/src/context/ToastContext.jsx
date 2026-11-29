import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import Toast from '../components/Toast';

const ToastContext = createContext(null);
let nextToastId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));

    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (message, options = {}) => {
      const id = nextToastId;
      nextToastId += 1;

      const toast = {
        id,
        message,
        type: options.type || 'success',
        duration: options.duration || 4200
      };

      setToasts((current) => {
        const next = [...current, toast];
        return next.length > 3 ? next.slice(1) : next;
      });

      const timer = setTimeout(() => dismiss(id), toast.duration);
      timers.current.set(id, timer);

      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    const current = timers.current;

    return () => {
      current.forEach((timer) => clearTimeout(timer));
      current.clear();
    };
  }, []);

  const value = useMemo(() => ({ showToast, dismiss }), [showToast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast должен использоваться внутри ToastProvider.');
  }

  return context;
}
