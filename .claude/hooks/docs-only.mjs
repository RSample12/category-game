// PreToolUse hook, set in .claude/settings.json. The advisory subagents may only write inside docs/,
// and qa may not write at all. The main session and other agents are not affected.
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8'));
const agent = input.agent_type;
if (agent === 'qa') {
  console.error('qa reports bugs and never edits files.');
  process.exit(2);
}
if (!['game-designer', 'ux-ui', 'art-director'].includes(agent)) process.exit(0);

const root = realpathSync(process.env.CLAUDE_PROJECT_DIR ?? input.cwd);
const docs = resolve(root, 'docs') + sep;
const wanted = resolve(root, input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? '');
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
