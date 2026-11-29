export default function TextField({
  id,
  label,
  type = 'text',
  error,
  hint,
  icon,
  action,
  ...props
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      {label && (
        <label className="field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className={`field__control${action ? ' field__control--action' : ''}`}>
        {icon && (
          <span className="field__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <input
          id={id}
          type={type}
          className="field__input"
          {...props}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
        />
        {action && <div className="field__action">{action}</div>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="field__error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
