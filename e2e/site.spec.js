import { test, expect } from '@playwright/test'

const pages = [
  ['/', /where every bride/i],
  ['/collections', /explore our/i],
  ['/collections/bridal-lehengas', /bridal.*lehenga/i],
  ['/collections/wedding-couture', /wedding.*couture/i],
  ['/collections/reception-edits', /reception.*edits/i],
  ['/collections/sarees-occasion-wear', /sarees.*wear/i],
  ['/collections/unknown-edit', /not here/i],
  ['/product/crimson-bridal-ensemble', /crimson bridal ensemble/i],
  ['/product/ivory-embroidered-lehenga', /ivory embroidered lehenga/i],
  ['/product/rose-gold-occasion-edit', /rose gold occasion edit/i],
  ['/product/midnight-wedding-ensemble', /midnight wedding ensemble/i],
  ['/product/blush-reception-ensemble', /blush reception ensemble/i],
  ['/product/unknown-look', /not in this edit/i],
  ['/lookbook', /a celebration of/i],
  ['/our-story', /an atelier of/i],
  ['/contact', /a moment/i],
  ['/wishlist', /held close/i],
  ['/faq', /frequently asked/i],
  ['/privacy-policy', /privacy policy/i],
  ['/terms-and-conditions', /terms/i],
  ['/appointment-policy', /appointment policy/i],
  ['/not-a-real-route', /this moment/i],
]

