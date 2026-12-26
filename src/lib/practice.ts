import { expectedAnswer } from '@/lib/answers'

export type Operation = 'addition' | 'multiplication' | 'division'

export type PracticeCounts = {
  addition: number
  multiplication: number
  division: number
}

export type PracticeNumbers = {
  addition: number[]
  multiplication: number[]
  division: number[]
}

export type PracticeSettings = {
  counts: PracticeCounts
  numbers: PracticeNumbers
}

export type Question = {
  id: string
  operation: Operation
  left: number
  right: number
  answer: number
  symbol: '+' | '×' | '÷'
}

export type QuestionResult = {
  question: Question
  firstAnswer: number
  secondAnswer: number | null
  solvedOn: 1 | 2 | null
}

export const OPERATION_LABELS: Record<Operation, string> = {
  addition: 'Additions',
  multiplication: 'Multiplications',
  division: 'Divisions',
}

export const MAX_PER_OPERATION = 20
export const ADDITION_NUMBERS = range(1, 20)
export const TABLE_NUMBERS = range(1, 12)
const PREVIOUS_TABLE_NUMBERS = range(1, 10)

const STORAGE_KEY = 'math-practice-settings'
const LEGACY_COUNTS_KEY = 'math-practice-counts'

export const DEFAULT_COUNTS: PracticeCounts = {
  addition: 5,
  multiplication: 5,
  division: 5,
}

export const DEFAULT_NUMBERS: PracticeNumbers = {
  addition: [...ADDITION_NUMBERS],
  multiplication: [...TABLE_NUMBERS],
  division: [...TABLE_NUMBERS],
}

export const DEFAULT_SETTINGS: PracticeSettings = {
  counts: DEFAULT_COUNTS,
  numbers: DEFAULT_NUMBERS,
}

function range(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index)
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function pick<T>(items: T[]): T {
  return items[randomInt(0, items.length - 1)]
}

function questionKey(question: Omit<Question, 'id'>): string {
  return `${question.operation}:${question.left}:${question.right}`
}

function makeAddition(selected: number[]): Omit<Question, 'id'> {
  const left = pick(selected)
  const right = pick(selected)
  const question = {
    operation: 'addition' as const,
    left,
    right,
    symbol: '+' as const,
  }
  return {
    ...question,
    answer: expectedAnswer(question),
  }
}

function makeMultiplication(tables: number[]): Omit<Question, 'id'> {
  const table = pick(tables)
  const other = randomInt(1, 10)
  const swap = Math.random() < 0.5
  const left = swap ? other : table
  const right = swap ? table : other
  const question = {
    operation: 'multiplication' as const,
    left,
    right,
    symbol: '×' as const,
  }
  return {
    ...question,
    answer: expectedAnswer(question),
  }
}

function makeDivision(divisors: number[]): Omit<Question, 'id'> {
  const right = pick(divisors)
  const quotient = randomInt(1, 10)
  const question = {
    operation: 'division' as const,
    left: right * quotient,
    right,
    symbol: '÷' as const,
  }
  return {
    ...question,
    answer: expectedAnswer(question),
  }
}

