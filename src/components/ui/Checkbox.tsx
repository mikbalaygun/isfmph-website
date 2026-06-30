interface CheckboxProps { label: string; name: string; checked: boolean; onChange: (c: boolean) => void; required?: boolean; error?: string }
export default function Checkbox({ label, name, checked, onChange, required, error }: CheckboxProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-start gap-2 cursor-pointer">
        <input type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-secondary focus:ring-secondary/50" required={required} aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} />
        <span className="text-sm text-neutral-700">{label}{required && <span className="text-error ml-0.5">*</span>}</span>
      </label>
      {error && <p id={`${name}-error`} className="text-xs text-error">{error}</p>}
    </div>
  )
}
