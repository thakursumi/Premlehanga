import { generatedImages } from './generatedImages'

export const collections = [
  {
    slug: 'bridal-lehengas',
    title: 'Bridal Lehengas',
    short: 'A first look, imagined in ceremony.',
    variant: 'carmine',
    number: '01',
    ...generatedImages['bridal-lehengas-cover'],
    image: generatedImages['bridal-lehengas-cover'].src,
    imageAlt: 'Editorial concept portrait of a bride in a deep maroon-crimson velvet and silk lehenga with antique gold zardozi embroidery beneath a sunlit sandstone archway.',
    conceptMedia: true,
  },
  {
    slug: 'wedding-couture',
    title: 'Wedding Couture',
    short: 'Dressing for the moments around the vows.',
    variant: 'ivory',
    number: '02',
    ...generatedImages['wedding-couture-cover'],
    image: generatedImages['wedding-couture-cover'].src,
    imageAlt: 'Editorial concept portrait of a bride in an ivory and pale peach-champagne embroidered silk lehenga standing in a sunlit plaster courtyard.',
    conceptMedia: true,
  },
  {
    slug: 'reception-edits',
    title: 'Reception Edits',
    short: 'A softer after-dark point of view.',
    variant: 'rose',
    number: '03',
    ...generatedImages['reception-edits-cover'],
    image: generatedImages['reception-edits-cover'].src,
    imageAlt: 'Editorial concept portrait of a model in a dusty rose and blush-gold embroidered reception lehenga in a candlelit twilight gallery.',
    conceptMedia: true,
  },
  {
    slug: 'sarees-occasion-wear',
    title: 'Sarees & Occasion Wear',
    short: 'An invitation to celebrate, beautifully.',
    variant: 'midnight',
    number: '04',
    ...generatedImages['sarees-occasion-cover'],
    image: generatedImages['sarees-occasion-cover'].src,
    imageAlt: 'Editorial concept portrait of a model in a deep midnight-obsidian and plum handwoven silk saree edged with antique champagne zari borders.',
    conceptMedia: true,
  },
]

export const collectionNote = 'Collection groupings and editorial campaign images are illustrative concepts awaiting Prem Lehanga Studio confirmation — not verified inventory or SKU listings.'
