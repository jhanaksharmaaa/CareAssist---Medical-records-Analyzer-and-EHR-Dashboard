import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function Field({
  label,
  required,
  icon: Icon,
  hint,
  error,
  success,
  floating = false,
  className = '',
  id,
  children,
}) {
  const fieldId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  const wrapClass = floating ? 'floating-field' : 'input-icon-wrap';

  return (
    <div className={`field ${className}`}>
      {!floating && label && (
        <label htmlFor={fieldId}>
          {label} {required && <span className="req">*</span>}
        </label>
      )}
      <div className={wrapClass}>
        {Icon && <Icon aria-hidden="true" />}
        {floating && label && (
          <label htmlFor={fieldId}>
            {label} {required && <span className="req">*</span>}
          </label>
        )}
        {children(fieldId)}
        {success && <CheckCircle2 className="success-mark" size={16} aria-hidden="true" />}
        {error && <AlertCircle className="error-mark" size={16} aria-hidden="true" />}
      </div>
      {error && (
        <div className="field-error">
          <AlertCircle size={13} /> {error}
        </div>
      )}
      {hint && !error && <div className="field-hint">{hint}</div>}
    </div>
  );
}
