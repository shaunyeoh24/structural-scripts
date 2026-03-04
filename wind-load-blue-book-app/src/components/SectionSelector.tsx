import type { SectionCategory, SteelSection, SectionCategoryId } from '../data/sections'

// Properties for the SectionSelector component
interface SectionSelectorProps {
  categories: SectionCategory[]
  sections: SteelSection[]
  selectedCategoryId: SectionCategoryId | 'CUSTOM'
  selectedSectionId: string | null
  onCategoryChange: (categoryId: SectionCategoryId | 'CUSTOM') => void
  onSectionChange: (sectionId: string | null) => void
}

// Component for choosing a steel section and category
export function SectionSelector({
  categories,
  sections,
  selectedCategoryId,
  selectedSectionId,
  onCategoryChange,
  onSectionChange,
}: SectionSelectorProps) {
  // Handle category changes, reset section selection
  const handleCategoryChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value as SectionCategoryId | 'CUSTOM'
    onCategoryChange(value)
    onSectionChange(null)
  }

  // Handle section changes
  const handleSectionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value || null
    onSectionChange(value)
  }

  // Filter sections for selected category
  const filteredSections =
    selectedCategoryId === 'CUSTOM'
      ? []
      : sections.filter((section) => section.category === selectedCategoryId)

  return (
    <section className="panel">
      <h2>Steel section</h2>
      {/* Intro text */}
      <p className="panel-description">
        Select a Blue Book-style section, or use a custom member.
      </p>

      {/* Category selector */}
      <label className="field">
        <span className="field-label">Category</span>
        <select
          value={selectedCategoryId}
          onChange={handleCategoryChange}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
          <option value="CUSTOM">Custom member</option>
        </select>
      </label>

      {/* Section selector, only shown if not custom */}
      {selectedCategoryId !== 'CUSTOM' && (
        <label className="field">
          <span className="field-label">Section</span>
          <select
            value={selectedSectionId ?? ''}
            onChange={handleSectionChange}
          >
            <option value="">Select a section…</option>
            {filteredSections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.designationDisplay || section.designation}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Message if no sections for category */}
      {selectedCategoryId !== 'CUSTOM' && filteredSections.length === 0 && (
        <p className="hint">
          No sample sections available for this category yet.
        </p>
      )}
    </section>
  )
}
