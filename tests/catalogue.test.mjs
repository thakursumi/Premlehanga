import test from 'node:test'
import assert from 'node:assert/strict'
import {
  deriveFilterFacets,
  filterAndSortProducts,
  getAvailableSortOptions,
  matchesSmartSearch,
  paginateItems,
  parseListParam,
  sanitizeSortParam,
} from '../src/utils/catalogue.js'
import { formatProductPrice, getNumericPrice, getProductImages } from '../src/data/productSchema.js'

const sampleCollections = [
  { slug: 'bridal-lehengas', title: 'Bridal Lehengas' },
  { slug: 'wedding-couture', title: 'Wedding Couture' },
  { slug: 'reception-edits', title: 'Reception Edits' },
  { slug: 'sarees-occasion-wear', title: 'Sarees & Occasion Wear' },
]

const realShapedItems = [
  { slug: 'crimson-bridal-ensemble', title: 'Crimson Bridal Ensemble', category: 'Bridal Lehengas', collection: 'bridal-lehengas', description: 'A considered placeholder for a ceremonial statement look.', image: '/a.jpg' },
  { slug: 'ivory-embroidered-lehenga', title: 'Ivory Embroidered Lehenga', category: 'Wedding Couture', collection: 'wedding-couture', description: 'An illustrative expression of quiet occasion dressing.', image: '/b.jpg' },
  { slug: 'rose-gold-occasion-edit', title: 'Rose Gold Occasion Edit', category: 'Reception Edits', collection: 'reception-edits', description: 'A sample edit for celebrations that continue into evening.', image: '/c.jpg' },
  { slug: 'midnight-wedding-ensemble', title: 'Midnight Wedding Ensemble', category: 'Sarees & Occasion Wear', collection: 'sarees-occasion-wear', description: 'A placeholder for a more dramatic celebratory silhouette.', image: '/d.jpg' },
  { slug: 'blush-reception-ensemble', title: 'Blush Reception Ensemble', category: 'Reception Edits', collection: 'reception-edits', description: 'A descriptive display name for a blush-toned evening look.', image: '/e.jpg' },
]

// Isolated 24-item scale fixture (NEVER exposed in public catalogue)
const fixture24 = Array.from({ length: 24 }, (_, idx) => ({
  slug: `fixture-${idx + 1}`,
  title: `Fixture Ensemble ${String(idx + 1).padStart(2, '0')}`,
  category: sampleCollections[idx % 4].title,
  collection: sampleCollections[idx % 4].slug,
  description: idx % 2 === 0 ? 'Velvet silk design' : 'Organza evening edit',
  image: `/f-${idx}.jpg`,
  pricing: idx % 5 === 0 ? { mode: 'enquiry' } : { mode: 'fixed', amount: 100000 + idx * 5000, currency: 'INR' },
  publication: { createdAt: `2026-${String((idx % 12) + 1).padStart(2, '0')}-10` },
  attributes: {
    colors: [{ key: idx % 2 === 0 ? 'crimson' : 'ivory', label: idx % 2 === 0 ? 'Crimson' : 'Ivory', hex: idx % 2 === 0 ? '#7A1C2C' : '#FAF5ED' }],
    fabric: idx % 3 === 0 ? 'Silk' : 'Organza',
    occasion: idx % 2 === 0 ? ['Wedding'] : ['Reception'],
  },
}))

test('real 5-item dataset exposes only collection facet and hides unsupported filters', () => {
  const facets = deriveFilterFacets(realShapedItems, sampleCollections)
  assert.equal(facets.collection.length, 4)
  assert.equal(facets.occasion.length, 0)
  assert.equal(facets.color.length, 0)
  assert.equal(facets.fabric.length, 0)
  assert.equal(facets.embroidery.length, 0)
  assert.equal(facets.size.length, 0)
  assert.equal(facets.priceRange, null)
  const sortKeys = getAvailableSortOptions(realShapedItems).map((o) => o.value)
  assert.deepEqual(sortKeys, ['featured', 'title', 'title-desc'])
})

test('smart search handles case, whitespace, punctuation, and minor typos', () => {
  assert.equal(matchesSmartSearch(realShapedItems[1], '  IVORY   '), true)
  assert.equal(matchesSmartSearch(realShapedItems[1], 'lehanga'), true) // typo: lehenga
  assert.equal(matchesSmartSearch(realShapedItems[0], 'birdal'), true) // adjacent transposition: bridal
  assert.equal(matchesSmartSearch(realShapedItems[2], 'Roze Gold'), true) // typo: Rose
  assert.equal(matchesSmartSearch(realShapedItems[0], '[a](b).*'), false)
  assert.equal(matchesSmartSearch(realShapedItems[0], '   '), true)
})

test('product schema safely formats Price on Enquiry and avoids fake images', () => {
  assert.equal(getNumericPrice(realShapedItems[0]), null)
  assert.equal(formatProductPrice(realShapedItems[0]), 'Price on Enquiry')
  assert.equal(getProductImages(realShapedItems[0]).length, 1)
  assert.equal(getNumericPrice(fixture24[1]), 105000)
})

test('fixture24 validates multi-facet filtering, price sorting with Enquiry last, and pagination', () => {
  const facets = deriveFilterFacets(fixture24, sampleCollections)
  assert.equal(facets.color.length, 2)
  assert.equal(facets.fabric.length, 2)
  assert.equal(facets.occasion.length, 2)
  assert.ok(facets.priceRange.min < facets.priceRange.max)

  const filtered = filterAndSortProducts(fixture24, {
    colors: ['crimson'],
    collections: ['bridal-lehengas', 'reception-edits'],
    sort: 'price-asc',
  })
  assert.ok(filtered.length > 0)
  const lastPrice = getNumericPrice(filtered[filtered.length - 1])
  const firstPrice = getNumericPrice(filtered[0])
  assert.ok(firstPrice !== null)
  assert.equal(lastPrice, null) // Price on Enquiry sorted strictly last

  const page1 = paginateItems(fixture24, 1, 12)
  const page2 = paginateItems(fixture24, 2, 12)
  assert.equal(page1.items.length, 12)
  assert.equal(page2.items.length, 12)
  assert.equal(page1.totalPages, 2)
  assert.equal(paginateItems(realShapedItems, 1, 12).hasPagination, false)
})

test('URL parameter parsing safely ignores invalid keys and sorts', () => {
  assert.deepEqual(
    parseListParam('bridal-lehengas,invalid-slug,bridal-lehengas,reception-edits', sampleCollections.map((c) => c.slug)),
    ['bridal-lehengas', 'reception-edits'],
  )
  assert.equal(sanitizeSortParam('hacked', ['featured', 'title', 'title-desc']), 'featured')
  assert.equal(sanitizeSortParam('title-desc', ['featured', 'title', 'title-desc']), 'title-desc')
})
