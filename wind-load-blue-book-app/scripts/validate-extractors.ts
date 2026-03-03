import { readFileSync } from 'node:fs'
import path from 'node:path'
import * as cheerio from 'cheerio'

type FamilyValidation = {
  name: string
  htmlFile: string
  jsonFile: string
  expectedHeaderCount: number
  expectedTdCount: number
}

const families: FamilyValidation[] = [
  { name: 'UB', htmlFile: 'UB Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'ub.json', expectedHeaderCount: 27, expectedTdCount: 27 },
  { name: 'UC', htmlFile: 'UC Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'uc.json', expectedHeaderCount: 27, expectedTdCount: 27 },
  { name: 'UBP', htmlFile: 'UBP Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'ubp.json', expectedHeaderCount: 27, expectedTdCount: 27 },
  { name: 'PFC', htmlFile: 'PFC Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'pfc.json', expectedHeaderCount: 28, expectedTdCount: 28 },
  { name: 'T-UB', htmlFile: 'T-UB Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 't-ub.json', expectedHeaderCount: 24, expectedTdCount: 25 },
  { name: 'T-UC', htmlFile: 'T-UC Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 't-uc.json', expectedHeaderCount: 22, expectedTdCount: 23 },
  { name: 'Hot CHS', htmlFile: 'Hot CHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'chs-hot.json', expectedHeaderCount: 11, expectedTdCount: 11 },
  { name: 'Cold CHS', htmlFile: 'Cold CHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'chs-cold.json', expectedHeaderCount: 11, expectedTdCount: 11 },
  { name: 'Hot RHS', htmlFile: 'Hot RHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'rhs-hot.json', expectedHeaderCount: 16, expectedTdCount: 16 },
  { name: 'Cold RHS', htmlFile: 'Cold RHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'rhs-cold.json', expectedHeaderCount: 16, expectedTdCount: 16 },
  { name: 'Cold SHS', htmlFile: 'Cold SHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'shs-cold.json', expectedHeaderCount: 11, expectedTdCount: 11 },
  { name: 'Hot EHS', htmlFile: 'Hot EHS Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'ehs-hot.json', expectedHeaderCount: 14, expectedTdCount: 14 },
  { name: 'Equal L', htmlFile: 'Equal L Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'equal-l.json', expectedHeaderCount: 14, expectedTdCount: 14 },
  { name: 'Unequal L', htmlFile: 'Unequal L Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'unequal-l.json', expectedHeaderCount: 21, expectedTdCount: 21 },
  { name: 'B2B Equal L', htmlFile: 'Back-to-Back Equal L Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'b2b-equal-l.json', expectedHeaderCount: 11, expectedTdCount: 11 },
  { name: 'B2B Unequal L', htmlFile: 'Back-to-Back Unequal L Section properties - Dimensions & properties - Blue Book - Steel for Life.html', jsonFile: 'b2b-unequal-l.json', expectedHeaderCount: 11, expectedTdCount: 11 },
]

let hasFailure = false

for (const family of families) {
  const htmlPath = path.resolve('data-source', family.htmlFile)
  const jsonPath = path.resolve('src', 'data', family.jsonFile)
  const html = readFileSync(htmlPath, 'utf8')
  const data = JSON.parse(readFileSync(jsonPath, 'utf8')) as unknown[]
  const $ = cheerio.load(html)

  const headerCount = $('#secpropsdimsprops .sticky-tbody table thead tr').last().find('th').length
  let firstTdCount = 0
  const rows = $('#secpropsdimsprops .sticky-tbody table tbody tr')
  let sourceRowCount = 0
  rows.each((_, row) => {
    const $row = $(row)
    if (!$row.find('th.sectionDesignation').length) return
    const tdCount = $row.find('td').length
    if (!tdCount) return
    sourceRowCount += 1
    if (!firstTdCount) firstTdCount = tdCount
  })

  const outputRowCount = data.length
  const ok =
    headerCount === family.expectedHeaderCount &&
    firstTdCount === family.expectedTdCount &&
    outputRowCount === sourceRowCount

  if (!ok) hasFailure = true

  console.log(
    `${ok ? 'OK' : 'FAIL'} | ${family.name} | headers ${headerCount}/${family.expectedHeaderCount} | columns ${firstTdCount}/${family.expectedTdCount} | rows ${outputRowCount}/${sourceRowCount}`,
  )
}

if (hasFailure) {
  process.exitCode = 1
}
