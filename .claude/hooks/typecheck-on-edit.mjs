// PostToolUse hook: Type Check เฉพาะ Workspace ที่ไฟล์ถูกแก้ แล้วส่ง Error กลับให้ Agent แก้ต่อทันที
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const input = JSON.parse(readFileSync(0, 'utf8'))
const filePath = (input.tool_input?.file_path ?? '').replaceAll('\\', '/')
if (!/\.(ts|tsx)$/.test(filePath)) process.exit(0)

const workspace = filePath.includes('/apps/api/') ? 'apps/api' : filePath.includes('/apps/web/') ? 'apps/web' : null
if (!workspace) process.exit(0)

const result = spawnSync('npm', ['run', 'typecheck', '-w', workspace, '--silent'], {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  encoding: 'utf8',
  shell: process.platform === 'win32',
})

if (result.status !== 0) {
  console.error(`Type check failed in ${workspace}:\n${(result.stdout + result.stderr).slice(-3000)}`)
  process.exit(2)
}
process.exit(0)