test('all public routes render and deep links refresh', async ({ page }) => {
  const pageErrors = []
  const consoleErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  for (const [path, heading] of pages) {
    await page.goto(path)
    await expect(page.locator('h1').first()).toContainText(heading)
    await page.reload()
    await expect(page.locator('h1').first()).toContainText(heading)
  }
  expect(pageErrors).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('collection and product navigation supports browser back and forward', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Explore the collections' }).click()
  await expect(page).toHaveURL(/\/collections$/)
  await page.getByRole('link', { name: 'Crimson Bridal Ensemble', exact: true }).click()
  await expect(page).toHaveURL(/\/product\/crimson-bridal-ensemble$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/collections$/)
  await page.goForward()
  await expect(page.locator('h1').first()).toContainText(/crimson bridal ensemble/i)
})

test('collection search, filtering, sorting and reset work', async ({ page }) => {
  await page.goto('/collections')
  await page.getByLabel('Filter by collection').getByRole('button', { name: 'Bridal Lehengas' }).click()
  await expect(page.getByRole('heading', { name: 'Crimson Bridal Ensemble' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ivory Embroidered Lehenga' })).toHaveCount(0)

  await page.getByLabel('Filter by collection').getByRole('button', { name: 'All edits' }).click()
  await page.getByLabel('Sort collection items').selectOption('title')
  await expect(page).toHaveURL(/sort=title/)
  const sortedTitles = await page.locator('.product-card__meta h3').allTextContents()
  expect(sortedTitles).toEqual([...sortedTitles].sort((a, b) => a.localeCompare(b)))

  await page.getByRole('button', { name: 'Open collection search' }).click()
  await page.getByLabel('Search illustrative collections').fill('Rose Gold')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/search=Rose%20Gold/)
  await expect(page.getByRole('heading', { name: 'Rose Gold Occasion Edit' })).toBeVisible()
  await expect(page.getByLabel('Search the collection preview')).toHaveValue('Rose Gold')

  await page.getByLabel('Search the collection preview').fill('nothing matches')
  await page.getByRole('button', { name: 'Search collections' }).click()
  await expect(page.getByText(/no matching edit/i)).toBeVisible()
  await page.getByRole('button', { name: 'Reset the edit' }).click()
  await expect(page.getByRole('heading', { name: 'Crimson Bridal Ensemble' })).toBeVisible()
})

test('wishlist stays in local storage and updates the header count', async ({ page }) => {
  await page.goto('/collections')
  await page.getByRole('button', { name: 'Save Crimson Bridal Ensemble to wishlist' }).click()
  await expect(page.getByRole('link', { name: 'Wishlist, 1 saved item' })).toBeVisible()
  await page.getByRole('link', { name: 'Wishlist, 1 saved item' }).click()
  await expect(page.getByRole('heading', { name: 'Crimson Bridal Ensemble' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Crimson Bridal Ensemble' })).toBeVisible()
  await page.getByRole('button', { name: 'Remove Crimson Bridal Ensemble from wishlist' }).click()
  await expect(page.getByRole('heading', { name: /waiting to begin/i })).toBeVisible()
})

test('viewing form submits a real Pending appointment request, persists, and supports lookup/cancel', async ({ page }) => {
  await page.goto('/contact')
  const form = page.locator('.enquiry-form')
  await form.getByLabel('Full name').fill('Asha Mehta')
  await form.getByLabel('Phone number', { exact: true }).fill('+91 98765 43210')
  await form.getByLabel('Email').fill('asha@example.com')
  await form.getByLabel('Preferred date').fill('2027-01-18')
  await form.locator('input[name="occasion"]').fill('Wedding')
  await form.getByLabel(/Collection of interest/).selectOption({ label: 'Bridal Lehengas' })
  await form.getByRole('button', { name: 'Submit viewing request' }).click()

  const ack = page.locator('.booking-ack')
  await expect(ack).toBeVisible()
  await expect(ack).toContainText('Your appointment request has been received.')
  await expect(ack).toContainText('Pending')
  await expect(ack).toContainText('not confirmed')
  const refText = (await ack.locator('.booking-ref-card strong').first().textContent())?.trim() || ''
  expect(refText).toMatch(/^PLS-\d{8}-[A-Z2-9]{6}$/)
  await expect(ack.getByRole('link', { name: /Open Instagram/ })).toHaveAttribute('href', /instagram\.com\/premlehangastudio/)

  // Verify customer PII is never leaked into wishlist localStorage
  const stored = await page.evaluate(() => window.localStorage.getItem('prem-lehanga-studio-wishlist'))
  expect(stored || '').not.toContain('Asha Mehta')
  expect(stored || '').not.toContain('+91 98765 43210')

  // Real database lookup & cancel flow
  const lookup = page.locator('.lookup-section')
  await lookup.getByLabel('Booking reference').fill(refText)
  await lookup.getByLabel('Phone number used on request').fill('+91 98765 43210')
  await lookup.getByRole('button', { name: 'Find request' }).click()
  await expect(lookup.locator('.lookup-result')).toContainText('Pending')
  await lookup.getByRole('button', { name: 'Cancel request' }).click()
  await expect(lookup.locator('.lookup-result')).toContainText('Cancelled')
})

test('lookbook lightbox supports next, previous and Escape', async ({ page }) => {
  await page.goto('/lookbook')
  await page.getByRole('button', { name: 'Open still for A Study in Crimson' }).click()
  const dialog = page.getByRole('dialog', { name: 'Lookbook image preview' })
  await expect(dialog).toBeVisible()
  await page.getByRole('button', { name: 'Next image' }).click()
  await expect(dialog.getByText('After Dark')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.getByText('A Study in Crimson')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('videos stay idle until played and only one plays per gallery', async ({ page }) => {
  const videoRequests = []
  page.on('request', (request) => { if (request.url().includes('/assets/video/') && request.url().endsWith('.mp4')) videoRequests.push(request.url()) })
  await page.goto('/lookbook')
  const videos = page.locator('.video-gallery video')
  await expect(videos).toHaveCount(5)
  const settings = await videos.evaluateAll((elements) => elements.map((video) => ({ preload: video.preload, autoplay: video.autoplay, paused: video.paused })))
  expect(settings.every((item) => item.preload === 'none' && !item.autoplay && item.paused)).toBe(true)
  expect(videoRequests).toHaveLength(0)

  const first = videos.nth(0)
  await first.evaluate(async (video) => { video.muted = true; await video.play() })
  await expect.poll(() => videoRequests.length).toBeGreaterThan(0)
  await expect.poll(() => first.evaluate((video) => video.paused)).toBe(false)
  const second = videos.nth(1)
  await second.evaluate(async (video) => { video.muted = true; await video.play() })
  await expect.poll(() => first.evaluate((video) => video.paused)).toBe(true)
  await expect.poll(() => second.evaluate((video) => video.paused)).toBe(false)
})

test('mobile navigation and key widths do not overflow', async ({ page }) => {
  await page.goto('/')
  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const overflowing = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflowing, `horizontal overflow at ${width}px`).toBe(false)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: /Lookbook/ }).click()
  await expect(page).toHaveURL(/\/lookbook$/)
  await expect(page.locator('h1').first()).toContainText(/a celebration of/i)
})

test('contact page form remains within mobile viewport widths', async ({ page }) => {
  await page.goto('/contact')
  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const metrics = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }))
    expect(metrics.document, `contact page horizontal overflow at ${width}px`).toBeLessThanOrEqual(metrics.viewport)
  }
})

test('secondary routes stay within responsive viewport widths', async ({ page }) => {
  const paths = ['/collections', '/collections/bridal-lehengas', '/product/crimson-bridal-ensemble', '/lookbook', '/our-story', '/wishlist', '/not-a-real-route']
  for (const path of paths) {
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      const metrics = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }))
      expect(metrics.document, `${path} horizontal overflow at ${width}px`).toBeLessThanOrEqual(metrics.viewport)
    }
  }
})

