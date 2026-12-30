import { SERVER_COLLECTIONS, SERVER_PRODUCTS } from './catalogue.js'

const INITIAL_COLLECTION_DETAILS = {
  'bridal-lehengas': {
    short: 'A first look, imagined in ceremony.',
    number: '01',
    variant: 'carmine',
    image: '/images/collections/bridal-lehengas-cover-864w.jpg',
    imageAlt: 'Editorial concept portrait of a bride in a deep maroon-crimson velvet and silk lehenga with antique gold zardozi embroidery beneath a sunlit sandstone archway.',
    conceptMedia: 1,
  },
  'wedding-couture': {
    short: 'Dressing for the moments around the vows.',
    number: '02',
    variant: 'ivory',
    image: '/images/collections/wedding-couture-cover-864w.jpg',
    imageAlt: 'Editorial concept portrait of a bride in an ivory and pale peach-champagne embroidered silk lehenga standing in a sunlit plaster courtyard.',
    conceptMedia: 1,
  },
  'reception-edits': {
    short: 'A softer after-dark point of view.',
    number: '03',
    variant: 'rose',
    image: '/images/collections/reception-edits-cover-864w.jpg',
    imageAlt: 'Editorial concept portrait of a model in a dusty rose and blush-gold embroidered reception lehenga in a candlelit twilight gallery.',
    conceptMedia: 1,
  },
  'sarees-occasion-wear': {
    short: 'An invitation to celebrate, beautifully.',
    number: '04',
    variant: 'midnight',
    image: '/images/collections/sarees-occasion-cover-864w.jpg',
    imageAlt: 'Editorial concept portrait of a model in a deep midnight-obsidian and plum handwoven silk saree edged with antique champagne zari borders.',
    conceptMedia: 1,
  },
}

const INITIAL_PRODUCT_DETAILS = {
  'crimson-bridal-ensemble': {
    number: '01',
    variant: 'carmine',
    description: 'A considered placeholder for a ceremonial statement look.',
    image: '/images/products/crimson-bridal-ensemble-01-864w.jpg',
    imageAlt: 'Editorial concept studio lookbook portrait of a crimson velvet-and-silk bridal lehenga with antique champagne-gold zardozi motifs.',
    conceptMedia: 1,
  },
  'ivory-embroidered-lehenga': {
    number: '02',
    variant: 'ivory',
    description: 'An illustrative expression of quiet occasion dressing.',
    image: '/images/products/ivory-embroidered-lehenga-01-864w.jpg',
    imageAlt: 'Editorial concept studio lookbook portrait of an ivory raw silk lehenga with antique-champagne resham embroidery and scalloped organza dupatta.',
    conceptMedia: 1,
  },
  'rose-gold-occasion-edit': {
    number: '03',
    variant: 'rose',
    description: 'A sample edit for celebrations that continue into evening.',
    image: '/images/products/rose-gold-occasion-edit-01-864w.jpg',
    imageAlt: 'Editorial concept studio lookbook portrait of a rose-gold and dusty-mauve embroidered silk lehenga with sheer dupatta.',
    conceptMedia: 1,
  },
  'midnight-wedding-ensemble': {
    number: '04',
    variant: 'midnight',
    description: 'A placeholder for a more dramatic celebratory silhouette.',
    image: '/assets/video/prem-reel-02-poster.jpg',
    imageAlt: 'A model presenting a black embellished occasion outfit; still from a user-supplied video.',
    conceptMedia: 0,
  },
  'blush-reception-ensemble': {
    number: '05',
    variant: 'rose',
    description: 'A descriptive display name for a blush-toned evening look.',
    image: '/assets/video/prem-reel-05-poster.jpg',
    imageAlt: 'A model presenting a blush pink evening look; still from a user-supplied video.',
    conceptMedia: 0,
  },
}

export function seedInitialCatalogIfEmpty(db) {
  const now = new Date().toISOString()

  const colCount = db.prepare('SELECT COUNT(*) as c FROM collections').get().c
  if (colCount === 0) {
    const insertCol = db.prepare(`
      INSERT INTO collections (slug, title, short, number, variant, image, image_alt, concept_media, sort_order, is_published, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `)
    SERVER_COLLECTIONS.forEach((c, idx) => {
      const d = INITIAL_COLLECTION_DETAILS[c.slug] || {}
      insertCol.run(c.slug, c.title, d.short || '', d.number || String(idx + 1).padStart(2, '0'), d.variant || 'carmine', d.image || '', d.imageAlt || c.title, d.conceptMedia ?? 1, idx, now)
    })
  }

  const prodCount = db.prepare('SELECT COUNT(*) as c FROM products').get().c
  if (prodCount === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (
        slug, id, title, collection_slug, category, description, variant, number,
        image, image_alt, price_mode, price_amount, attributes_json, concept_media,
        demo, status, sort_order, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'enquiry', NULL, '{}', ?, 1, 'published', ?, ?)
    `)
    SERVER_PRODUCTS.forEach((p, idx) => {
      const d = INITIAL_PRODUCT_DETAILS[p.slug] || {}
      insertProd.run(p.slug, p.slug, p.title, p.collection, p.category, d.description || '', d.variant || 'carmine', d.number || String(idx + 1).padStart(2, '0'), d.image || '', d.imageAlt || p.title, d.conceptMedia ?? 0, idx, now)
    })
  }

  const settingsExists = db.prepare('SELECT id FROM business_settings WHERE id = 1').get()
  if (!settingsExists) {
    db.prepare(`
      INSERT INTO business_settings (id, studio_name, instagram_handle, instagram_url, studio_visit_copy, verified_address, verified_phone, verified_email, updated_at)
      VALUES (1, 'Prem Lehanga Studio', '@premlehangastudio', 'https://www.instagram.com/premlehangastudio/', 'Contact us for studio visit details.', '', '', '', ?)
    `).run(now)
  }

  const announcementExists = db.prepare("SELECT key FROM site_content WHERE key = 'announcement'").get()
  if (!announcementExists) {
    db.prepare(`
      INSERT INTO site_content (key, value_json, status, updated_by, updated_at)
      VALUES ('announcement', ?, 'published', 'system', ?)
    `).run(JSON.stringify({
      enabled: true,
      items: [
        'An independent website concept',
        'Official imagery awaits confirmation',
      ],
    }), now)
  }
}
