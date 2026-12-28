import { useLayoutEffect, useState } from 'react'
import { Calculator } from './Calculator'
import { CarForm, CarList } from './Cars'
import { Options } from './components'
import { compute, fmtBlend, type FormState, type Mode } from './form'
import { addFillUp, formAfterFillUp, formForCar, NO_CAR, removeCar, removeFillUp, saveCar } from './garage'
import { History } from './History'
import { Info, SafetyText } from './Info'
import { Result } from './Result'
import { load, save, type Car, type SavedData } from './storage'
import { Tabs } from './Tabs'
import { applyTheme } from './theme'
import { UpdatePrompt, useAppUpdate } from './UpdatePrompt'
import { useScreen } from './useScreen'

interface Notice {
  text: string
  /** State to restore if the user taps Undo. */
  undo?: { data: SavedData; form: FormState }
}

export function App() {
  const [data, setData] = useState(load)
  const [form, setForm] = useState(() => formForCar(data, data.lastCarId))
  const [mode, setMode] = useState<Mode>('target')
  const [notice, setNotice] = useState<Notice>()
  const { screen, open, openTab, back } = useScreen()
  const update = useAppUpdate()
  useLayoutEffect(() => applyTheme(data.theme), [data.theme])

  /** Updates and stores data. Tells the user if the phone refused to save. */
  const commit = (next: SavedData, success?: Notice) => {
    setData(next)
    setNotice(save(next) ? success : { text: 'Your browser blocked saving, so this will be lost when you close the app.' })
  }

  const editForm = (next: FormState) => {
    setForm(next)
    setNotice(undefined)
  }

  const selectCar = (id: string | null) => {
    const next = { ...data, lastCarId: id }
    commit(next)
    setForm(formForCar(next, id))
  }

  const storeCar = (car: Car) => {
    const next = saveCar(data, car)
    commit(next)
    // Refill the calculator, but keep a fuel level that was already typed.
    if (next.lastCarId === car.id) {
      setForm({ ...formForCar(next, car.id), unit: form.unit, level: form.level })
    }
    back()
  }

  const deleteCar = (id: string) => {
    const next = removeCar(data, id)
    commit(next)
    if (data.lastCarId === id) setForm(formForCar(next, null))
    back()
  }

  const deleteFillUp = (id: string) => {
    const next = removeFillUp(data, form, id)
    commit(next.data)
    setForm(next.form)
  }

  if (screen.name === 'edit-car') {
    return (
      <main className="shell">
        <CarForm
          car={data.cars.find((c) => c.id === screen.carId)}
          suggestedTankSize={data.lastCarId ? '' : form.tankSize}
          onSave={storeCar}
          onDelete={deleteCar}
          onBack={back}
        />
      </main>
    )
  }

  const outcome = compute(mode, form)
  const blend = outcome.kind === 'result' ? outcome.blend : undefined
  const canSave = blend !== undefined && blend.e85Gallons + blend.gasGallons > 0

  const saveFillUp = () => {
    if (!blend || !canSave) return
    const next = addFillUp(data, blend, new Date())
    commit(next, { text: `Saved ${fmtBlend(blend.ethanol)}.`, undo: { data, form } })
    setForm(formAfterFillUp(next, form))
  }

  const undo = (to: { data: SavedData; form: FormState }) => {
    commit(to.data)
    setForm(to.form)
  }

  return (
    <main className={screen.name === 'main' ? 'shell calculator' : 'shell'}>
      {screen.name === 'info' && <Info theme={data.theme} onTheme={(theme) => commit({ ...data, theme })} />}
      {screen.name === 'cars' && <CarList cars={data.cars} onEdit={(carId) => open({ name: 'edit-car', carId })} />}
      {screen.name === 'history' && <History fillUps={data.fillUps} onDelete={deleteFillUp} />}
      {screen.name === 'main' && (
        <>
          <div className="top">
            <header className="bar">
              <h1 className="hidden">Blend Calc</h1>
              {data.cars.length > 0 ? (
                <select
                  className="pill"
                  aria-label="Car"
                  value={data.lastCarId ?? ''}
                  onChange={(e) => selectCar(e.target.value || null)}
                >
                  {data.cars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="">{NO_CAR}</option>
                </select>
              ) : (
                <button type="button" className="pill" onClick={() => open({ name: 'edit-car', carId: null })}>
                  Add a car
                </button>
              )}
              <button type="button" className="pill save" disabled={!canSave} onClick={saveFillUp}>
                Save fill-up
              </button>
            </header>
            <Options
              label="Calculator mode"
              options={[
                { value: 'target', label: 'What do I add?' },
                { value: 'mix', label: 'What will I get?' },
              ]}
              value={mode}
              onChange={setMode}
            />
            <Result mode={mode} outcome={outcome} tankSize={form.tankSize} />
          </div>
          <div className="scroll">
            {!data.safetyNoteSeen && (
              <aside className="card first-run" aria-label="Safety note">
                <SafetyText />
                <button type="button" className="primary" onClick={() => commit({ ...data, safetyNoteSeen: true })}>
                  Got it
                </button>
              </aside>
            )}
            <Calculator mode={mode} form={form} onChange={editForm} />
          </div>
        </>
      )}
      <footer>
        <div role="status">
          {update.available && <UpdatePrompt onInstall={update.install} onDismiss={update.dismiss} />}
          {notice && (
            <p className="notice">
              {notice.text}
              {notice.undo && (
                <button type="button" className="plain" onClick={() => undo(notice.undo!)}>
                  Undo
                </button>
              )}
            </p>
          )}
        </div>
        <Tabs
          current={screen.name}
          onOpen={(name) => {
            setNotice(undefined)
            openTab(name)
          }}
        />
      </footer>
    </main>
  )
}