test('viewing form rejects invalid and whitespace-only values and persists trimmed valid requests', async ({ page }) => {
  const consoleErrors = []
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })

  await page.goto('/contact')
  const form = page.locator('.enquiry-form')
  await form.getByLabel('Full name').fill('   ')
  await form.getByLabel('Phone number', { exact: true }).fill('not-a-phone')
  await form.getByLabel('Email').fill('bad-email')
  await form.getByLabel('Preferred date').fill('2020-01-01')
  await form.locator('input[name="occasion"]').fill('   ')
  await form.getByRole('button', { name: 'Submit viewing request' }).click()

  await expect(page.locator('.booking-ack')).toHaveCount(0)
  await expect(form.locator('input[name="name"]')).toHaveAttribute('aria-invalid', 'true')
  await expect(form.locator('input[name="phone"]')).toHaveAttribute('aria-invalid', 'true')
  await expect(form.locator('input[name="email"]')).toHaveAttribute('aria-invalid', 'true')
  await expect(form.locator('input[name="date"]')).toHaveAttribute('aria-invalid', 'true')
  await expect(form.locator('input[name="occasion"]')).toHaveAttribute('aria-invalid', 'true')
  await expect(form.locator('.form-error-summary')).toBeVisible()

  await form.locator('input[name="name"]').fill('  Asha   Mehta  ')
  await form.locator('input[name="phone"]').fill('-------')
  await form.locator('input[name="email"]').fill('asha@example.com')
  await form.locator('input[name="date"]').fill('2027-01-22')
  await form.locator('input[name="occasion"]').fill('  Wedding  ')
  await form.getByRole('button', { name: 'Submit viewing request' }).click()
  await expect(page.locator('.booking-ack')).toHaveCount(0)
  await expect(form.locator('input[name="phone"]')).toHaveAttribute('aria-invalid', 'true')

  await form.locator('input[name="phone"]').fill('  +1 (415) 555-0199  ')
  await form.getByRole('button', { name: 'Submit viewing request' }).click()
  await expect(page.locator('.booking-ack')).toContainText('Your appointment request has been received.')
  await expect(page.locator('.booking-ack')).toContainText('Wedding')
  expect(consoleErrors).toEqual([])
})

test('homepage featured count matches rendered products', async ({ page }) => {
  await page.goto('/')
  const count = await page.locator('.featured-section .product-card').count()
  await expect(page.locator('.featured-section .section-heading__number')).toHaveText(`${String(count).padStart(2, '0')} ILLUSTRATIVE ${count === 1 ? 'LOOK' : 'LOOKS'}`)
})

test('single-image product lightbox hides next and previous controls', async ({ page }) => {
  await page.goto('/product/crimson-bridal-ensemble')
  await page.getByRole('button', { name: /Enlarge preview for Crimson Bridal Ensemble/i }).click()
  const dialog = page.getByRole('dialog', { name: 'Lookbook image preview' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Previous image' })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Next image' })).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByText('01 / 01')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})

test('desktop collections mega menu, active sub-collection states and scroll restoration work', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')

  // Mega menu opens via button toggle, exposes all 4 collections, closes on Escape restoring focus
  const toggle = page.getByRole('button', { name: 'Open collections menu' })
  await toggle.click()
  const menu = page.getByRole('region', { name: 'Collections menu' })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('link', { name: /Bridal Lehengas/i })).toBeVisible()
  await expect(menu.getByRole('link', { name: /Wedding Couture/i })).toBeVisible()
  await expect(menu.getByRole('link', { name: /Reception Edits/i })).toBeVisible()
  await expect(menu.getByRole('link', { name: /Sarees & Occasion Wear/i })).toBeVisible()
  await expect(menu.getByRole('link', { name: /Explore All Collections/i })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)

  // Sub-collection active highlight on desktop nav
  await page.goto('/collections/wedding-couture')
  await expect(page.locator('.desktop-navigation .nav-link.is-active')).toHaveText('Collections')
  await page.goto('/collections/bridal-lehengas')
  await expect(page.locator('.desktop-navigation .nav-link.is-active')).toHaveText('Bridal Couture')

  // Scroll restoration resets scrollY on forward route navigation
  await page.goto('/')
  await page.evaluate(() => window.scrollTo({ top: 2400, behavior: 'instant' }))
  await page.locator('.product-card__meta h3 a').first().click()
  await expect(page).toHaveURL(/\/product\//)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('search overlay handles live suggestions, edge cases, clear and focus restore', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Open collection search' })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Search collections and designs' })
  await expect(dialog).toBeVisible()

  const input = page.getByLabel('Search illustrative collections')
  await expect(input).toBeFocused()

  // Whitespace-only submit shows accessible alert
  await input.fill('   ')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(dialog.getByRole('alert')).toContainText(/Enter a word or collection/i)

  // Special characters safe substring matching (no crash)
  await input.fill('[a](b).*')
  await expect(dialog.locator('.search-overlay__count')).toContainText(/No results found/i)

  // Live case-insensitive suggestions & clear button
  await input.fill('IVORY')
  await expect(dialog.getByRole('link', { name: /Ivory Embroidered Lehenga/i })).toBeVisible()
  await dialog.getByRole('button', { name: 'Clear search query' }).click()
  await expect(input).toHaveValue('')

  // Escape closes and restores focus to trigger
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('mobile drawer locks scroll and expands collections accordion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  const drawer = page.getByRole('dialog', { name: 'Navigation menu' })
  await expect(drawer).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('has-modal'))).toBe(true)

  await drawer.getByRole('button', { name: /Collections/i }).click()
  await expect(drawer.getByRole('link', { name: 'Reception Edits' })).toBeVisible()
  await expect(drawer.getByRole('link', { name: /Saved Designs/i })).toBeVisible()
  await expect(drawer.getByRole('link', { name: /Private Viewing/i })).toBeVisible()

  await drawer.getByRole('link', { name: 'Reception Edits' }).click()
  await expect(page).toHaveURL(/\/collections\/reception-edits$/)
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('has-modal'))).toBe(false)
})

