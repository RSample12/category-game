// PreToolUse hook for advisory subagents: they may only write inside docs/.
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8'));
const root = realpathSync(process.env.CLAUDE_PROJECT_DIR ?? input.cwd);
const docs = resolve(root, 'docs') + sep;
const wanted = resolve(root, input.tool_input?.file_path ?? '');
let target = wanted;
try {
  target = resolve(realpathSync(dirname(wanted)), wanted.split(sep).pop()); // follow linked folders
} catch {
  /* the folder does not exist yet */
}
if (!target.startsWith(docs)) {
  console.error('This agent may only write in docs/. Describe the change and let the main session make it.');
  process.exit(2);
}
