import type { SectionCategory, SteelSection, SectionCategoryId } from '../data/sections'

interface SectionSelectorProps {
  categories: SectionCategory[]
  sections: SteelSection[]
  selectedCategoryId: SectionCategoryId | 'CUSTOM'
  selectedSectionId: string | null
  onCategoryChange: (categoryId: SectionCategoryId | 'CUSTOM') => void
  onSectionChange: (sectionId: string | null) => void
}

export function SectionSelector({
  categories,
  sections,
  selectedCategoryId,
  selectedSectionId,
  onCategoryChange,
  onSectionChange,
}: SectionSelectorProps) {
  const handleCategoryChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value as SectionCategoryId | 'CUSTOM'
    onCategoryChange(value)
    onSectionChange(null)
  }

  const handleSectionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value || null
    onSectionChange(value)
  }

  const filteredSections =
    selectedCategoryId === 'CUSTOM'
      ? []
      : sections.filter((section) => section.category === selectedCategoryId)

  return (
    <section className="panel">
      <h2>Steel section</h2>
      <p className="panel-description">
        Select a Blue Book-style section, or use a custom member.
      </p>

      <label className="field">
        <span className="field-label">Category</span>
        <select
          value={selectedCategoryId}
          onChange={handleCategoryChange}
        >
          <option value="CUSTOM">Custom member</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </select>
      </label>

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

      {selectedCategoryId !== 'CUSTOM' && filteredSections.length === 0 && (
        <p className="hint">
          No sample sections available for this category yet.
        </p>
      )}
    </section>
  )
}

