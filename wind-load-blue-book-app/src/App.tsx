import './App.css'
import { useEffect, useMemo, useState } from 'react'
import {
  SECTION_CATEGORIES,
  STEEL_SECTIONS,
  type SectionCategoryId,
  type SteelSection,
} from './data/sections'
import { computeWindResults, type WindSettings } from './utils/wind'
import { SectionSelector } from './components/SectionSelector'
import { WindInputs } from './components/WindInputs'
import { ResultsPanel } from './components/ResultsPanel'

function App() {
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<SectionCategoryId | 'CUSTOM'>('UB')
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)

  const [windSettings, setWindSettings] = useState<WindSettings>({
    V: 33.5,
    rho: 1.25,
    Cq: 1,
    projectedWidth: 0.3,
    useLoadFactor: true,
    gammaF: 1.5,
    orientation: 'MAJOR',
    customProjectedWidth: 0.3,
  })

  const selectedSection: SteelSection | null = useMemo(() => {
    if (!selectedSectionId) return null
    return STEEL_SECTIONS.find((section) => section.id === selectedSectionId) ?? null
  }, [selectedSectionId])

  const categorySections = useMemo(() => {
    if (selectedCategoryId === 'CUSTOM') {
      return []
    }
    return STEEL_SECTIONS.filter((section) => section.category === selectedCategoryId)
  }, [selectedCategoryId])

  useEffect(() => {
    if (selectedCategoryId === 'CUSTOM') {
      return
    }

    const selectionStillValid = categorySections.some(
      (section) => section.id === selectedSectionId,
    )
    if (selectionStillValid) {
      return
    }

    setSelectedSectionId(categorySections[0]?.id ?? null)
  }, [selectedCategoryId, selectedSectionId, categorySections])

  const projectedWidths = useMemo(() => {
    if (!selectedSection) {
      return { major: null as number | null, minor: null as number | null }
    }
    return {
      major: selectedSection.projectedWidths.major,
      minor: selectedSection.projectedWidths.minor,
    }
  }, [selectedSection])

  const effectiveWindSettings: WindSettings = {
    ...windSettings,
    projectedWidth:
      windSettings.orientation === 'CUSTOM' || !selectedSection
        ? windSettings.customProjectedWidth
        : windSettings.orientation === 'MAJOR'
          ? projectedWidths.major ?? 0
          : projectedWidths.minor ?? 0,
  }

  const results = computeWindResults(effectiveWindSettings)

  return (
    <div className="app-root">
      <header className="app-header">
        <div>
          <h1>Wind load on steel member</h1>
          <p className="app-tagline">
            Simplified wind line load from basic wind speed and projected width,
            aligned with Steel for Life Blue Book sections.
          </p>
        </div>
      </header>

      <main className="app-main">
        <div className="app-grid">
          <div className="app-grid-left">
            <SectionSelector
              categories={SECTION_CATEGORIES}
              sections={STEEL_SECTIONS}
              selectedCategoryId={selectedCategoryId}
              selectedSectionId={selectedSectionId}
              onCategoryChange={(categoryId) => {
                setSelectedCategoryId(categoryId)
                if (categoryId === 'CUSTOM') {
                  setSelectedSectionId(null)
                }
              }}
              onSectionChange={(sectionId) => {
                setSelectedSectionId(sectionId)
              }}
            />

            <WindInputs
              settings={windSettings}
              projectedWidths={projectedWidths}
              hasSection={selectedSection != null}
              onChange={setWindSettings}
            />
          </div>

          <div className="app-grid-right">
            <ResultsPanel
              results={results}
              windSpeed={windSettings.V}
              section={selectedSection}
              projectedWidth={effectiveWindSettings.projectedWidth}
              orientationLabel={
                !selectedSection || windSettings.orientation === 'CUSTOM'
                  ? 'Custom / user-defined'
                  : windSettings.orientation === 'MAJOR'
                    ? 'Major face (web / larger side)'
                    : 'Minor face (flange / smaller side)'
              }
            />
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <p>
          Section types follow the structure of the{' '}
          <a
            href="https://www.steelforlifebluebook.co.uk/"
            target="_blank"
            rel="noreferrer"
          >
            Steel for Life Blue Book
          </a>
          . Calculations are simplified and for quick checks only.
        </p>
      </footer>
    </div>
  )
}

export default App
