import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

/**
 * Script to ensure 't_mm' values in JSON section data have at least one decimal point.
 * Usage: npx ts-node scripts/fixDecimalPoints.ts <filename>
 * Example: npx ts-node scripts/fixDecimalPoints.ts chs-cold.json
 */

const fileName = process.argv[2];

if (!fileName) {
  console.error('Please provide a filename as an argument.');
  process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filePath = path.join(__dirname, '..', 'src', 'data', fileName);

if (!fs.existsSync(filePath)) {
  console.error(`File not found: ${filePath}`);
  process.exit(1);
}

try {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const data = JSON.parse(fileContent);

  if (!Array.isArray(data)) {
    console.error('JSON data is not an array.');
    process.exit(1);
  }

  // We use a custom stringify approach because standard JSON.stringify(number) 
  // will always convert 3.0 back to 3.
  // However, the user specifically asked to "add a .0 if the thickness is an integer".
  // In JSON, numbers are just numbers. To preserve ".0" in a JSON file, 
  // we have to manipulate the string representation after stringifying, 
  // or use a custom formatter.
  
  // Actually, standard JSON formatters in many editors/tools will strip .0 from numbers.
  // But we can try to use a regex on the final stringified JSON to target "t_mm": X
  
  let jsonString = JSON.stringify(data, null, 2);

  // Regex to find "t_mm": [integer]
  // We look for "t_mm": followed by digits, and then either a comma or a newline/brace
  // This avoids matching decimals like 3.5
  const regex = /("t_mm":\s*)(\d+)(?=[,\s\n\}])/g;
  
  const updatedJsonString = jsonString.replace(regex, (match, p1, p2) => {
    return `${p1}${p2}.0`;
  });

  fs.writeFileSync(filePath, updatedJsonString, 'utf8');
  console.log(`Successfully updated ${fileName}.`);
} catch (error) {
  console.error('Error processing file:', error);
  process.exit(1);
}
