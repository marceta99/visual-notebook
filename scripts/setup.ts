// First run on a new machine: creates src/boards (gitignored, its own git repo) and copies the
// committed example boards into it. Safe to run again: it never overwrites existing boards.
import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync } from 'node:fs'

const boards = 'src/boards'
mkdirSync(boards, { recursive: true })

if (!existsSync(`${boards}/examples`)) {
  cpSync('examples', `${boards}/examples`, { recursive: true })
  console.log('Copied example boards to src/boards/examples')
}
if (!existsSync(`${boards}/.git`)) {
  execSync('git init -q', { cwd: boards })
  console.log('Initialised src/boards as its own git repo (your notes and plans)')
}
console.log('Done. Run `npm run dev` and open http://localhost:5000')
