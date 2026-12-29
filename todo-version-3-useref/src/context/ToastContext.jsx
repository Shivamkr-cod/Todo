import { useState, useCallback, useRef, useEffect } from 'react';
import { ToastContext } from './toast-context';
import './Toast.css';

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const removeToast = useCallback((id) => {
    const timerId = timersRef.current.get(id);
    if (timerId) {
      clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3000, action = null) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message, type, action }]);

    if (duration > 0) {
      const timerId = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
      timersRef.current.set(id, timerId);
    }
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <div className="toast-container-custom" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === 'danger' || toast.type === 'error' ? 'alert' : 'status'}
            className={`custom-toast custom-toast-${toast.type}`}
          >
            <span className="flex-grow-1">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="toast-action-btn"
                onClick={() => {
                  if (typeof toast.action.onClick === 'function') {
                    toast.action.onClick();
                  }
                  removeToast(toast.id);
                }}
              >
                {toast.action.label || 'Undo'}
              </button>
            )}
            <button
              type="button"
              className="toast-close-btn"
              onClick={() => removeToast(toast.id)}
              aria-label="Close notification"
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