test('hero campaign carousel navigates slides, updates counter, pauses and supports keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const hero = page.getByRole('region', { name: 'Prem Lehanga Studio featured bridal campaigns' })
  await expect(hero.locator('.hero-stage__counter')).toContainText('01 / 04')
  await expect(hero.locator('h1')).toContainText(/Where every bride/i)
  await expect(page.locator('h1')).toHaveCount(1)

  await hero.getByRole('button', { name: 'Next campaign slide' }).click()
  await expect(hero.locator('.hero-stage__counter')).toContainText('02 / 04')
  await expect(hero.locator('h1')).toContainText(/Quiet grace/i)

  await hero.getByRole('tab', { name: /Slide 3/i }).click()
  await expect(hero.locator('.hero-stage__counter')).toContainText('03 / 04')
  await expect(hero.locator('h1')).toContainText(/Evenings cast/i)

  await hero.getByRole('button', { name: 'Previous campaign slide' }).click()
  await expect(hero.locator('.hero-stage__counter')).toContainText('02 / 04')

  await hero.getByRole('button', { name: 'Pause campaign slideshow' }).click()
  await expect(hero.getByRole('button', { name: 'Play campaign slideshow' })).toHaveAttribute('aria-pressed', 'true')

  await hero.getByRole('tab', { name: /Slide 4/i }).click()
  await expect(hero.locator('.hero-stage__counter')).toContainText('04 / 04')
  await page.keyboard.press('ArrowRight')
  await expect(hero.locator('.hero-stage__counter')).toContainText('01 / 04')
})

test('homepage featured carousel, occasion ledger, CTAs, lookbook guard and embedded enquiry work', async ({ page }) => {
  const videoRequests = []
  page.on('request', (request) => {
    if (request.url().includes('/assets/video/') && request.url().endsWith('.mp4')) videoRequests.push(request.url())
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')

  // Featured carousel eliminates 4+1 orphan row and scrolls smoothly across 5 cards
  const track = page.locator('.featured-carousel__track')
  const prevBtn = page.getByRole('button', { name: 'Scroll to previous creations' })
  const nextBtn = page.getByRole('button', { name: 'Scroll to next creations' })
  await expect(track.locator('.product-card')).toHaveCount(5)
  await expect(prevBtn).toBeDisabled()
  await expect(nextBtn).toBeEnabled()
  await nextBtn.click()
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(20)
  await expect(prevBtn).toBeEnabled()
  await prevBtn.click()
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeLessThan(10)

  // Occasion ledger renders 4 valid collection links
  const occasionLinks = page.locator('.occasion-ledger .occasion-row')
  await expect(occasionLinks).toHaveCount(4)
  const occasionHrefs = await occasionLinks.evaluateAll((els) => els.map((el) => el.getAttribute('href')))
  expect(occasionHrefs).toEqual([
    '/collections/bridal-lehengas',
    '/collections/wedding-couture',
    '/collections/reception-edits',
    '/collections/sarees-occasion-wear',
  ])

  // Key homepage CTAs point to valid routes / Instagram
  await expect(page.getByRole('link', { name: /View all collections/i })).toHaveAttribute('href', '/collections')
  await expect(page.getByRole('link', { name: /Discover bridal couture/i })).toHaveAttribute('href', '/collections/bridal-lehengas')
  await expect(page.getByRole('link', { name: /Enter the lookbook/i })).toHaveAttribute('href', '/lookbook')
  await expect(page.getByRole('link', { name: /Read our story/i })).toHaveAttribute('href', '/our-story')
  await expect(page.getByRole('link', { name: /Contact the studio/i })).toHaveAttribute('href', '/contact')
  await expect(page.getByRole('link', { name: /View on Instagram/i })).toHaveAttribute('href', /instagram\.com\/premlehangastudio/)

  // Lookbook preview videos stay idle (preload="none", 0 mp4 requests)
  const videos = page.locator('.lookbook-section video')
  await expect(videos).toHaveCount(3)
  const videoPreloads = await videos.evaluateAll((els) => els.map((v) => v.preload))
  expect(videoPreloads.every((p) => p === 'none')).toBe(true)
  expect(videoRequests).toHaveLength(0)

  // Embedded #appointment form preserves Phase 01 validation
  const appointment = page.locator('#appointment')
  await appointment.getByLabel('Full name').fill('   ')
  await appointment.getByLabel('Phone number').fill('abc')
  await appointment.getByLabel('Preferred date').fill('2020-01-01')
  await appointment.locator('input[name="occasion"]').fill('   ')
  await appointment.getByRole('button', { name: 'Submit viewing request' }).click()
  await expect(appointment.locator('.form-error-summary')).toBeVisible()
  await expect(appointment.locator('.booking-ack')).toHaveCount(0)

  // Wishlist sync from homepage featured carousel reflects in header
  await page.getByRole('button', { name: 'Save Ivory Embroidered Lehenga to wishlist' }).click()
  await expect(page.getByRole('link', { name: 'Wishlist, 1 saved item' })).toBeVisible()
})

test('collection pages render distinct heroes, mosaic, breadcrumbs, adaptive sparse grids and clean states', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })

  // All Collections uses 4-tile campaign mosaic (zero SVG placeholder), 3+2 trio grid for 5 items
  await page.goto('/collections')
  await expect(page.locator('.col-hero__mosaic .col-mosaic-tile')).toHaveCount(4)
  await expect(page.locator('.image-canvas')).toHaveCount(0)
  await expect(page.locator('.col-breadcrumb')).toContainText('Collections')
  await expect(page.locator('.catalogue-grid--trio .product-card')).toHaveCount(5)

  // Clicking a mosaic tile navigates to that category with unique hero image and adaptive sparse layout
  await page.getByRole('link', { name: 'Explore Bridal Lehengas' }).click()
  await expect(page).toHaveURL(/\/collections\/bridal-lehengas$/)
  await expect(page.locator('.col-hero--bridal-lehengas')).toBeVisible()
  await expect(page.locator('.catalogue-single .product-card')).toHaveCount(1)
  await expect(page.locator('.catalogue-companion')).toBeVisible()
  await expect(page.locator('.col-nav-tab.is-active')).toContainText('Bridal Lehengas')

  // Reception Edits shows balanced 2-card pair layout
  await page.getByRole('group', { name: 'Filter by collection' }).getByRole('button', { name: 'Reception Edits' }).click()
  await expect(page).toHaveURL(/\/collections\/reception-edits$/)
  await expect(page.locator('.col-hero--reception-edits')).toBeVisible()
  await expect(page.locator('.catalogue-grid--pair .product-card')).toHaveCount(2)

  // Wedding Couture & Sarees & Occasion Wear render distinct heroes
  await page.goto('/collections/wedding-couture')
  await expect(page.locator('.col-hero--wedding-couture')).toBeVisible()
  await expect(page.locator('.catalogue-single .product-card')).toHaveCount(1)

  await page.goto('/collections/sarees-occasion-wear')
  await expect(page.locator('.col-hero--sarees-occasion-wear')).toBeVisible()
  await expect(page.locator('.catalogue-single .product-card')).toHaveCount(1)

  // Distinct banner images across the 4 category pages
  const covers = []
  for (const slug of ['bridal-lehengas', 'wedding-couture', 'reception-edits', 'sarees-occasion-wear']) {
    await page.goto(`/collections/${slug}`)
    const src = await page.locator('.col-hero__portrait img').evaluate((el) => el.getAttribute('src'))
    covers.push(src)
  }
  expect(new Set(covers).size).toBe(4)

  // Invalid category renders branded recovery state with valid CTAs
  await page.goto('/collections/unknown-edit')
  await expect(page.getByRole('heading', { name: /not here/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /Explore all collections/i })).toHaveAttribute('href', '/collections')
})

