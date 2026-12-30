import { generatedImages } from './generatedImages'

/**
 * Category-specific editorial metadata layered onto the core Royal Burgundy × Champagne palette.
 * No fabricated pricing, fabric specs, availability claims, or heritage history.
 */
export const collectionThemes = {
  all: {
    key: 'all',
    kicker: 'PREM LEHANGA STUDIO · COMPLETE PREVIEW',
    eyebrow: 'The Prem archive',
    lead: 'Explore four illustrative bridal and occasion groupings composed for effortless discovery.',
    mosaic: [
      { slug: 'bridal-lehengas', label: 'Bridal Lehengas', ...generatedImages['bridal-lehengas-cover'], alt: 'Deep crimson bridal lehenga beneath a sunlit sandstone archway.' },
      { slug: 'wedding-couture', label: 'Wedding Couture', ...generatedImages['wedding-couture-cover'], alt: 'Ivory and champagne embroidered silk lehenga in a sunlit courtyard.' },
      { slug: 'reception-edits', label: 'Reception Edits', ...generatedImages['reception-edits-cover'], alt: 'Dusty rose reception lehenga in a candlelit twilight gallery.' },
      { slug: 'sarees-occasion-wear', label: 'Sarees & Occasion Wear', ...generatedImages['sarees-occasion-cover'], alt: 'Midnight silk saree edged with antique champagne zari borders.' },
    ],
    disclosure: 'Editorial concept visuals · official photography awaits studio confirmation',
  },
  'bridal-lehengas': {
    key: 'bridal-lehengas',
    eyebrow: 'Signature bridal edit',
    description: 'Deep crimson, wine, and champagne ceremonial silhouettes presented as illustrative starting points for bridal consultations.',
    companionHeading: 'A singular bridal preview.',
    companionCopy: 'Additional bridal silhouettes will be published here once confirmed directly by Prem Lehanga Studio. Reach out for current availability and private viewing times.',
  },
  'wedding-couture': {
    key: 'wedding-couture',
    eyebrow: 'Daylight & ceremony edit',
    description: 'Ivory, champagne, and warm neutral ensembles composed for serene rituals and moments surrounding the vows.',
    companionHeading: 'Quiet elegance, awaiting curation.',
    companionCopy: 'More wedding couture designs will join this edit alongside verified studio photography. Save your preferred silhouette or prepare a viewing note.',
  },
  'reception-edits': {
    key: 'reception-edits',
    eyebrow: 'Evening celebration edit',
    description: 'Blush, rose-gold, and twilight-lit silhouettes imagined for contemporary receptions and after-dark celebrations.',
    companionHeading: 'Composed for the evening.',
    companionCopy: 'Explore both illustrative reception previews side by side and share your preferred palette directly with the studio.',
  },
  'sarees-occasion-wear': {
    key: 'sarees-occasion-wear',
    eyebrow: 'Drapes & occasion edit',
    description: 'Rich textures, dramatic tones, and celebratory draping suited for family occasions and festive gatherings.',
    companionHeading: 'More drapes to follow.',
    companionCopy: 'Verified saree and occasion wear imagery will expand this category as Prem Lehanga Studio confirms its full catalogue.',
  },
}

export function getCollectionTheme(slug) {
  return (slug && collectionThemes[slug]) || collectionThemes.all
}
