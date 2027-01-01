// Runs from the live branch, never from the submitted one. Downloads only files that are allowed,
// checks them, and writes them over a copy of the live site so that it can be test built.
const fs = require('node:fs')
const path = require('node:path')
const rules = require('../lib/publisher-rules')
const { shouldSendNewlyPublishedEditorial } = require('./editorial-publication-transition')

const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_EVENT_PATH, GITHUB_OUTPUT } = process.env

async function api(url, raw = false) {
  const res = await fetch('https://api.github.com/' + url, {
    headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' },
  })
  if (!res.ok) throw new Error(`GitHub request failed (${res.status}): ${url}`)
  return raw ? Buffer.from(await res.arrayBuffer()) : res.json()
}

function liveArticles() {
  return ['posts', 'posts/deep-dives', 'posts/editorials', 'posts/reviews'].flatMap(dir =>
    fs.readdirSync(dir)
      .map(name => `${dir}/${name}`)
      .filter(file => rules.ARTICLE_PATH.test(file))
      .map(file => ({ path: file, text: fs.readFileSync(file, 'utf8') })))
}

async function check(pr) {
  if (pr.changed_files > rules.MAX_FILES) return { problems: [`Too many files (${pr.changed_files}). Submit one article at a time.`] }
  const problems = rules.checkDeclarations(pr.body)
  const files = await api(`repos/${GITHUB_REPOSITORY}/pulls/${pr.number}/files?per_page=100`)

  for (const file of files) {
    const allowed = rules.ARTICLE_PATH.test(file.filename) || rules.IMAGE_PATH.test(file.filename)
    if (!allowed) problems.push(`${file.filename}: only articles and images can be published this way.`)
    if (!['added', 'modified'].includes(file.status)) problems.push(`${file.filename}: deleting or renaming needs the owner.`)
  }
  if (problems.some(p => /only articles|needs the owner/.test(p))) return { problems }

  // Only ordinary files: a link could point the build at something outside the article folders.
  const tree = await api(`repos/${pr.head.repo.full_name}/git/trees/${pr.head.sha}?recursive=1`)
  const modes = new Map(tree.tree.map(entry => [entry.path, entry.mode]))
  const others = liveArticles()
  const pending = []
  let editorial = ''
  let newEditorials = 0

  for (const file of files) {
    if (modes.get(file.filename) !== '100644') {
      problems.push(`${file.filename}: is not an ordinary file.`)
      continue
    }
    const encoded = file.filename.split('/').map(encodeURIComponent).join('/')
    const buffer = await api(`repos/${pr.head.repo.full_name}/contents/${encoded}?ref=${pr.head.sha}`, true)
    if (rules.IMAGE_PATH.test(file.filename)) {
      problems.push(...rules.checkImage(file.filename, file.status, buffer))
    } else {
      const text = buffer.toString('utf8')
      const previous = fs.existsSync(file.filename) ? fs.readFileSync(file.filename, 'utf8') : null
      problems.push(...rules.checkArticle(file.filename, text, { previous, others }))
      if (rules.kindOf(file.filename) === 'editorials' && rules.parseArticle(text) &&
          shouldSendNewlyPublishedEditorial(previous, text)) {
        editorial = path.basename(file.filename, '.md')
        newEditorials += 1
      }
    }
    pending.push({ name: file.filename, buffer })
  }

  if (newEditorials > 1) problems.push('Publish one editorial at a time.')
  if (!problems.length) {
    for (const { name, buffer } of pending) {
      fs.mkdirSync(path.dirname(name), { recursive: true })
      fs.writeFileSync(name, buffer)
    }
  }
  return { problems, editorial }
}

async function main() {
  const pr = JSON.parse(fs.readFileSync(GITHUB_EVENT_PATH, 'utf8')).pull_request
  const { problems, editorial = '' } = await check(pr)
  fs.appendFileSync(GITHUB_OUTPUT, `report<<REPORT_END\n${problems.map(p => '- ' + p.replace(/[\r\n]+/g, ' ')).join('\n')}\nREPORT_END\n`)
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  fs.appendFileSync(GITHUB_OUTPUT, `editorial=${editorial}\n`)
}

main().catch(error => {
  console.error(error.message)
  process.exit(1)
})
