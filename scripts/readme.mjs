// Writes the product table in README.md from the catalog: `npm run readme`. export.test.js fails when the table is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { readmeTable } from '../src/data/export.js';
const text = readFileSync('README.md', 'utf8');
writeFileSync('README.md', text.replace(/(<!-- gpus -->\n)[^]*?(<!-- \/gpus -->)/, (_, a, b) => `${a}${readmeTable()}\n${b}`));
