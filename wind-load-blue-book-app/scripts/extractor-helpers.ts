function normalizeSpace(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function normalizeMultiplySymbol(value: string): string {
  return value.replace(/×/g, 'x')
}

export function normalizeSizeText(value: string): string {
  return normalizeMultiplySymbol(normalizeSpace(value)).replace(/\s*x\s*/gi, ' x ')
}

export function normalizeThicknessText(value: string): string {
  return normalizeMultiplySymbol(normalizeSpace(value))
}

export function normalizeIdPart(value: string): string {
  return normalizeSizeText(value).replace(/\s+/g, '')
}

export function parseNumber(value: string): number | null {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

export function parseHxB(sizeText: string): { h_mm: number; b_mm: number } | null {
  const normalized = normalizeSizeText(sizeText)
  const match = normalized.match(/^([0-9]+(?:\.[0-9]+)?)\s*x\s*([0-9]+(?:\.[0-9]+)?)$/i)
  if (!match) return null
  const h = Number(match[1])
  const b = Number(match[2])
  if (!Number.isFinite(h) || !Number.isFinite(b)) return null
  return { h_mm: h, b_mm: b }
}

export function parseDiameter(sizeText: string): number | null {
  const normalized = normalizeSpace(sizeText)
  const numeric = Number(normalized)
  return Number.isFinite(numeric) ? numeric : null
}

export function toMetres(mm: number | null, decimals = 6): number | null {
  if (mm == null) return null
  // Use rounding to given decimals, but strip unnecessary trailing zeros
  const scaled = mm / 1000
  const rounded = Number(Math.round((scaled + Number.EPSILON) * Math.pow(10, decimals)) / Math.pow(10, decimals))
  return rounded
}
