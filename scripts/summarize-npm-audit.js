const fs = require('fs')

const reportPath = process.argv[2]
if (!reportPath) throw new Error('Usage: node scripts/summarize-npm-audit.js <npm-audit-json>')
const audit = JSON.parse(fs.readFileSync(reportPath, 'utf8'))

if (!audit.metadata || !audit.metadata.vulnerabilities) {
  console.error('npm audit did not return a vulnerability summary.')
  if (audit.error) console.error(JSON.stringify(audit.error, null, 2))
  process.exit(1)
}

const findings = Object.entries(audit.vulnerabilities || {}).map(([name, item]) => ({
  package: name,
  severity: item.severity,
  direct: item.isDirect,
  affectedRange: item.range,
  dependencyPaths: item.nodes,
  advisories: (item.via || []).map(advisory => typeof advisory === 'string'
    ? { dependency: advisory }
    : { dependency: advisory.name, title: advisory.title, severity: advisory.severity, range: advisory.range, url: advisory.url }),
  fixAvailable: item.fixAvailable
}))

console.log(JSON.stringify({
  summary: audit.metadata.vulnerabilities,
  findings
}, null, 2))
