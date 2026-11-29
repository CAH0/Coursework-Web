import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from './icons';

const TYPE_ICONS = {
  success: CheckIcon,
  error: AlertIcon,
  info: InfoIcon
};

export default function Toast({ toast, onDismiss }) {
  const Icon = TYPE_ICONS[toast.type] || InfoIcon;
  const role = toast.type === 'error' ? 'alert' : 'status';

  return (
    <div className={`toast toast--${toast.type}`} role={role}>
      <span className="toast__icon" aria-hidden="true">
        <Icon />
      </span>
      <p className="toast__message">{toast.message}</p>
      <button
        type="button"
        className="toast__close"
        onClick={() => onDismiss(toast.id)}
        aria-label="Закрыть уведомление"
      >
        <CloseIcon />
      </button>
      <span
        className="toast__timer"
        style={{ animationDuration: `${toast.duration}ms` }}
        aria-hidden="true"
      />
    </div>
  );
}
