const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('child_process')

const script = path.join(__dirname, 'merge-tracker-candidates.js')
const id = '0123456789abcdefabcd'

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pulseai-candidate-merge-'))
  const source = path.join(root, 'source')
  const target = path.join(root, 'target')
  fs.mkdirSync(source)
  fs.mkdirSync(target)
  return { root, source, target }
}

function run(source, target) {
  return spawnSync(process.execPath, [script, source, target], { encoding: 'utf8' })
}

test('copies new candidates into the editorial inbox', () => {
  const { root, source, target } = fixture()
  try {
    fs.writeFileSync(path.join(source, id + '.json'), '{"title":"first"}')
    const result = run(source, target)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(target, id + '.json'), 'utf8'), '{"title":"first"}')
    assert.match(result.stdout, /"copied": 1/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('does not overwrite an existing candidate on a repeat run', () => {
  const { root, source, target } = fixture()
  try {
    fs.writeFileSync(path.join(source, id + '.json'), '{"title":"new"}')
    fs.writeFileSync(path.join(target, id + '.json'), '{"title":"editorial copy"}')
    const result = run(source, target)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(target, id + '.json'), 'utf8'), '{"title":"editorial copy"}')
    assert.match(result.stdout, /"alreadyPresent": 1/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('treats a missing source directory as a valid empty artifact inbox', () => {
  const { root, source, target } = fixture()
  fs.rmSync(source, { recursive: true, force: true })
  try {
    const result = run(source, target)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /"copied": 0/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects symbolic links in the candidate artifact', () => {
  const { root, source, target } = fixture()
  try {
    const outside = path.join(root, 'outside.json')
    fs.writeFileSync(outside, '{}')
    fs.symlinkSync(outside, path.join(source, id + '.json'))
    const result = run(source, target)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /unsafe or oversized/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('rejects filenames that do not match the stable candidate ID format', () => {
  const { root, source, target } = fixture()
  try {
    fs.writeFileSync(path.join(source, 'candidate.json'), '{}')
    const result = run(source, target)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /Unexpected candidate filename/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
