import type { WindSettings } from '../utils/wind'

interface WindInputsProps {
  settings: WindSettings
  projectedWidths: {
    major: number | null
    minor: number | null
  }
  hasSection: boolean
  onChange: (settings: WindSettings) => void
}

export function WindInputs({
  settings,
  projectedWidths,
  hasSection,
  onChange,
}: WindInputsProps) {
  const handleNumberChange =
    (key: keyof WindSettings) =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = Number(event.target.value)
      onChange({
        ...settings,
        [key]: Number.isNaN(value) ? 0 : value,
      })
    }

  const handleUseLoadFactorChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange({
      ...settings,
      useLoadFactor: event.target.checked,
    })
  }

  const handleResetProjectedWidth = () => {
    onChange({
      ...settings,
      orientation: 'CUSTOM',
      customProjectedWidth: projectedWidths.major ?? 0,
      projectedWidth: projectedWidths.major ?? 0,
    })
  }

  return (
    <section className="panel">
      <h2>Wind & geometry</h2>
      <p className="panel-description">
        Enter wind speed and basic coefficients. All values are in SI units.
      </p>

      <div className="field-grid">
        <label className="field">
          <span className="field-label">Wind speed V</span>
          <div className="field-input-with-unit">
            <input
              type="number"
              min={0}
              step={1}
              value={settings.V}
              onChange={handleNumberChange('V')}
            />
            <span className="field-unit">m/s</span>
          </div>
        </label>

        <label className="field">
          <span className="field-label">Air density ρ</span>
          <div className="field-input-with-unit">
            <input
              type="number"
              min={0}
              step={0.01}
              value={settings.rho}
              onChange={handleNumberChange('rho')}
            />
            <span className="field-unit">kg/m³</span>
          </div>
        </label>

        <label className="field">
          <span className="field-label">Pressure coefficient Cq</span>
          <div className="field-input-with-unit">
            <input
              type="number"
              min={0}
              step={0.05}
              value={settings.Cq}
              onChange={handleNumberChange('Cq')}
            />
          </div>
        </label>

        <div className="field">
          <span className="field-label">Projected width orientation</span>
          {hasSection ? (
            <>
              <div className="orientation-options">
                <label className="radio-label">
                  <input
                    type="radio"
                    name="orientation"
                    value="MAJOR"
                    checked={settings.orientation === 'MAJOR'}
                    onChange={() =>
                      onChange({
                        ...settings,
                        orientation: 'MAJOR',
                        projectedWidth: projectedWidths.major ?? 0,
                      })
                    }
                  />
                  <span>
                    Major face{' '}
                    {projectedWidths.major != null
                      ? `(${projectedWidths.major.toFixed(3)} m)`
                      : ''}
                  </span>
                </label>

                <label className="radio-label">
                  <input
                    type="radio"
                    name="orientation"
                    value="MINOR"
                    checked={settings.orientation === 'MINOR'}
                    onChange={() =>
                      onChange({
                        ...settings,
                        orientation: 'MINOR',
                        projectedWidth: projectedWidths.minor ?? 0,
                      })
                    }
                  />
                  <span>
                    Minor face{' '}
                    {projectedWidths.minor != null
                      ? `(${projectedWidths.minor.toFixed(3)} m)`
                      : ''}
                  </span>
                </label>

                <label className="radio-label">
                  <input
                    type="radio"
                    name="orientation"
                    value="CUSTOM"
                    checked={settings.orientation === 'CUSTOM'}
                    onChange={() =>
                      onChange({
                        ...settings,
                        orientation: 'CUSTOM',
                        projectedWidth: settings.customProjectedWidth,
                      })
                    }
                  />
                  <span>Custom width</span>
                </label>
              </div>

              {settings.orientation === 'CUSTOM' && (
                <div className="field-input-with-unit">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={settings.customProjectedWidth}
                    onChange={(event) => {
                      const value = Number(event.target.value)
                      const safeValue = Number.isNaN(value) ? 0 : value
                      onChange({
                        ...settings,
                        customProjectedWidth: safeValue,
                        projectedWidth: safeValue,
                      })
                    }}
                  />
                  <span className="field-unit">m</span>
                </div>
              )}
            </>
          ) : (
            <div className="field-input-with-unit">
              <input
                type="number"
                min={0}
                step={0.01}
                value={settings.customProjectedWidth}
                onChange={(event) => {
                  const value = Number(event.target.value)
                  const safeValue = Number.isNaN(value) ? 0 : value
                  onChange({
                    ...settings,
                    orientation: 'CUSTOM',
                    customProjectedWidth: safeValue,
                    projectedWidth: safeValue,
                  })
                }}
              />
              <span className="field-unit">m</span>
            </div>
          )}
          {hasSection && projectedWidths.major != null && (
            <div className="hint">
              Major / minor projected widths come from the section geometry.{' '}
              <button
                type="button"
                className="link-button"
                onClick={handleResetProjectedWidth}
              >
                copy major to custom
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="field field-inline">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={settings.useLoadFactor}
            onChange={handleUseLoadFactorChange}
          />
          <span>Apply load factor γ<sub>f</sub></span>
        </label>

        {settings.useLoadFactor && (
          <div className="field-input-with-unit">
            <input
              type="number"
              min={0}
              step={0.05}
              value={settings.gammaF}
              onChange={handleNumberChange('gammaF')}
            />
            <span className="field-unit">–</span>
          </div>
        )}
      </div>
    </section>
  )
}

