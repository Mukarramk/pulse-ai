const { execFileSync } = require('node:child_process')
const fs = require('node:fs')

function parseEditorialStatus(markdown) {
  if (typeof markdown !== 'string') return null
  const match = markdown.match(/^status:\s*["']?([a-z_-]+)["']?\s*$/im)
  return match ? match[1].toLowerCase() : null
}

function shouldSendNewlyPublishedEditorial(previousMarkdown, currentMarkdown) {
  const currentStatus = parseEditorialStatus(currentMarkdown)
  if (currentStatus !== 'published') return false
  // A missing prior file means this is a newly added editorial.
  if (previousMarkdown === null) return true
  const previousStatus = parseEditorialStatus(previousMarkdown)
  // Existing files must have a parseable prior status; unknown history fails closed.
  if (!previousStatus) throw new Error('Previous editorial publication status is missing or invalid')
  return previousStatus !== 'published'
}

function main() {
  const before = process.argv[2]
  const head = process.argv[3]
  if (!before || !head || !/^[a-f0-9]{40}$/i.test(before) || !/^[a-f0-9]{40}$/i.test(head) || /^0{40}$/.test(before)) {
    throw new Error('A valid non-zero before SHA and head SHA are required; refusing distribution')
  }

  const files = execFileSync('git', ['diff', '--name-only', before, head, '--', 'posts/editorials/*.md'], { encoding: 'utf8' })
    .split('\n').filter(Boolean)
  if (files.length !== 1) {
    throw new Error(`Expected exactly one changed editorial markdown file; found ${files.length}. No email will be sent.`)
  }

  const file = files[0]
  if (!/^posts\/editorials\/[a-z0-9][a-z0-9-_]*\.md$/i.test(file)) {
    throw new Error('Changed editorial path is invalid; refusing distribution')
  }

  const currentMarkdown = fs.readFileSync(file, 'utf8')
  let previousMarkdown = null
  try {
    previousMarkdown = execFileSync('git', ['show', `${before}:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    // New file: no previous version exists, so a published current version is eligible.
  }

  if (!shouldSendNewlyPublishedEditorial(previousMarkdown, currentMarkdown)) {
    process.stdout.write('Editorial was not newly published; no email will be sent.\n')
    return
  }

  const slug = file.split('/').pop().replace(/\.md$/i, '')
  process.stdout.write(`slug=${slug}\n`)
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    process.stderr.write((error.message || String(error)) + '\n')
    process.exitCode = 1
  }
}

module.exports = { parseEditorialStatus, shouldSendNewlyPublishedEditorial }
