const test = require('node:test')
const assert = require('node:assert/strict')
const { buildCollectionSchema, serializeJsonLd } = require('../lib/collection-schema')

test('collection schema describes only the supplied rendered items', () => {
  const schema = buildCollectionSchema({
    name: 'PulseAI Blog',
    description: 'Original reporting and analysis.',
    path: '/blog',
    items: [
      { name: 'First story', url: 'https://www.pulseaibrief.com/blog/first' },
      { name: 'Second story', url: 'https://www.pulseaibrief.com/blog/second' },
    ],
  })

  assert.equal(schema['@type'], 'CollectionPage')
  assert.equal(schema.url, 'https://www.pulseaibrief.com/blog')
  assert.equal(schema.mainEntity['@type'], 'ItemList')
  assert.equal(schema.mainEntity.numberOfItems, 2)
  assert.deepEqual(schema.mainEntity.itemListElement.map(item => item.position), [1, 2])
})

test('empty collections remain valid and do not invent list entries', () => {
  const schema = buildCollectionSchema({ name: 'Empty', description: 'No entries.', path: '/empty', items: [] })
  assert.equal(schema.mainEntity.numberOfItems, 0)
  assert.deepEqual(schema.mainEntity.itemListElement, [])
})

test('JSON-LD serialization escapes script-closing characters', () => {
  const serialized = serializeJsonLd({ name: '</script><script>alert(1)</script>' })
  assert.equal(serialized.includes('</script>'), false)
  assert.equal(JSON.parse(serialized).name, '</script><script>alert(1)</script>')
})
