const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const rules = require('../lib/publisher-rules')

const words = n => Array.from({ length: n }, (_, i) => 'word' + i).join(' ')
const article = (extra = '', body = words(700) + '\n\n## Sources\n\n[a](https://example.org)') => `---
title: "A new piece"
seoTitle: "A new piece"
seoDescription: "About it"
date: "2027-01-01"
dateModified: "2027-01-01"
author: "Vanita Ghumnani"
excerpt: "Short."
topic: "policy"
${extra}---

${body}
`
const now = Date.parse('2027-01-01T10:00:00Z')
const check = (text, options = {}) => rules.checkArticle('posts/a-new-piece.md', text, { now, ...options })

test('a complete article passes', () => assert.deepStrictEqual(check(article()), []))

test('only article folders and safe image types are allowed', () => {
  for (const ok of ['posts/x.md', 'posts/deep-dives/x.md', 'posts/editorials/x.md', 'posts/reviews/x.md']) assert.ok(rules.ARTICLE_PATH.test(ok), ok)
  for (const bad of ['posts/interviews/x.md', 'posts/reviews/README.md', 'pages/index.js', 'posts/../pages/x.md', '.github/workflows/publisher.yml']) {
    assert.ok(!rules.ARTICLE_PATH.test(bad), bad)
  }
  assert.ok(rules.IMAGE_PATH.test('public/images/My photo.png'))
  assert.ok(!rules.IMAGE_PATH.test('public/images/x.svg'))
  assert.ok(!rules.IMAGE_PATH.test('public/favicon.png'))
})

test('front matter that could run code is refused', () => {
  assert.strictEqual(rules.parseArticle('---js\n{ title: process.exit() }\n---\nx'), null)
  assert.strictEqual(rules.parseArticle('---javascript\n{}\n---\nx'), null)
  assert.ok(check(article('note: "</script>"\n')).some(p => p.includes('"<"')))
})

test('short, unsourced, future-dated or placeholder articles are held', () => {
  assert.ok(check(article('', 'Too short TODO')).length >= 3)
  assert.ok(check(article(), { now: Date.parse('2026-12-01') }).some(p => p.includes('future')))
})

test('the original date cannot be changed', () => {
  const previous = article().replace('date: "2027-01-01"', 'date: "2026-12-01"')
  assert.ok(check(article(), { previous }).some(p => p.includes('original "date"')))
})

test('copying one of our own articles is caught', () => {
  assert.ok(check(article(), { others: [{ path: 'posts/other.md', text: article() }] }).length >= 2)
})

test('editorial status must be exact and only one goes out each month', () => {
  const editorial = status => `---\ntitle: "Letter ${status}"\ndate: "2026-12-31"\nauthor: "V"\nexcerpt: "x"\nstatus: "${status}"\n---\n\n${words(500)}\n`
  const path = 'posts/editorials/new-letter.md'
  assert.ok(rules.checkArticle(path, editorial('editorial-draft'), { now }).some(p => p.includes('status')))
  const live = [{ path: 'posts/editorials/old.md', text: editorial('published').replace('Letter', 'Older') }]
  assert.ok(rules.checkArticle(path, editorial('published'), { now, others: live }).some(p => p.includes('already an editorial')))
})

test('every declaration must be ticked', () => {
  const template = fs.readFileSync('.github/pull_request_template.md', 'utf8')
  assert.strictEqual(rules.checkDeclarations(template).length, rules.DECLARATIONS.length)
  assert.deepStrictEqual(rules.checkDeclarations(template.replaceAll('[ ]', '[x]')), [])
})