test('product cards remove numbering, multi-filter URL state, typo search, quick view and mobile filter drawer work', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/collections')

  // No decorative product numbering or fake badges
  await expect(page.locator('.product-card__index')).toHaveCount(0)
  await expect(page.locator('.product-card__badge')).toHaveCount(0)

  // Desktop multi-select filter persists in URL & across hard refresh, chip removal works
  await page.getByRole('button', { name: /Filters/i }).click()
  const filterPanel = page.getByLabel('Filter options')
  await expect(filterPanel).toBeVisible()
  // Only verified Collection facet exposed — no fabricated Colour / Fabric / Size facets
  await expect(filterPanel.getByRole('button', { name: 'Colour' })).toHaveCount(0)
  await expect(filterPanel.getByRole('button', { name: 'Fabric' })).toHaveCount(0)

  await filterPanel.getByLabel(/Bridal Lehengas/).click()
  await expect(filterPanel.getByLabel(/Bridal Lehengas/)).toBeChecked()
  await filterPanel.getByLabel(/Reception Edits/).click()
  await expect(filterPanel.getByLabel(/Reception Edits/)).toBeChecked()
  await expect(page).toHaveURL(/collection=bridal-lehengas%2Creception-edits|collection=bridal-lehengas,reception-edits/)
  await expect(page.locator('.catalogue-grid .product-card')).toHaveCount(3)

  await page.getByLabel('Sort collection items').selectOption('title-desc')
  const descTitles = await page.locator('.product-card__meta h3').allTextContents()
  expect(descTitles).toEqual([...descTitles].sort((a, b) => b.localeCompare(a)))

  await page.reload()
  await expect(page.locator('.catalogue-grid .product-card')).toHaveCount(3)
  await page.getByRole('button', { name: 'Remove Bridal Lehengas filter' }).click()
  await expect(page.locator('.catalogue-grid .product-card')).toHaveCount(2)

  // Invalid URL query params handled gracefully
  await page.goto('/collections?collection=invalid-cat&sort=bogus')
  await expect(page.locator('.catalogue-grid .product-card')).toHaveCount(5)
  await expect(page.getByLabel('Sort collection items')).toHaveValue('featured')

  // Smart typo-tolerant search
  await page.getByLabel('Search the collection preview').fill('lehanga')
  await page.getByRole('button', { name: 'Search collections' }).click()
  await expect(page.getByRole('heading', { name: 'Ivory Embroidered Lehenga' })).toBeVisible()

  // Quick View dialog: accessible semantics, single-image control hidden, wishlist sync, Escape restores focus
  await page.goto('/collections')
  const qvTrigger = page.getByRole('button', { name: 'Quick view Crimson Bridal Ensemble' })
  await qvTrigger.focus()
  await qvTrigger.click()
  const dialog = page.getByRole('dialog', { name: 'Crimson Bridal Ensemble' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Previous preview image' })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Next preview image' })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Save Crimson Bridal Ensemble to wishlist' }).click()
  await expect(page.getByRole('link', { name: 'Wishlist, 1 saved item' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(qvTrigger).toBeFocused()

  // Mobile staged filter drawer
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/collections')
  await page.getByRole('button', { name: /Filters/i }).click()
  const drawer = page.getByRole('dialog', { name: 'Filter collection designs' })
  await expect(drawer).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('has-modal'))).toBe(true)
  await drawer.getByLabel(/Bridal Lehengas/).click()
  await expect(drawer.getByLabel(/Bridal Lehengas/)).toBeChecked()
  await drawer.getByRole('button', { name: 'Show 1 design' }).click()
  await expect(drawer).toHaveCount(0)
  await expect(page.locator('.catalogue-single .product-card')).toHaveCount(1)
})

