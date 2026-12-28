import { useState, type FormEvent } from 'react'
import { Card, Page, Row } from './components'
import { DEFAULT_FORM } from './form'
import { carProblem, newId } from './garage'
import type { Car } from './storage'

interface ListProps {
  cars: Car[]
  onEdit: (id: string | null) => void
}

export function CarList({ cars, onEdit }: ListProps) {
  return (
    <Page title="Cars">
      {cars.length === 0 ? (
        <p>Save a car and its tank size, usual target and usual fuel are filled in for you.</p>
      ) : (
        <ul className="card list">
          {cars.map((car) => (
            <li key={car.id}>
              <div className="list-main">
                <strong>{car.name}</strong>
                <span>
                  {car.tankSize} gal tank, E{car.target} target, {car.gasOctane} octane
                </span>
              </div>
              <button type="button" className="small-button" aria-label={`Edit ${car.name}`} onClick={() => onEdit(car.id)}>
                Edit
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="primary" onClick={() => onEdit(null)}>
        Add a car
      </button>
    </Page>
  )
}

interface FormProps {
  /** Missing when adding a new car. */
  car?: Car
  /** Tank size already typed in the calculator, to save retyping it. */
  suggestedTankSize: string
  onSave: (car: Car) => void
  onDelete: (id: string) => void
  onBack: () => void
}

export function CarForm({ car, suggestedTankSize, onSave, onDelete, onBack }: FormProps) {
  const [draft, setDraft] = useState<Car>(
    () =>
      car ?? {
        id: newId(),
        name: '',
        tankSize: suggestedTankSize,
        target: DEFAULT_FORM.target,
        gasOctane: DEFAULT_FORM.gasOctane,
        gasEthanol: DEFAULT_FORM.gasEthanol,
        e85Ethanol: DEFAULT_FORM.e85Ethanol,
      },
  )
  const [problem, setProblem] = useState<string>()
  const set = (key: keyof Car) => (value: string) => {
    setProblem(undefined)
    setDraft({ ...draft, [key]: value })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = carProblem(draft)
    if (found) setProblem(found)
    else onSave({ ...draft, name: draft.name.trim() })
  }

  return (
    <Page title={car ? 'Edit car' : 'Add a car'} onBack={onBack}>
      <form className="car-form" onSubmit={submit} noValidate>
        <Card>
          <div className="row row-line">
            <label htmlFor="car-name">Name</label>
            <span className="entry wide">
              <input
                id="car-name"
                type="text"
                autoComplete="off"
                maxLength={40}
                value={draft.name}
                onChange={(e) => set('name')(e.target.value)}
              />
            </span>
          </div>
          <Row label="Tank size" value={draft.tankSize} onChange={set('tankSize')} suffix="gal" />
          <Row label="Usual target ethanol" value={draft.target} onChange={set('target')} suffix="%" />
          <Row label="Pump gas octane" value={draft.gasOctane} onChange={set('gasOctane')} />
          <Row label="Ethanol in pump gas" value={draft.gasEthanol} onChange={set('gasEthanol')} suffix="%" />
          <Row label="Ethanol in the E85" value={draft.e85Ethanol} onChange={set('e85Ethanol')} suffix="%" />
        </Card>
        {problem && (
          <p className="message warning" role="alert">
            {problem}
          </p>
        )}
        <button type="submit" className="primary">
          Save car
        </button>
        {car && (
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (window.confirm(`Delete ${car.name}? Its fill-ups stay in your history.`)) onDelete(car.id)
            }}
          >
            Delete car
          </button>
        )}
      </form>
    </Page>
  )
}
