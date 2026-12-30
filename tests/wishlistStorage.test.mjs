import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildMultiProductEnquiry,
  buildShortlistLinksText,
  parseWishlistItems,
  parseWishlistMeta,
  partitionWishlistSlugs,
} from '../src/utils/wishlistStorage.js'

const sampleCatalog = [
  { slug: 'crimson-bridal-ensemble', title: 'Crimson Bridal Ensemble', category: 'Bridal Lehengas' },
  { slug: 'ivory-embroidered-lehenga', title: 'Ivory Embroidered Lehenga', category: 'Wedding Couture' },
]

test('parseWishlistItems preserves valid legacy slugs and handles corruption/duplicates', () => {
  assert.deepEqual(parseWishlistItems('["crimson-bridal-ensemble","crimson-bridal-ensemble",123,"","  ivory-embroidered-lehenga  ",null]'), [
    'crimson-bridal-ensemble',
    'ivory-embroidered-lehenga',
  ])
  assert.deepEqual(parseWishlistItems('{broken json'), [])
  assert.deepEqual(parseWishlistItems('{"not":"array"}'), [])
  assert.deepEqual(parseWishlistItems(null), [])
})

test('parseWishlistMeta keeps valid ISO timestamps and ignores malformed entries', () => {
  const meta = parseWishlistMeta('{"version":1,"savedAt":{"crimson-bridal-ensemble":"2026-12-30T05:00:00Z","bad":"not-a-date","num":123}}')
  assert.deepEqual(meta, {
    version: 1,
    savedAt: { 'crimson-bridal-ensemble': '2026-12-30T05:00:00Z' },
  })
  assert.deepEqual(parseWishlistMeta('oops'), { version: 1, savedAt: {} })
})

test('partitionWishlistSlugs isolates removed/unknown slugs without losing valid items', () => {
  const res = partitionWishlistSlugs(['crimson-bridal-ensemble', 'deleted-old-sku'], sampleCatalog)
  assert.equal(res.validProducts.length, 1)
  assert.equal(res.validProducts[0].slug, 'crimson-bridal-ensemble')
  assert.deepEqual(res.unavailableSlugs, ['deleted-old-sku'])
})

test('buildMultiProductEnquiry and links omit any personal data and format cleanly', () => {
  const msg = buildMultiProductEnquiry('Prem Lehanga Studio', sampleCatalog, 'https://example.com')
  assert.ok(msg.includes('2 saved designs'))
  assert.ok(msg.includes('1. Crimson Bridal Ensemble (Bridal Lehengas) — https://example.com/product/crimson-bridal-ensemble'))
  assert.ok(msg.includes('2. Ivory Embroidered Lehenga (Wedding Couture) — https://example.com/product/ivory-embroidered-lehenga'))
  const links = buildShortlistLinksText(sampleCatalog, 'https://example.com')
  assert.ok(links.includes('https://example.com/product/ivory-embroidered-lehenga'))
})
