import assert from 'node:assert/strict'
import test from 'node:test'
import {
  PHONE_PATTERN,
  isValidIsoDate,
  isValidPhoneNumber,
  normalizeEnquiryForm,
  validateEnquiryForm,
} from '../src/utils/validation.js'

const TODAY = '2026-12-30'

test('HTML5 PHONE_PATTERN compiles cleanly with the Unicode sets (v) flag', () => {
  const re = new RegExp(`^(?:${PHONE_PATTERN})$`, 'v')
  assert.equal(re.test('+91 98765 43210'), true)
  assert.equal(re.test('+1 (415) 555-0199'), true)
  assert.equal(re.test('not-a-phone'), false)
  assert.equal(re.test('-------'), false)
  assert.equal(re.test('+91 1234'), false)
})

test('isValidPhoneNumber rejects invalid and accepts international formats', () => {
  const invalid = [
    '',
    '   ',
    'not-a-phone',
    '-------',
    '.......',
    '+++',
    '+91 1234',
    '123456',
    '123+456789',
    '+1 ((415) 555-0199',
    '+1 415) 555-0199',
    '+1234567890123456',
    '98765-43210 ext 12',
  ]
  for (const value of invalid) {
    assert.equal(isValidPhoneNumber(value), false, `expected invalid: ${JSON.stringify(value)}`)
  }

  const valid = [
    '9876543210',
    '+91 98765 43210',
    '  +91  98765-43210  ',
    '+1 (415) 555-0199',
    '+44 (0) 20 7946 0958',
    '0044 20 7946 0958',
    '+971.50.123.4567',
    '022 2266 1234',
    '1234567',
  ]
  for (const value of valid) {
    assert.equal(isValidPhoneNumber(value), true, `expected valid: ${JSON.stringify(value)}`)
  }
})

test('isValidIsoDate validates calendar dates strictly', () => {
  assert.equal(isValidIsoDate('2026-12-30'), true)
  assert.equal(isValidIsoDate('2028-02-29'), true)
  assert.equal(isValidIsoDate('2026-02-29'), false)
  assert.equal(isValidIsoDate('2026-13-01'), false)
  assert.equal(isValidIsoDate('30-12-2026'), false)
  assert.equal(isValidIsoDate(''), false)
})

test('normalizeEnquiryForm trims and collapses internal whitespace while keeping note newlines', () => {
  const result = normalizeEnquiryForm({
    name: '  Asha   Mehta  ',
    phone: '  +91   98765 43210 ',
    date: ' 2030-05-18 ',
    occasion: '  Bridal   Trial  ',
    collection: ' Bridal   Lehengas ',
    note: '  First line\nSecond line  ',
  })
  assert.deepEqual(result, {
    name: 'Asha Mehta',
    phone: '+91 98765 43210',
    date: '2030-05-18',
    occasion: 'Bridal Trial',
    collection: 'Bridal Lehengas',
    note: 'First line\nSecond line',
  })
})

test('validateEnquiryForm rejects whitespace-only name, occasion, bad phone and past date', () => {
  const result = validateEnquiryForm({
    name: '    ',
    phone: 'not-a-phone',
    date: '2026-12-29',
    occasion: '   ',
    collection: '',
    note: '',
  }, TODAY)
  assert.equal(result.isValid, false)
  assert.ok(result.errors.name)
  assert.ok(result.errors.phone)
  assert.ok(result.errors.date)
  assert.ok(result.errors.occasion)
})

test('validateEnquiryForm accepts today and trimmed valid values', () => {
  const result = validateEnquiryForm({
    name: '  Asha Mehta ',
    phone: '  +44 20 7946 0958 ',
    date: TODAY,
    occasion: '  Reception  ',
    collection: '',
    note: '  Evening viewing preferred.  ',
  }, TODAY)
  assert.equal(result.isValid, true)
  assert.deepEqual(result.errors, {})
  assert.equal(result.normalized.name, 'Asha Mehta')
  assert.equal(result.normalized.phone, '+44 20 7946 0958')
  assert.equal(result.normalized.occasion, 'Reception')
  assert.equal(result.normalized.note, 'Evening viewing preferred.')
})
