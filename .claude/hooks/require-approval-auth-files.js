#!/usr/bin/env node
// PreToolUse guardrail: any Edit/Write touching auth-related files must be
// called out explicitly so a human approves before it lands, even though
// the file itself isn't in the deny list.

const PROTECTED_PATH_FRAGMENTS = ['auth', 'middleware/rate-limit', '.env']

let input = ''
process.stdin.on('data', chunk => { input += chunk })
process.stdin.on('end', () => {
  let payload
  try {
    payload = JSON.parse(input)
  } catch {
    process.exit(0)
  }

  const filePath = payload?.tool_input?.file_path ?? ''
  const isProtected = PROTECTED_PATH_FRAGMENTS.some(fragment => filePath.includes(fragment))

  if (isProtected) {
    console.error(
      `[guardrail] "${filePath}" is a protected path (auth/security boundary). ` +
      'Requires explicit human approval before this edit proceeds.'
    )
    process.exit(2)
  }

  process.exit(0)
})
