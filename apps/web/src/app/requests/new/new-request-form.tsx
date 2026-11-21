'use client'

import { useActionState } from 'react'

import { errorId, FormField, inputClassName } from '@/components/form-field'
import { categoryLabels, priorityLabels } from '@/lib/labels'

import { createRequest, type CreateRequestState } from './actions'

const initialState: CreateRequestState = {}

export function NewRequestForm() {
  const [state, formAction, pending] = useActionState(createRequest, initialState)
  const errors = state.errors ?? {}
  const values = state.values

  // aria props that tie an input to its error message under the field.
  const invalid = (field: string) => (errors[field] ? { 'aria-invalid': true, 'aria-describedby': errorId(field) } : {})

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.message && (
        <div
          role="alert"
          className={`rounded-md border px-4 py-3 text-sm ${
            state.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {state.message}
        </div>
      )}

      <FormField label="หัวข้อ" htmlFor="title" errors={errors.title} hint="5-150 ตัวอักษร">
        <input
          id="title"
          name="title"
          type="text"
          required
          minLength={5}
          maxLength={150}
          defaultValue={values?.title}
          className={inputClassName}
          {...invalid('title')}
        />
      </FormField>

      <FormField label="รายละเอียด" htmlFor="description" errors={errors.description} hint="10-5000 ตัวอักษร">
        <textarea
          id="description"
          name="description"
          rows={5}
          required
          minLength={10}
          maxLength={5000}
          defaultValue={values?.description}
          className={inputClassName}
          {...invalid('description')}
        />
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="หมวดหมู่" htmlFor="category" errors={errors.category}>
          <select
            id="category"
            name="category"
            required
            defaultValue={values?.category ?? ''}
            className={inputClassName}
            {...invalid('category')}
          >
            <option value="" disabled>
              เลือกหมวดหมู่
            </option>
            {Object.entries(categoryLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="ความสำคัญ" htmlFor="priority" errors={errors.priority}>
          <select
            id="priority"
            name="priority"
            defaultValue={values?.priority ?? 'medium'}
            className={inputClassName}
            {...invalid('priority')}
          >
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField label="ชื่อผู้แจ้ง" htmlFor="requesterName" errors={errors.requesterName}>
        <input
          id="requesterName"
          name="requesterName"
          type="text"
          required
          maxLength={100}
          autoComplete="name"
          defaultValue={values?.requesterName}
          className={inputClassName}
          {...invalid('requesterName')}
        />
      </FormField>

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? 'กำลังส่ง...' : 'ส่งคำขอ'}
      </button>
    </form>
  )
}