test('product detail pages hide single-image controls, rank related items, prefill contact, track recently viewed and restore lightbox focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })

  // Product detail single-image gallery hides prev/next arrows and redundant thumbnails
  await page.goto('/product/rose-gold-occasion-edit')
  await expect(page.locator('.pd-gallery__arrows')).toHaveCount(0)
  await expect(page.locator('.pd-gallery__thumbs')).toHaveCount(0)
  await expect(page.locator('.pd-gallery__count')).toHaveText('01 / 01')

  // Related products prioritize same collection (Blush Reception Ensemble first)
  const firstRelatedTitle = await page.locator('.pd-related-grid .product-card__meta h3').first().textContent()
  expect(firstRelatedTitle?.trim()).toBe('Blush Reception Ensemble')

  // Lightbox focus trap & Escape focus restoration (PLS-023)
  const enlargeBtn = page.getByRole('button', { name: /Enlarge preview for Rose Gold Occasion Edit/i })
  await enlargeBtn.focus()
  await enlargeBtn.click()
  const lightbox = page.getByRole('dialog', { name: 'Lookbook image preview' })
  await expect(lightbox).toBeVisible()
  await expect(lightbox.getByRole('button', { name: 'Close image preview' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(lightbox).toHaveCount(0)
  await expect(enlargeBtn).toBeFocused()

  // Size guidance dialog opens with honest disclosure & closes via Escape
  await page.getByRole('button', { name: /Sizing & customisation/i }).click()
  await page.getByRole('button', { name: /Open size guidance/i }).click()
  const sizeDialog = page.getByRole('dialog', { name: 'Size guidance' })
  await expect(sizeDialog).toBeVisible()
  await expect(sizeDialog).toContainText(/do not display placeholder measurements/i)
  await page.keyboard.press('Escape')
  await expect(sizeDialog).toHaveCount(0)

  // Recently viewed records prior visit & excludes current product
  await page.goto('/product/crimson-bridal-ensemble')
  const recentSection = page.locator('.pd-recent')
  await expect(recentSection).toBeVisible()
  await expect(recentSection.getByRole('heading', { name: 'Rose Gold Occasion Edit' })).toBeVisible()
  await recentSection.getByRole('button', { name: 'Clear history' }).click()
  await expect(recentSection).toHaveCount(0)

  // Product-specific Private Viewing prefills /contact without claiming a booking
  await page.locator('.pd-primary-actions').getByRole('link', { name: /Private viewing/i }).click()
  await expect(page).toHaveURL(/\/contact\?product=crimson-bridal-ensemble$/)
  await expect(page.locator('.contact-product-ref')).toContainText('Crimson Bridal Ensemble')
  await expect(page.getByLabel(/Collection of interest/)).toHaveValue('Bridal Lehengas')
  await expect(page.getByLabel(/A note for the studio/)).toHaveValue(/Crimson Bridal Ensemble/)

  // Invalid ?product= slug safely ignored on /contact
  await page.goto('/contact?product=does-not-exist')
  await expect(page.locator('.contact-product-ref')).toHaveCount(0)

  // Invalid product slug renders branded 404
  await page.goto('/product/unknown-look')
  await expect(page.getByRole('heading', { name: /not in this edit/i })).toBeVisible()
})

test('wishlist handles corrupt/legacy storage, unavailable slugs, undo, multi-select enquiry, private viewing chips and cross-tab sync', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })

  // Corrupt storage recovers gracefully to empty state
  await page.goto('/')
  await page.evaluate(() => window.localStorage.setItem('prem-lehanga-studio-wishlist', '{corrupt json'))
  await page.goto('/wishlist')
  await expect(page.getByRole('heading', { name: /waiting to begin/i })).toBeVisible()

  // Legacy array with duplicates + unknown SKU preserves valid items and surfaces clear action
  await page.evaluate(() => {
    window.localStorage.setItem('prem-lehanga-studio-wishlist', JSON.stringify([
      'crimson-bridal-ensemble',
      'crimson-bridal-ensemble',
      'removed-old-sku',
      'ivory-embroidered-lehenga',
    ]))
  })
  await page.goto('/wishlist')
  await expect(page.locator('.wl-grid .product-card')).toHaveCount(2)
  await expect(page.getByText(/1 saved reference is no longer part of this preview/i)).toBeVisible()
  await page.getByRole('button', { name: 'Clear unavailable' }).click()
  await expect(page.getByText(/no longer part of this preview/i)).toHaveCount(0)
  await expect(page.locator('.wl-grid .product-card')).toHaveCount(2)

  // Undo toast restores removed design
  await page.getByRole('button', { name: 'Remove Crimson Bridal Ensemble from shortlist' }).click()
  await expect(page.locator('.wl-grid .product-card')).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('.wl-grid .product-card')).toHaveCount(2)

  // Filter saved designs by collection
  await page.getByRole('group', { name: 'Filter saved designs by collection' }).getByRole('button', { name: 'Bridal Lehengas' }).click()
  await expect(page.locator('.wl-grid .product-card')).toHaveCount(1)
  await page.getByRole('group', { name: 'Filter saved designs by collection' }).getByRole('button', { name: 'All saved' }).click()
  await expect(page.locator('.wl-grid .product-card')).toHaveCount(2)

  // Multi-product enquiry dialog & Continue to Private Viewing
  await page.getByRole('button', { name: /Prepare enquiry \/ share \(2\)/i }).click()
  const dialog = page.getByRole('dialog', { name: '2 saved designs' })
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.wl-enquiry-dialog__pre')).toContainText('Crimson Bridal Ensemble')
  await expect(dialog.locator('.wl-enquiry-dialog__pre')).toContainText('Ivory Embroidered Lehenga')
  await dialog.getByRole('link', { name: /Continue to private viewing/i }).click()
  await expect(page).toHaveURL(/\/contact\?products=/)
  await expect(page.locator('.contact-ref-chip')).toHaveCount(2)

  // Removing a chip keeps user-entered name while updating prefilled note
  await page.getByLabel('Full name').fill('Meera Kapoor')
  await page.getByRole('button', { name: 'Remove Crimson Bridal Ensemble from enquiry' }).click()
  await expect(page.getByLabel('Full name')).toHaveValue('Meera Kapoor')
  await expect(page.getByLabel(/A note for the studio/)).toHaveValue(/Ivory Embroidered Lehenga/)
  await expect(page.getByLabel(/A note for the studio/)).not.toHaveValue(/Crimson Bridal Ensemble/)

  // Cross-tab storage event sync updates header counter immediately
  await page.evaluate(() => {
    const next = JSON.stringify(['crimson-bridal-ensemble'])
    window.localStorage.setItem('prem-lehanga-studio-wishlist', next)
    window.dispatchEvent(new StorageEvent('storage', { key: 'prem-lehanga-studio-wishlist', newValue: next }))
  })
  await expect(page.getByRole('link', { name: 'Wishlist, 1 saved item' })).toBeVisible()
})

