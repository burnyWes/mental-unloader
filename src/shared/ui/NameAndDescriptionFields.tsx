import { useEffect, useRef, useState, type RefObject } from 'react'
import { InvalidDescription } from '../domain/description'
import {
  descriptionFailureMessage,
  nameFailureMessage,
} from '../domain/fieldFailures'
import { InvalidName } from '../domain/name'
import { DescriptionIcon } from './DescriptionIcon'
import { usePageSlide } from './PageSlideProvider'

export type NameAndDescriptionForm = {
  nameField: RefObject<HTMLInputElement | null>
  descriptionField: RefObject<HTMLTextAreaElement | null>
  nameFailure: string
  descriptionFailure: string
  save: () => void
}

export function useNameAndDescriptionSave(
  onSave: () => void,
  announce: (text: string) => void,
): NameAndDescriptionForm {
  const { playSound } = usePageSlide()
  const [nameFailure, setNameFailure] = useState('')
  const [descriptionFailure, setDescriptionFailure] = useState('')
  const nameField = useRef<HTMLInputElement>(null)
  const descriptionField = useRef<HTMLTextAreaElement>(null)

  function reportFailure(
    message: string,
    showFailure: (message: string) => void,
    field: HTMLElement | null,
  ) {
    showFailure(message)
    announce(message)
    playSound('refuse')
    field?.focus()
  }

  function save() {
    setNameFailure('')
    setDescriptionFailure('')
    try {
      onSave()
    } catch (error) {
      if (error instanceof InvalidName)
        reportFailure(
          nameFailureMessage(error.reason),
          setNameFailure,
          nameField.current,
        )
      else if (error instanceof InvalidDescription)
        reportFailure(
          descriptionFailureMessage(),
          setDescriptionFailure,
          descriptionField.current,
        )
      else throw error
    }
  }

  return { nameField, descriptionField, nameFailure, descriptionFailure, save }
}

type NameAndDescriptionFieldsProps = {
  form: NameAndDescriptionForm
  name: string
  description: string
  onNameChange: (name: string) => void
  onDescriptionChange: (description: string) => void
}

export function NameAndDescriptionFields({
  form,
  name,
  description,
  onNameChange,
  onDescriptionChange,
}: NameAndDescriptionFieldsProps) {
  const { nameField, descriptionField, nameFailure, descriptionFailure } = form

  useEffect(() => {
    nameField.current?.focus()
  }, [nameField])

  return (
    <>
      <p className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          type="text"
          ref={nameField}
          value={name}
          aria-describedby="nameFailure"
          onChange={(event) => onNameChange(event.target.value)}
        />
      </p>
      <p id="nameFailure" className="failure">
        {nameFailure}
      </p>
      <p className="field">
        <label htmlFor="description" className="labelWithIcon">
          <DescriptionIcon /> Beschreibung
        </label>
        <textarea
          id="description"
          rows={4}
          ref={descriptionField}
          value={description}
          aria-describedby="descriptionFailure"
          onChange={(event) => onDescriptionChange(event.target.value)}
        />
      </p>
      <p id="descriptionFailure" className="failure">
        {descriptionFailure}
      </p>
    </>
  )
}
