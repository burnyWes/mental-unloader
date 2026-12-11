import type { KeyboardEvent, ReactNode, Ref } from 'react'

export type SpinStep = 1 | -1

const STEP_OF_KEY: Partial<Record<string, SpinStep>> = {
  ArrowUp: 1,
  ArrowDown: -1,
}

type SpinButtonName =
  { labelledBy: string; label?: never } | { label: string; labelledBy?: never }

type SpinButtonProps = SpinButtonName & {
  value: number
  minimum: number
  maximum: number
  valueText?: string
  onStep: (step: SpinStep) => void
  ref?: Ref<HTMLDivElement>
  children: ReactNode
}

export function SpinButton({
  labelledBy,
  label,
  value,
  minimum,
  maximum,
  valueText,
  onStep,
  ref,
  children,
}: SpinButtonProps) {
  function stepOnArrowKey(event: KeyboardEvent<HTMLDivElement>) {
    const step = STEP_OF_KEY[event.key]
    if (step === undefined) return
    event.preventDefault()
    onStep(step)
  }

  return (
    <div
      ref={ref}
      role="spinbutton"
      className="spinButton"
      tabIndex={0}
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={minimum}
      aria-valuemax={maximum}
      aria-valuetext={valueText}
      onKeyDown={stepOnArrowKey}
    >
      {children}
    </div>
  )
}