test('lookbook hero, populated media filters, theater modal and editorial lightbox work cleanly', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/lookbook')

  await expect(page.locator('.lb-hero__meta')).toContainText('05 Studio Films')
  await expect(page.locator('.lb-hero__meta')).toContainText('04 Editorial Studies')
  await expect(page.locator('.video-gallery video')).toHaveCount(5)
  await expect(page.locator('.lb-still-card')).toHaveCount(4)

  // Populated-only media filtering
  const filters = page.getByRole('group', { name: 'Filter lookbook media' })
  await filters.getByRole('button', { name: 'Studio films' }).click()
  await expect(page.locator('.video-gallery video')).toHaveCount(5)
  await expect(page.locator('.lb-still-card')).toHaveCount(0)

  await filters.getByRole('button', { name: 'Editorial photography' }).click()
  await expect(page.locator('.video-gallery video')).toHaveCount(0)
  await expect(page.locator('.lb-still-card')).toHaveCount(4)

  await filters.getByRole('button', { name: 'Reception Edits' }).click()
  await expect(page.locator('.video-gallery video')).toHaveCount(1)
  await expect(page.locator('.lb-still-card')).toHaveCount(1)

  await filters.getByRole('button', { name: 'All media' }).click()
  await expect(page.locator('.video-gallery video')).toHaveCount(5)
  await expect(page.locator('.lb-still-card')).toHaveCount(4)

  // Theater modal opens, locks scroll, closes on Escape and restores focus
  const theaterBtn = page.getByRole('button', { name: 'Open theater view for A Study in Crimson' })
  await theaterBtn.focus()
  await theaterBtn.click()
  const theater = page.getByRole('dialog', { name: 'A Study in Crimson' })
  await expect(theater).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.body.classList.contains('has-modal'))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(theater).toHaveCount(0)
  await expect(theaterBtn).toBeFocused()

  // Editorial concept still opens Lightbox with keyboard navigation
  await page.getByRole('button', { name: 'Open editorial still Royal Crimson Study' }).click()
  const lightbox = page.getByRole('dialog', { name: 'Lookbook image preview' })
  await expect(lightbox).toContainText('01 / 04')
  await page.keyboard.press('ArrowRight')
  await expect(lightbox).toContainText('Ivory in Still Light')
  await page.keyboard.press('Escape')
  await expect(lightbox).toHaveCount(0)
})

