import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { MAX_PER_OPERATION } from '@/lib/practice'

type CountPickerProps = {
  id: string
  label: string
  hint: string
  value: number
  onChange: (value: number) => void
  children?: ReactNode
}

export function CountPicker({
  id,
  label,
  hint,
  value,
  onChange,
  children,
}: CountPickerProps) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
      <div className="mb-3">
        <Label htmlFor={id} className="text-lg font-bold text-slate-800">
          {label}
        </Label>
        <p className="mt-1 text-sm text-slate-500">{hint}</p>
      </div>
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          className="size-14 rounded-2xl text-3xl font-bold"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= 0}
          onClick={() => onChange(value - 1)}
        >
          −
        </Button>
        <output
          id={id}
          className="min-w-16 text-center text-4xl font-black tabular-nums text-blue-800"
        >
          {value}
        </output>
        <Button
          type="button"
          variant="secondary"
          className="size-14 rounded-2xl text-3xl font-bold"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= MAX_PER_OPERATION}
          onClick={() => onChange(value + 1)}
        >
          +
        </Button>
      </div>
      {children}
    </div>
  )
}
