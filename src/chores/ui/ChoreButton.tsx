import type { Ref } from 'react'
import { DescriptionIcon } from '../../shared/ui/DescriptionIcon'
import { WITH_DESCRIPTION_LABEL } from '../domain/announcements'
import { hasDescription, type Chore } from '../domain/chore'

type ChoreButtonProps = {
  chore: Chore
  onOpen: (chore: Chore) => void
  ref?: Ref<HTMLButtonElement>
}

export function ChoreButton({ chore, onOpen, ref }: ChoreButtonProps) {
  return (
    <button
      type="button"
      className="listButton"
      ref={ref}
      onClick={() => onOpen(chore)}
    >
      <span className="listButtonFrame">
        <span className="listButtonFace">
          <span className="listButtonTitle">
            {chore.name}
            {hasDescription(chore) && (
              <>
                <DescriptionIcon />
                <span className="visuallyHidden">
                  , {WITH_DESCRIPTION_LABEL}
                </span>
              </>
            )}
          </span>
        </span>
      </span>
    </button>
  )
}
