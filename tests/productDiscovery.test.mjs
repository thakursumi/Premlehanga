import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildProductEnquiryMessage,
  getRelatedProducts,
  getVerifiedSpecRows,
} from '../src/utils/productDiscovery.js'

const sampleProducts = [
  { slug: 'crimson-bridal-ensemble', title: 'Crimson Bridal Ensemble', category: 'Bridal Lehengas', collection: 'bridal-lehengas' },
  { slug: 'ivory-embroidered-lehenga', title: 'Ivory Embroidered Lehenga', category: 'Wedding Couture', collection: 'wedding-couture' },
  { slug: 'rose-gold-occasion-edit', title: 'Rose Gold Occasion Edit', category: 'Reception Edits', collection: 'reception-edits' },
  { slug: 'midnight-wedding-ensemble', title: 'Midnight Wedding Ensemble', category: 'Sarees & Occasion Wear', collection: 'sarees-occasion-wear' },
  { slug: 'blush-reception-ensemble', title: 'Blush Reception Ensemble', category: 'Reception Edits', collection: 'reception-edits' },
]

test('getRelatedProducts prioritizes same collection, excludes current, and avoids duplicates', () => {
  const related = getRelatedProducts(sampleProducts[2], sampleProducts, 3)
  assert.equal(related.length, 3)
  assert.equal(related[0].slug, 'blush-reception-ensemble')
  assert.ok(!related.some((p) => p.slug === 'rose-gold-occasion-edit'))
  assert.equal(new Set(related.map((p) => p.slug)).size, 3)
})

test('getVerifiedSpecRows omits missing unverified attributes', () => {
  const rows = getVerifiedSpecRows(sampleProducts[0])
  assert.deepEqual(rows.map((r) => r.label), ['Collection', 'Reference ID'])
  const enriched = getVerifiedSpecRows({
    ...sampleProducts[0],
    attributes: { fabric: 'Raw Silk', sizes: ['S', 'M'] },
  })
  assert.deepEqual(enriched.map((r) => r.label), ['Collection', 'Reference ID', 'Fabric', 'Sizes'])
})

test('buildProductEnquiryMessage includes title, collection, reference and clean link', () => {
  const msg = buildProductEnquiryMessage('Prem Lehanga Studio', sampleProducts[0], 'https://example.com/product/crimson-bridal-ensemble')
  assert.ok(msg.includes('Crimson Bridal Ensemble'))
  assert.ok(msg.includes('Collection: Bridal Lehengas'))
  assert.ok(msg.includes('Reference: crimson-bridal-ensemble'))
  assert.ok(msg.includes('https://example.com/product/crimson-bridal-ensemble'))
})
