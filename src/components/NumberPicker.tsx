import { Button } from '@/components/ui/button'

type NumberPickerProps = {
  label: string
  numbers: number[]
  selected: number[]
  onChange: (selected: number[]) => void
}

export function NumberPicker({
  label,
  numbers,
  selected,
  onChange,
}: NumberPickerProps) {
  const selectedSet = new Set(selected)

  function toggle(value: number) {
    if (selectedSet.has(value)) {
      onChange(selected.filter((item) => item !== value))
      return
    }
    onChange([...selected, value].sort((a, b) => a - b))
  }

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-700">{label}</p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            className="h-8 rounded-xl px-2 text-xs font-bold"
            onClick={() => onChange([...numbers])}
          >
            All
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-8 rounded-xl px-2 text-xs font-bold"
            onClick={() => onChange([])}
          >
            Clear
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {numbers.map((value) => {
          const isSelected = selectedSet.has(value)
          return (
            <Button
              key={value}
              type="button"
              variant={isSelected ? 'default' : 'secondary'}
              aria-pressed={isSelected}
              className="h-11 rounded-xl text-lg font-black"
              onClick={() => toggle(value)}
            >
              {value}
            </Button>
          )
        })}
      </div>
    </div>
  )
}
