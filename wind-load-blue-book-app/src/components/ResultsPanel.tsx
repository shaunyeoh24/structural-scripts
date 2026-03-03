import type { WindResults } from '../utils/wind'
import type { SteelSection } from '../data/sections'

interface ResultsPanelProps {
  results: WindResults
  windSpeed: number
  section: SteelSection | null
  projectedWidth: number
  orientationLabel: string
}

export function ResultsPanel({
  results,
  windSpeed,
  section,
  projectedWidth,
  orientationLabel,
}: ResultsPanelProps) {
  const hasInput = windSpeed > 0 && projectedWidth > 0

  return (
    <section className="panel panel-results">
      <h2>Wind load results</h2>
      <p className="panel-description">
        Simplified dynamic pressure based on V in m/s, multiplied by projected
        width to give line load w in kN/m.
      </p>

      {!hasInput && (
        <p className="hint">
          Enter a wind speed and projected width to see results.
        </p>
      )}

      <div className="results-grid">
        <div className="results-card">
          <div className="results-label">Wind speed V</div>
          <div className="results-value">
            {windSpeed.toFixed(1)} <span className="results-unit">m/s</span>
          </div>
        </div>

        <div className="results-card">
          <div className="results-label">Dynamic pressure q</div>
          <div className="results-value">
            {results.dynamicPressureKPa.toFixed(3)}{' '}
            <span className="results-unit">kPa</span>
          </div>
        </div>

        <div className="results-card">
          <div className="results-label">Projected width b</div>
          <div className="results-value">
            {projectedWidth.toFixed(3)}{' '}
            <span className="results-unit">m</span>
          </div>
        </div>

        <div className="results-card results-card-emphasis">
          <div className="results-label">Line load w</div>
          <div className="results-value">
            {results.lineLoadKNPerM.toFixed(3)}{' '}
            <span className="results-unit">kN/m</span>
          </div>
        </div>

        {results.factoredLineLoadKNPerM != null && (
          <div className="results-card">
            <div className="results-label">Factored line load wₑd</div>
            <div className="results-value">
              {results.factoredLineLoadKNPerM.toFixed(3)}{' '}
              <span className="results-unit">kN/m</span>
            </div>
          </div>
        )}
      </div>

      <div className="results-notes">
        {section ? (
          <p>
            Section:{' '}
            <strong>
              {section.designation} ({section.category})
            </strong>
            .
          </p>
        ) : (
          <p>
            Section: <strong>Custom / not selected</strong>.
          </p>
        )}
        <p>
          Orientation: <strong>{orientationLabel}</strong>.
        </p>
        <p>
          Assumes steady wind, uniform pressure, and a single projected width.
          For detailed design, refer to the relevant wind standard and the{' '}
          <a
            href="https://www.steelforlifebluebook.co.uk/"
            target="_blank"
            rel="noreferrer"
          >
            Steel for Life Blue Book
          </a>
          .
        </p>
      </div>
    </section>
  )
}

