import { PERSON_NAMES, PERSONS, type Person } from '../domain/rotation'

type PersonFilterButtonsProps = {
  chosen: Person
  counts: Record<Person, number>
  onChoose: (person: Person) => void
}

export function PersonFilterButtons({
  chosen,
  counts,
  onChoose,
}: PersonFilterButtonsProps) {
  return (
    <div role="group" aria-label="Person" className="taskFilter">
      {PERSONS.map((person) => (
        <button
          key={person}
          type="button"
          aria-pressed={chosen === person}
          onClick={() => onChoose(person)}
        >
          {PERSON_NAMES[person]} ({counts[person]})
        </button>
      ))}
    </div>
  )
}