test('representative desktop and mobile views render cleanly', async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem('prem-intro-seen', '1'))
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  await page.screenshot({ path: '/tmp/prem-lehanga-desktop.png', fullPage: false })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: '/tmp/prem-lehanga-mobile.png', fullPage: false })
})

test('admin panel protects routes, logs in, manages appointments, syncs published products to public storefront, and logs out', async ({ page, request }) => {
  // Unauthenticated access redirects to login and API rejects with 401/503
  await page.goto('/admin/dashboard')
  await expect(page).toHaveURL(/\/admin\/login$/)
  const unauthApi = await request.get('http://127.0.0.1:3001/api/admin/dashboard')
  expect([401, 503]).toContain(unauthApi.status())

  const email = process.env.E2E_ADMIN_EMAIL
  const password = process.env.E2E_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run authenticated admin E2E flow.')

  // Sign in via real login form
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in to Admin' }).click()
  await expect(page).toHaveURL(/\/admin\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Studio Dashboard' })).toBeVisible()

  // Navigate to Products, create & publish a live test product
  const tempSlug = `e2e-sync-${Date.now()}`
  const tempTitle = 'E2E Sync Bridal Study'
  await page.getByRole('link', { name: 'Products', exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/products$/)
  await page.getByRole('button', { name: 'Add product' }).click()
  const dialog = page.getByRole('dialog', { name: 'Create Product' })
  await dialog.getByLabel('Title', { exact: true }).fill(tempTitle)
  await dialog.getByLabel(/URL Slug/).fill(tempSlug)
  await dialog.getByLabel('Status').selectOption('published')
  await dialog.getByLabel('Description', { exact: true }).fill('Temporary verification record created by Playwright E2E.')
  await dialog.getByRole('button', { name: 'Save product' }).click()
  await expect(page.locator('table').getByText(tempTitle)).toBeVisible()

  // Verify public storefront immediately shows the newly published product
  await page.goto(`/product/${tempSlug}`)
  await expect(page.locator('h1')).toContainText(/E2E Sync Bridal/i)

  // Archive the test product and verify it disappears from public storefront
  await page.goto('/admin/products')
  const row = page.locator('tr', { hasText: tempSlug })
  await row.getByRole('button', { name: 'Edit' }).click()
  const editDialog = page.getByRole('dialog', { name: `Edit ${tempSlug}` })
  await editDialog.getByLabel('Status').selectOption('archived')
  await editDialog.getByRole('button', { name: 'Save product' }).click()
  await expect(editDialog).toHaveCount(0)

  await page.goto(`/product/${tempSlug}`)
  await expect(page.getByRole('heading', { name: /not in this edit/i })).toBeVisible()

  // Sign out cleanly & confirm protected route redirects back to login
  await page.goto('/admin/dashboard')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/admin\/login$/)
  await page.goto('/admin/appointments')
  await expect(page).toHaveURL(/\/admin\/login$/)
})

test('FAQ accordion, policy drafts, and footer navigation work cleanly with zero fake contact placeholders', async ({ page }) => {
  await page.goto('/faq')
  await expect(page.getByRole('heading', { name: /frequently asked/i })).toBeVisible()
  await page.getByRole('group', { name: 'Filter questions by category' }).getByRole('button', { name: 'Privacy' }).click()
  await expect(page.locator('.faq-item')).toHaveCount(2)
  await page.getByRole('button', { name: /Does this website use advertising or analytics tracking cookies/i }).click()
  await expect(page.getByText(/No advertising pixels/i)).toBeVisible()

  for (const [path, text] of [
    ['/privacy-policy', /Draft notice/i],
    ['/terms-and-conditions', /Draft notice/i],
    ['/appointment-policy', /Draft notice/i],
  ]) {
    await page.goto(path)
    await expect(page.locator('.policy-draft-banner')).toContainText(text)
  }

  // Footer links resolve cleanly and expose zero empty hrefs or fake tel:/mailto: placeholders
  const footerLinks = await page.locator('footer.site-footer a').evaluateAll((els) => els.map((a) => a.getAttribute('href') || ''))
  expect(footerLinks.length).toBeGreaterThanOrEqual(12)
  expect(footerLinks.every((h) => h.length > 0 && h !== '#')).toBe(true)
  expect(footerLinks.some((h) => h.startsWith('tel:') || h.startsWith('mailto:'))).toBe(false)
})
