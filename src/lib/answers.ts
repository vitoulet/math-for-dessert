import {
  addDependencies,
  create,
  divideDependencies,
  equalDependencies,
  evaluateDependencies,
  multiplyDependencies,
} from 'mathjs/number'

const math = create({
  ...evaluateDependencies,
  ...equalDependencies,
  ...addDependencies,
  ...multiplyDependencies,
  ...divideDependencies,
})

type AnswerableQuestion = {
  operation: 'addition' | 'multiplication' | 'division'
  left: number
  right: number
}

const OPERATORS: Record<AnswerableQuestion['operation'], '+' | '*' | '/'> = {
  addition: '+',
  multiplication: '*',
  division: '/',
}

export function expectedAnswer(question: AnswerableQuestion): number {
  const expression = `${question.left} ${OPERATORS[question.operation]} ${question.right}`
  const value = math.evaluate(expression)
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) {
    throw new Error(`Could not evaluate ${expression}`)
  }
  return numeric
}

export function isCorrectAnswer(
  given: number,
  question: AnswerableQuestion,
): boolean {
  if (!Number.isFinite(given)) return false
  return math.equal(given, expectedAnswer(question)) === true
}
