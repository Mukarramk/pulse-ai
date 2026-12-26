const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')

const validator = path.join(__dirname, 'validate-tracker-inbox.js')
const sourceUrl = 'https://pib.gov.in/press-release'
const id = require('crypto').createHash('sha256').update(sourceUrl).digest('hex').slice(0, 20)

function fixture(candidateCount = 0) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pulseai-tracker-inbox-'))
  const inbox = path.join(root, 'data', 'trackers', 'inbox')
  fs.mkdirSync(inbox, { recursive: true })
  const manifest = {
    schemaVersion: 1,
    generatedAt: '2026-12-26T00:00:00.000Z',
    candidateCount,
  }
  fs.writeFileSync(path.join(root, 'data', 'tracker-intake-manifest.json'), JSON.stringify(manifest))
  return { root, inbox, manifest }
}

function run(root) {
  return spawnSync(process.execPath, [validator], { cwd: root, encoding: 'utf8' })
}

function validCandidate(overrides = {}) {
  return {
    id,
    category: 'india-policy',
    title: 'Official policy consultation notice',
    publisher: 'Press Information Bureau — Government of India',
    sourceUrl,
    sourcePublishedAt: '2026-12-24T00:00:00.000Z',
    sourceExcerpt: 'Official source excerpt.',
    sourceType: 'official-source-feed',
    reviewStatus: 'needs_editorial_review',
    publicationStatus: 'not_published',
    editorialChecks: { editorApproved: false },
    automationNote: 'Discovery candidate only; editorial review is required.',
    ...overrides,
  }
}

test('fails closed when the discovery manifest is missing', () => {
  const { root } = fixture()
  fs.unlinkSync(path.join(root, 'data', 'tracker-intake-manifest.json'))
  try {
    const result = run(root)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /manifest is missing/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('accepts a valid zero-candidate manifest', () => {
  const { root } = fixture(0)
  try {
    const result = run(root)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Candidates: 0/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects a candidate count that differs from the manifest', () => {
  const { root, inbox } = fixture(2)
  try {
    fs.writeFileSync(path.join(inbox, id + '.json'), JSON.stringify(validCandidate()))
    const result = run(root)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /count does not match/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('accepts a valid unpublished candidate with primary-source provenance', () => {
  const { root, inbox } = fixture(1)
  try {
    fs.writeFileSync(path.join(inbox, id + '.json'), JSON.stringify(validCandidate()))
    const result = run(root)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Candidates: 1/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects an approved or published candidate', () => {
  const { root, inbox } = fixture(1)
  try {
    fs.writeFileSync(path.join(inbox, id + '.json'), JSON.stringify(validCandidate({
      editorialChecks: { editorApproved: true },
    })))
    const result = run(root)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /unapproved, unpublished/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects a candidate ID that does not match its canonical source URL', () => {
  const { root, inbox } = fixture(1)
  try {
    fs.writeFileSync(path.join(inbox, id + '.json'), JSON.stringify(validCandidate({
      sourceUrl: 'https://pib.gov.in/a-different-source',
    })))
    const result = run(root)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /ID does not match the canonical source URL/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects a source URL outside the shared allow-list', () => {
  const { root, inbox } = fixture(1)
  try {
    fs.writeFileSync(path.join(inbox, id + '.json'), JSON.stringify(validCandidate({
      sourceUrl: 'https://pib.gov.in.attacker.example/fake',
    })))
    const result = run(root)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /approved primary-host list/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
