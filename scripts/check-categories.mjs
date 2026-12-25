// npm run check:categories
import { checkAll } from './category-rules.mjs';

const { report } = checkAll();
const bad = report.filter((r) => r.problems.length);
for (const r of bad) console.log(`${r.name} (${r.id})\n${r.problems.map((p) => `  - ${p}`).join('\n')}`);
console.log(bad.length ? `${bad.length} of ${report.length} categories need fixing` : `All ${report.length} categories are valid`);
process.exitCode = bad.length ? 1 : 0;
