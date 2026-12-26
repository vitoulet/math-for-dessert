import { useEffect, useMemo, useRef, useState } from 'react'
import { CountPicker } from '@/components/CountPicker'
import { NumberPad } from '@/components/NumberPad'
import { NumberPicker } from '@/components/NumberPicker'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ADDITION_NUMBERS,
  OPERATION_LABELS,
  TABLE_NUMBERS,
  buildSession,
  canStartSession,
  loadSettings,
  missingNumberSelection,
  saveSettings,
  summarize,
  totalQuestions,
  type Operation,
  type PracticeSettings,
  type Question,
  type QuestionResult,
} from '@/lib/practice'
import { expectedAnswer, isCorrectAnswer } from '@/lib/answers'

type Screen = 'setup' | 'practice' | 'report'
type Feedback = 'correct' | 'retry' | 'revealed' | null

const MAX_ANSWER_DIGITS = 3

function isStandaloneApp(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  )
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('setup')
  const [settings, setSettings] = useState<PracticeSettings>(loadSettings)
  const [questions, setQuestions] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const [attempt, setAttempt] = useState<1 | 2>(1)
  const [answer, setAnswer] = useState('')
  const [firstWrongAnswer, setFirstWrongAnswer] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [results, setResults] = useState<QuestionResult[]>([])
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(
    null,
  )
  const [showInstallHelp, setShowInstallHelp] = useState(false)
  const gradedAttempt = useRef<string | null>(null)

  const question = questions[index]
  const plannedTotal = totalQuestions(settings.counts)
  const missingNumbers = missingNumberSelection(settings)
  const summary = useMemo(() => summarize(results), [results])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  }, [])

  useEffect(() => {
    if (screen !== 'practice') return

    const onKeyDown = (event: KeyboardEvent) => {
      if (feedback) return
      if (event.key >= '0' && event.key <= '9') {
        event.preventDefault()
        appendDigit(event.key)
      } else if (event.key === 'Backspace') {
        event.preventDefault()
        setAnswer((current) => current.slice(0, -1))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        submitAnswer()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  useEffect(() => {
    if (feedback !== 'correct' && feedback !== 'revealed') return
    const timer = window.setTimeout(() => {
      gradedAttempt.current = null
      if (index + 1 >= questions.length) {
        setScreen('report')
        setFeedback(null)
        return
      }
      setIndex((current) => current + 1)
      setAttempt(1)
      setAnswer('')
      setFirstWrongAnswer(null)
      setFeedback(null)
    }, feedback === 'correct' ? 900 : 1600)
    return () => window.clearTimeout(timer)
  }, [feedback, index, questions.length, question?.id])

  function updateCount(operation: Operation, value: number) {
    setSettings((current) => ({
      ...current,
      counts: { ...current.counts, [operation]: value },
    }))
  }

  function updateNumbers(operation: Operation, numbers: number[]) {
    setSettings((current) => ({
      ...current,
      numbers: { ...current.numbers, [operation]: numbers },
    }))
  }

  function startSession() {
    if (!canStartSession(settings)) return
    setQuestions(buildSession(settings))
    setResults([])
    setIndex(0)
    setAttempt(1)
    setAnswer('')
    setFirstWrongAnswer(null)
    setFeedback(null)
    gradedAttempt.current = null
    setScreen('practice')
  }

  function appendDigit(digit: string) {
    setAnswer((current) => {
      if (current.length >= MAX_ANSWER_DIGITS) return current
      if (current === '0') return digit
      return `${current}${digit}`
    })
  }

  function submitAnswer() {
    if (!question || feedback || answer === '') return
    const attemptKey = `${question.id}:${attempt}`
    if (gradedAttempt.current === attemptKey) return
    gradedAttempt.current = attemptKey
    const numericAnswer = Number(answer)
    const isCorrect = isCorrectAnswer(numericAnswer, question)

    if (isCorrect) {
      setResults((current) => [
        ...current,
        {
          question,
          firstAnswer: attempt === 1 ? numericAnswer : (firstWrongAnswer ?? numericAnswer),
          secondAnswer: attempt === 2 ? numericAnswer : null,
          solvedOn: attempt,
        },
      ])
      setFeedback('correct')
      return
    }

    if (attempt === 1) {
      setFirstWrongAnswer(numericAnswer)
      setAttempt(2)
      setAnswer('')
      setFeedback('retry')
      return
    }

    setResults((current) => [
      ...current,
      {
        question,
        firstAnswer: firstWrongAnswer ?? numericAnswer,
        secondAnswer: numericAnswer,
        solvedOn: null,
      },
    ])
    setFeedback('revealed')
  }

  function retryAfterMiss() {
    gradedAttempt.current = null
    setFeedback(null)
  }

  async function installApp() {
    if (!installEvent) {
      setShowInstallHelp(true)
      return
    }
    await installEvent.prompt()
    setInstallEvent(null)
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-lg flex-col px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
      {screen === 'setup' && (
        <SetupScreen
          settings={settings}
          plannedTotal={plannedTotal}
          missingNumbers={missingNumbers}
          canInstall={!isStandaloneApp()}
          showInstallHelp={showInstallHelp}
          onCountChange={updateCount}
          onNumbersChange={updateNumbers}
          onStart={startSession}
          onInstall={installApp}
        />
      )}

      {screen === 'practice' && question && (
        <PracticeScreen
          question={question}
          index={index}
          total={questions.length}
          attempt={attempt}
          answer={answer}
          feedback={feedback}
          onDigit={appendDigit}
          onDelete={() => setAnswer((current) => current.slice(0, -1))}
          onSubmit={submitAnswer}
          onRetry={retryAfterMiss}
        />
      )}

      {screen === 'report' && (
        <ReportScreen summary={summary} onAgain={() => setScreen('setup')} />
      )}
    </div>
  )
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
}

function SetupScreen({
  settings,
  plannedTotal,
  missingNumbers,
  canInstall,
  showInstallHelp,
  onCountChange,
  onNumbersChange,
  onStart,
  onInstall,
}: {
  settings: PracticeSettings
  plannedTotal: number
  missingNumbers: Operation[]
  canInstall: boolean
  showInstallHelp: boolean
  onCountChange: (operation: Operation, value: number) => void
  onNumbersChange: (operation: Operation, numbers: number[]) => void
  onStart: () => void
  onInstall: () => void
}) {
  const startEnabled = canStartSession(settings)

  return (
    <div className="flex flex-1 flex-col gap-5">
      <header className="pt-2">
        <p className="text-sm font-bold tracking-wide text-blue-700 uppercase">
          Primary school practice
        </p>
        <h1 className="mt-1 text-4xl font-black text-slate-900">Math Practice</h1>
        <p className="mt-2 text-base text-slate-600">
          Choose how many questions to try, then pick the numbers to practise.
          For multiplications, that can be tables such as 7 and 9. Each question
          has one extra chance if the first answer is wrong.
        </p>
      </header>

      <CountPicker
        id="count-addition"
        label="Additions"
        hint="Both numbers come from the numbers you pick"
        value={settings.counts.addition}
        onChange={(value) => onCountChange('addition', value)}
      >
        <NumberPicker
          label="Numbers to add"
          numbers={ADDITION_NUMBERS}
          selected={settings.numbers.addition}
          onChange={(numbers) => onNumbersChange('addition', numbers)}
        />
      </CountPicker>
      <CountPicker
        id="count-multiplication"
        label="Multiplications"
        hint="Pick the times tables, for example 7 and 9"
        value={settings.counts.multiplication}
        onChange={(value) => onCountChange('multiplication', value)}
      >
        <NumberPicker
          label="Tables to practise"
          numbers={TABLE_NUMBERS}
          selected={settings.numbers.multiplication}
          onChange={(numbers) => onNumbersChange('multiplication', numbers)}
        />
      </CountPicker>
      <CountPicker
        id="count-division"
        label="Divisions"
        hint="Exact divisions by the numbers you pick"
        value={settings.counts.division}
        onChange={(value) => onCountChange('division', value)}
      >
        <NumberPicker
          label="Divide by"
          numbers={TABLE_NUMBERS}
          selected={settings.numbers.division}
          onChange={(numbers) => onNumbersChange('division', numbers)}
        />
      </CountPicker>

      {plannedTotal === 0 && (
        <p className="rounded-2xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900">
          Pick at least one question to start.
        </p>
      )}
      {plannedTotal > 0 && missingNumbers.length > 0 && (
        <p className="rounded-2xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900">
          Pick at least one number for{' '}
          {missingNumbers
            .map((operation) => OPERATION_LABELS[operation].toLowerCase())
            .join(' and ')}
          .
        </p>
      )}

      <Button
        type="button"
        className="h-14 rounded-2xl text-lg font-bold"
        disabled={!startEnabled}
        onClick={onStart}
      >
        Start {plannedTotal} {plannedTotal === 1 ? 'question' : 'questions'}
      </Button>

      {canInstall && (
        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="text-lg">Install this app</CardTitle>
            <CardDescription>
              Add Math Practice to the home screen so it opens like an app and
              works offline.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button
              type="button"
              variant="secondary"
              className="h-12 rounded-2xl font-bold"
              onClick={onInstall}
            >
              Install on this device
            </Button>
            {showInstallHelp && (
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  On Android Chrome, open the browser menu and choose Install
                  app or Add to Home screen.
                </p>
                <p>
                  On iPhone, open the Share button and choose Add to Home
                  Screen.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function PracticeScreen({
  question,
  index,
  total,
  attempt,
  answer,
  feedback,
  onDigit,
  onDelete,
  onSubmit,
  onRetry,
}: {
  question: Question
  index: number
  total: number
  attempt: 1 | 2
  answer: string
  feedback: Feedback
  onDigit: (digit: string) => void
  onDelete: () => void
  onSubmit: () => void
  onRetry: () => void
}) {
  const progress = ((index + (feedback === 'correct' || feedback === 'revealed' ? 1 : 0)) / total) * 100

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-600">
          <span>
            Question {index + 1} of {total}
          </span>
          <span>{OPERATION_LABELS[question.operation]}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-blue-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <Card className="bg-white py-6">
        <CardContent className="flex flex-col items-center gap-4">
          <p className="text-sm font-bold tracking-wide text-blue-700 uppercase">
            {attempt === 1 ? 'First try' : 'Second try'}
          </p>
          <p className="text-5xl font-black tracking-tight text-slate-900 sm:text-6xl">
            {question.left} {question.symbol} {question.right}
          </p>
          <div
            className="flex h-20 w-full items-center justify-center rounded-2xl border-2 border-blue-200 bg-blue-50 text-5xl font-black tabular-nums text-blue-900"
            aria-live="polite"
          >
            {answer || ' '}
          </div>
        </CardContent>
      </Card>

      {feedback === 'correct' && (
        <p className="rounded-2xl bg-emerald-100 px-4 py-3 text-center text-lg font-bold text-emerald-800">
          Yes! That is right.
        </p>
      )}
      {feedback === 'retry' && (
        <div className="rounded-2xl bg-amber-100 px-4 py-3 text-center">
          <p className="text-lg font-bold text-amber-900">
            Not quite. You have one more try.
          </p>
          <Button
            type="button"
            className="mt-3 h-12 w-full rounded-2xl font-bold"
            onClick={onRetry}
          >
            Try again
          </Button>
        </div>
      )}
      {feedback === 'revealed' && (
        <p className="rounded-2xl bg-rose-100 px-4 py-3 text-center text-lg font-bold text-rose-800">
          The answer is {expectedAnswer(question)}.
        </p>
      )}
      {!feedback && answer === '' && (
        <p className="text-center text-sm text-slate-500">
          Tap the numbers, then Check.
        </p>
      )}

      <div className="mt-auto">
        <NumberPad
          disabled={feedback !== null}
          onDigit={onDigit}
          onDelete={onDelete}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  )
}

function ReportScreen({
  summary,
  onAgain,
}: {
  summary: ReturnType<typeof summarize>
  onAgain: () => void
}) {
  const operations: Operation[] = ['addition', 'multiplication', 'division']

  return (
    <div className="flex flex-1 flex-col gap-5">
      <header>
        <p className="text-sm font-bold tracking-wide text-blue-700 uppercase">
          Session report
        </p>
        <h1 className="mt-1 text-4xl font-black text-slate-900">
          {summary.mistakes === 0
            ? 'No mistakes!'
            : `${summary.mistakes} ${summary.mistakes === 1 ? 'mistake' : 'mistakes'}`}
        </h1>
        <p className="mt-2 text-base text-slate-600">
          A mistake is a wrong answer. Each question allowed one extra try.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Questions" value={summary.total} />
        <Stat label="Right first try" value={summary.firstTryCorrect} />
        <Stat label="Right second try" value={summary.secondTryCorrect} />
        <Stat label="Missed after 2 tries" value={summary.missed} />
      </div>

      <Card className="bg-white">
        <CardHeader>
          <CardTitle>By operation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {operations.map((operation) => {
            const row = summary.byOperation[operation]
            if (row.total === 0) return null
            return (
              <div
                key={operation}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3"
              >
                <span className="font-bold text-slate-800">
                  {OPERATION_LABELS[operation]}
                </span>
                <span className="text-sm text-slate-600">
                  {row.mistakes} {row.mistakes === 1 ? 'mistake' : 'mistakes'} ·{' '}
                  {row.missed} missed
                </span>
              </div>
            )
          })}
        </CardContent>
      </Card>

      <Button
        type="button"
        className="mt-auto h-14 rounded-2xl text-lg font-bold"
        onClick={onAgain}
      >
        Practice again
      </Button>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-blue-100">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-black text-slate-900">{value}</p>
    </div>
  )
}
