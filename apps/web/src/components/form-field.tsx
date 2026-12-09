import type { ReactNode } from 'react'

// Shared input style for the form-field token in DESIGN.md (border, md corners, sm padding).
export const inputClassName =
  'block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 aria-[invalid=true]:border-red-700'

type FormFieldProps = {
  label: string
  // Must equal the id of the input inside, so clicking the label focuses the input.
  htmlFor: string
  errors?: string[]
  hint?: string
  children: ReactNode
}

export function errorId(htmlFor: string) {
  return `${htmlFor}-error`
}

export function FormField({ label, htmlFor, errors, hint, children }: FormFieldProps) {
  const error = errors?.[0]
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-900">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-sm text-slate-500">{hint}</p>}
      {error && (
        <p id={errorId(htmlFor)} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
