const fs = require('fs')
const path = require('path')

const sourceDir = process.argv[2]
const targetDir = process.argv[3]
const MAX_CANDIDATE_BYTES = 64 * 1024

if (!sourceDir || !targetDir) {
  throw new Error('Usage: node scripts/merge-tracker-candidates.js <source-inbox> <target-inbox>')
}

function assertRealDirectory(directory, label) {
  const stat = fs.lstatSync(directory)
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    throw new Error(label + ' must be a real directory.')
  }
}

if (fs.existsSync(sourceDir)) assertRealDirectory(sourceDir, 'Source inbox')
else console.log('No candidate directory in artifact; treating this as a zero-candidate run.')

if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true })
assertRealDirectory(targetDir, 'Target inbox')

let copied = 0
let alreadyPresent = 0
if (fs.existsSync(sourceDir)) {
  for (const name of fs.readdirSync(sourceDir)) {
    if (!/^[a-f0-9]{20}\.json$/.test(name)) {
      throw new Error('Unexpected candidate filename: ' + name)
    }
    const source = path.join(sourceDir, name)
    const stat = fs.lstatSync(source)
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MAX_CANDIDATE_BYTES) {
      throw new Error('Rejected unsafe or oversized candidate: ' + name)
    }
    const target = path.join(targetDir, name)
    try {
      fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL)
      copied += 1
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      alreadyPresent += 1
    }
  }
}

console.log(JSON.stringify({ copied, alreadyPresent }, null, 2))
