import { Button } from '@/components/ui/button'

type NumberPadProps = {
  disabled?: boolean
  onDigit: (digit: string) => void
  onDelete: () => void
  onSubmit: () => void
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

export function NumberPad({
  disabled = false,
  onDigit,
  onDelete,
  onSubmit,
}: NumberPadProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {DIGITS.map((digit) => (
        <Button
          key={digit}
          type="button"
          variant="secondary"
          disabled={disabled}
          className="h-16 rounded-2xl text-3xl font-black"
          onClick={() => onDigit(digit)}
        >
          {digit}
        </Button>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        className="h-16 rounded-2xl text-xl font-bold"
        onClick={onDelete}
      >
        Delete
      </Button>
      <Button
        type="button"
        variant="secondary"
        disabled={disabled}
        className="h-16 rounded-2xl text-3xl font-black"
        onClick={() => onDigit('0')}
      >
        0
      </Button>
      <Button
        type="button"
        disabled={disabled}
        className="h-16 rounded-2xl text-xl font-bold"
        onClick={onSubmit}
      >
        Check
      </Button>
    </div>
  )
}