function makeQuestion(
  operation: Operation,
  numbers: PracticeNumbers,
): Omit<Question, 'id'> {
  if (operation === 'addition') return makeAddition(numbers.addition)
  if (operation === 'multiplication') {
    return makeMultiplication(numbers.multiplication)
  }
  return makeDivision(numbers.division)
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function totalQuestions(counts: PracticeCounts): number {
  return counts.addition + counts.multiplication + counts.division
}

export function clampCount(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(MAX_PER_OPERATION, Math.max(0, Math.round(value)))
}

function expandPreviousAllTables(selected: number[]): number[] {
  if (
    selected.length === PREVIOUS_TABLE_NUMBERS.length &&
    PREVIOUS_TABLE_NUMBERS.every((value, index) => selected[index] === value)
  ) {
    return [...TABLE_NUMBERS]
  }
  return selected
}

export function sanitizeNumbers(
  values: unknown,
  allowed: number[],
  fallback: number[],
): number[] {
  if (!Array.isArray(values)) return [...fallback]
  const allowedSet = new Set(allowed)
  const unique = [
    ...new Set(
      values
        .map((value) => Number(value))
        .filter((value) => allowedSet.has(value)),
    ),
  ].sort((a, b) => a - b)
  return unique
}

export function missingNumberSelection(settings: PracticeSettings): Operation[] {
  const missing: Operation[] = []
  if (settings.counts.addition > 0 && settings.numbers.addition.length === 0) {
    missing.push('addition')
  }
  if (
    settings.counts.multiplication > 0 &&
    settings.numbers.multiplication.length === 0
  ) {
    missing.push('multiplication')
  }
  if (settings.counts.division > 0 && settings.numbers.division.length === 0) {
    missing.push('division')
  }
  return missing
}

export function canStartSession(settings: PracticeSettings): boolean {
  return (
    totalQuestions(settings.counts) > 0 &&
    missingNumberSelection(settings).length === 0
  )
}

export function buildSession(settings: PracticeSettings): Question[] {
  const operations: Operation[] = [
    ...Array.from({ length: settings.counts.addition }, () => 'addition' as const),
    ...Array.from(
      { length: settings.counts.multiplication },
      () => 'multiplication' as const,
    ),
    ...Array.from(
      { length: settings.counts.division },
      () => 'division' as const,
    ),
  ]

  const used = new Set<string>()
  const questions = shuffle(operations).map((operation, index) => {
    let draft = makeQuestion(operation, settings.numbers)
    let attempts = 0
    while (used.has(questionKey(draft)) && attempts < 40) {
      draft = makeQuestion(operation, settings.numbers)
      attempts += 1
    }
    used.add(questionKey(draft))
    return { ...draft, id: `${operation}-${index}-${questionKey(draft)}` }
  })

  return questions
}

export function summarize(results: QuestionResult[]) {
  const byOperation = {
    addition: { total: 0, mistakes: 0, missed: 0 },
    multiplication: { total: 0, mistakes: 0, missed: 0 },
    division: { total: 0, mistakes: 0, missed: 0 },
  }

  let firstTryCorrect = 0
  let secondTryCorrect = 0
  let missed = 0
  let mistakes = 0

  for (const result of results) {
    const bucket = byOperation[result.question.operation]
    bucket.total += 1

    if (result.solvedOn === 1) {
      firstTryCorrect += 1
      continue
    }

    mistakes += 1
    bucket.mistakes += 1

    if (result.solvedOn === 2) {
      secondTryCorrect += 1
    } else {
      missed += 1
      bucket.missed += 1
      mistakes += 1
      bucket.mistakes += 1
    }
  }

  return {
    total: results.length,
    firstTryCorrect,
    secondTryCorrect,
    missed,
    mistakes,
    byOperation,
  }
}

export function loadSettings(): PracticeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PracticeSettings>
      return {
        counts: {
          addition: clampCount(parsed.counts?.addition ?? DEFAULT_COUNTS.addition),
          multiplication: clampCount(
            parsed.counts?.multiplication ?? DEFAULT_COUNTS.multiplication,
          ),
          division: clampCount(parsed.counts?.division ?? DEFAULT_COUNTS.division),
        },
        numbers: {
          addition: sanitizeNumbers(
            parsed.numbers?.addition,
            ADDITION_NUMBERS,
            DEFAULT_NUMBERS.addition,
          ),
          multiplication: expandPreviousAllTables(
            sanitizeNumbers(
              parsed.numbers?.multiplication,
              TABLE_NUMBERS,
              DEFAULT_NUMBERS.multiplication,
            ),
          ),
          division: expandPreviousAllTables(
            sanitizeNumbers(
              parsed.numbers?.division,
              TABLE_NUMBERS,
              DEFAULT_NUMBERS.division,
            ),
          ),
        },
      }
    }

    const legacy = localStorage.getItem(LEGACY_COUNTS_KEY)
    if (!legacy) return DEFAULT_SETTINGS
    const parsed = JSON.parse(legacy) as Partial<PracticeCounts>
    return {
      counts: {
        addition: clampCount(parsed.addition ?? DEFAULT_COUNTS.addition),
        multiplication: clampCount(
          parsed.multiplication ?? DEFAULT_COUNTS.multiplication,
        ),
        division: clampCount(parsed.division ?? DEFAULT_COUNTS.division),
      },
      numbers: DEFAULT_NUMBERS,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: PracticeSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}
