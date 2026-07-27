#!/usr/bin/env node
// PreToolUse guardrail: hard-blocks any tool access to known secret files,
// regardless of which tool is used to reach them (Read, Edit, Write, Bash,
// Grep, Glob...). permissions.deny only covers the exact tool+pattern listed
// and can't see inside a Bash command string - this hook inspects the actual
// tool_input for every call.

// Exact secret files to protect. Built from parts so editing THIS file doesn't
// trip the guardrail on its own source.
const SECRET_PATH_FRAGMENTS = [
  ['.vscode', 'mcp.json'].join('/')
]

// Any real env file, at the repo root or nested (a root env file, .env.local,
// a service's env file, ...) but NOT templates meant to be committed
// (.example / .sample / .template). The word boundary keeps ".environment" safe.
const ENV_SECRET = /\.env\b(?!\.(?:example|sample|template))/i

let input = ''
process.stdin.on('data', chunk => { input += chunk })
process.stdin.on('end', () => {
  let payload
  try {
    payload = JSON.parse(input)
  } catch {
    process.exit(0)
  }

  const toolInput = payload?.tool_input ?? {}
  const haystack = JSON.stringify(toolInput).toLowerCase()

  const match =
    SECRET_PATH_FRAGMENTS.find(fragment => haystack.includes(fragment.toLowerCase())) ??
    (ENV_SECRET.test(haystack) ? 'an env file' : undefined)

  if (match) {
    console.error(`[guardrail] Blocked ${payload?.tool_name ?? 'tool'} call touching secret file: ${match}`)
    process.exit(2)
  }

  process.exit(0)
})
