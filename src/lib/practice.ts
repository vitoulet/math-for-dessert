export type Operation = 'addition' | 'multiplication' | 'division'

export type PracticeCounts = {
  addition: number
  multiplication: number
  division: number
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

const STORAGE_KEY = 'math-practice-counts'

export const DEFAULT_COUNTS: PracticeCounts = {
  addition: 5,
  multiplication: 5,
  division: 5,
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1))
}

function questionKey(question: Omit<Question, 'id'>): string {
  return `${question.operation}:${question.left}:${question.right}`
}

function makeAddition(): Omit<Question, 'id'> {
  const left = randomInt(1, 20)
  const right = randomInt(1, 20)
  return {
    operation: 'addition',
    left,
    right,
    answer: left + right,
    symbol: '+',
  }
}

function makeMultiplication(): Omit<Question, 'id'> {
  const left = randomInt(1, 10)
  const right = randomInt(1, 10)
  return {
    operation: 'multiplication',
    left,
    right,
    answer: left * right,
    symbol: '×',
  }
}

function makeDivision(): Omit<Question, 'id'> {
  const right = randomInt(1, 10)
  const answer = randomInt(1, 10)
  return {
    operation: 'division',
    left: right * answer,
    right,
    answer,
    symbol: '÷',
  }
}

function makeQuestion(operation: Operation): Omit<Question, 'id'> {
  if (operation === 'addition') return makeAddition()
  if (operation === 'multiplication') return makeMultiplication()
  return makeDivision()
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

export function buildSession(counts: PracticeCounts): Question[] {
  const operations: Operation[] = [
    ...Array.from({ length: counts.addition }, () => 'addition' as const),
    ...Array.from(
      { length: counts.multiplication },
      () => 'multiplication' as const,
    ),
    ...Array.from({ length: counts.division }, () => 'division' as const),
  ]

  const used = new Set<string>()
  const questions = shuffle(operations).map((operation, index) => {
    let draft = makeQuestion(operation)
    let attempts = 0
    while (used.has(questionKey(draft)) && attempts < 40) {
      draft = makeQuestion(operation)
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

export function loadCounts(): PracticeCounts {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_COUNTS
    const parsed = JSON.parse(raw) as Partial<PracticeCounts>
    return {
      addition: clampCount(parsed.addition ?? DEFAULT_COUNTS.addition),
      multiplication: clampCount(
        parsed.multiplication ?? DEFAULT_COUNTS.multiplication,
      ),
      division: clampCount(parsed.division ?? DEFAULT_COUNTS.division),
    }
  } catch {
    return DEFAULT_COUNTS
  }
}

export function saveCounts(counts: PracticeCounts): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(counts))
}
