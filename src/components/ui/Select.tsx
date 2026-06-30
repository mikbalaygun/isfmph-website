interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> { label: string; options: { value: string; label: string }[]; error?: string }
export default function Select({ label, name, options, error, className = '', ...props }: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium text-neutral-700">{label}{props.required && <span className="text-error ml-0.5">*</span>}</label>
      <select id={name} name={name} className={`rounded-xl border px-4 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-secondary/50 bg-white ${error ? 'border-error' : 'border-neutral-300 hover:border-neutral-400'} ${className}`} aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} {...props}>
        <option value="">Select...</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <p id={`${name}-error`} className="text-xs text-error">{error}</p>}
    </div>
  )
}
