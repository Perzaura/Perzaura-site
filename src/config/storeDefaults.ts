import {
  BottleFormatConfig,
  Fragrance,
  JournalArticle,
  JournalCategoryConfig,
  OccasionCategory,
  StoreSettings,
  VolumeAvailability
} from '../types';

export const Z19_ALLOWED_REFERENCE_FRAGRANCES = [
  'Bleu de Chanel Eau de Toilette',
  'Bleu de Chanel Eau de Parfum',
  'Bleu de Chanel Parfum'
] as const;

export function createDefaultSizeAvailability(): VolumeAvailability {
  return {
    '10ml': { status: 'in_stock', quantity: 20, lowStockThreshold: 5 },
    '30ml': { status: 'in_stock', quantity: 30, lowStockThreshold: 5 },
    '50ml': { status: 'in_stock', quantity: 15, lowStockThreshold: 3 }
  };
}

export const FRAGRANCES: Fragrance[] = [
  {
    id: 'z10',
    editionNumber: 'Z10',
    brand: 'Creed',
    name: 'Creed Aventus - Absolute',
    referenceFragrance: 'Creed Aventus Absolu',
    profile: 'Signature Executive Extrait',
    inspiredBy: 'Creed Aventus - Absolute',
    batch: 'Z10',
    gender: 'Male',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2200, '30ml': 5000, '50ml': 7200 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_obsidian_oud_1786172121355.jpg',
    galleryImages: ['/images/bottle_obsidian_oud_1786172121355.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['office', 'evening', 'signature'],
    description:
      'Edition Z10 — Inspired by Creed Aventus - Absolute. Poured as a concentrated Extrait de Parfum using fine perfume oils imported from Germany for commanding all-day poise in Sri Lanka.',
    isBestSeller: true,
    bestSellerOrder: 1,
    isInactive: false,
    sortOrder: 1,
    tags: ['Male', 'Best Seller', 'Evening']
  },
  {
    id: 'z11',
    editionNumber: 'Z11',
    brand: 'Azzaro',
    name: 'Azzarro Most Wanted (New)',
    referenceFragrance: 'Azzaro The Most Wanted',
    profile: 'Evening Statement Extrait',
    inspiredBy: 'Azzarro Most Wanted (New)',
    batch: 'Z11',
    gender: 'Male',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_obsidian_oud_1786172121355.jpg',
    galleryImages: ['/images/bottle_obsidian_oud_1786172121355.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['evening', 'date-night'],
    description:
      'Edition Z11 — Inspired by Azzarro Most Wanted (New). Crafted as an Extrait de Parfum with imported German perfume oils tuned for warm Sri Lankan evenings.',
    isBestSeller: true,
    bestSellerOrder: 2,
    isInactive: false,
    sortOrder: 2,
    tags: ['Male', 'Evening']
  },
  {
    id: 'z12',
    editionNumber: 'Z12',
    brand: 'Carolina Herrera',
    name: 'Carolina Good girl',
    referenceFragrance: 'Carolina Herrera Good Girl',
    profile: 'Modern Feminine Extrait',
    inspiredBy: 'Carolina Good girl',
    batch: 'Z12',
    gender: 'Feminine',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_nocturnal_rose_1786172160372.jpg',
    galleryImages: ['/images/bottle_nocturnal_rose_1786172160372.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['evening', 'date-night', 'signature'],
    description:
      'Edition Z12 — Inspired by Carolina Good girl. An Extrait de Parfum composed with fine German perfume oils for poised evening presence.',
    isBestSeller: true,
    bestSellerOrder: 3,
    isInactive: false,
    sortOrder: 3,
    tags: ['Feminine', 'Evening']
  },
  {
    id: 'z13',
    editionNumber: 'Z13',
    brand: 'Dior',
    name: 'Dior Feranheit',
    referenceFragrance: 'Dior Fahrenheit',
    profile: 'Heritage Classic Extrait',
    inspiredBy: 'Dior Feranheit',
    batch: 'Z13',
    gender: 'Male',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 3000, '50ml': 4000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_obsidian_oud_1786172121355.jpg',
    galleryImages: ['/images/bottle_obsidian_oud_1786172121355.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['daytime', 'office'],
    description:
      'Edition Z13 — Inspired by Dior Feranheit. High-concentration Extrait de Parfum using German perfume oils for enduring architectural character.',
    isBestSeller: false,
    bestSellerOrder: 4,
    isInactive: false,
    sortOrder: 4,
    tags: ['Male', 'Classic']
  },
  {
    id: 'z14',
    editionNumber: 'Z14',
    brand: 'Parfums de Marly',
    name: 'Parfums de Marly Althaïr',
    referenceFragrance: 'Parfums de Marly Althaïr',
    profile: 'Velvet Reserve Extrait',
    inspiredBy: 'Parfums de Marly Althaïr',
    batch: 'Z14',
    gender: 'Male',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_solar_nectar_1786172139078.jpg',
    galleryImages: ['/images/bottle_solar_nectar_1786172139078.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['evening', 'signature'],
    description:
      'Edition Z14 — Inspired by Parfums de Marly Althaïr. Poured in Extrait de Parfum strength using imported German perfume oils for lingering evening warmth.',
    isBestSeller: false,
    bestSellerOrder: 5,
    isInactive: false,
    sortOrder: 5,
    tags: ['Male', 'Evening']
  },
  {
    id: 'z15',
    editionNumber: 'Z15',
    brand: 'Parfums de Marly',
    name: 'Parfums de Marly Delina',
    referenceFragrance: 'Parfums de Marly Delina',
    profile: 'Luminous Couture Extrait',
    inspiredBy: 'Parfums de Marly Delina',
    batch: 'Z15',
    gender: 'Feminine',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_nocturnal_rose_1786172160372.jpg',
    galleryImages: ['/images/bottle_nocturnal_rose_1786172160372.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['daytime', 'date-night', 'signature'],
    description:
      'Edition Z15 — Inspired by Parfums de Marly Delina. Formulated as an Extrait de Parfum with imported German oils for graceful tropical daytime and reception wear.',
    isBestSeller: true,
    bestSellerOrder: 4,
    isInactive: false,
    sortOrder: 6,
    tags: ['Feminine', 'Daytime']
  },
  {
    id: 'z16',
    editionNumber: 'Z16',
    brand: 'Bvlgari',
    name: 'Bvlgari Tygar',
    referenceFragrance: 'Bvlgari Le Gemme Tygar',
    profile: 'Refined Daytime Extrait',
    inspiredBy: 'Bvlgari Tygar',
    batch: 'Z16',
    gender: 'Male',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_solar_nectar_1786172139078.jpg',
    galleryImages: ['/images/bottle_solar_nectar_1786172139078.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['daytime', 'office', 'signature'],
    description:
      'Edition Z16 — Inspired by Bvlgari Tygar. Concentrated Extrait de Parfum crafted from fine German perfume oils for crisp projection from morning to evening.',
    isBestSeller: true,
    bestSellerOrder: 5,
    isInactive: false,
    sortOrder: 7,
    tags: ['Male', 'Office', 'Daytime']
  },
  {
    id: 'z17',
    editionNumber: 'Z17',
    brand: 'Maison Martin Margiela',
    name: 'Maison Martin Margiela Fireplace',
    referenceFragrance: 'Maison Margiela By the Fireplace',
    profile: 'Atmospheric Unisex Extrait',
    inspiredBy: 'Maison Martin Margiela Fireplace',
    batch: 'Z17',
    gender: 'Unisex',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/raw_ingredients_oud_1786172180172.jpg',
    galleryImages: ['/images/raw_ingredients_oud_1786172180172.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['evening', 'date-night'],
    description:
      'Edition Z17 — Inspired by Maison Martin Margiela Fireplace. Unisex Extrait de Parfum poured with German perfume oils for intimate evenings and air-conditioned retreats.',
    isBestSeller: false,
    bestSellerOrder: 8,
    isInactive: false,
    sortOrder: 8,
    tags: ['Unisex', 'Evening']
  },
  {
    id: 'z18',
    editionNumber: 'Z18',
    brand: 'Creed',
    name: 'Creed Carmina',
    referenceFragrance: 'Creed Carmina',
    profile: 'Bespoke Evening Extrait',
    inspiredBy: 'Creed Carmina',
    batch: 'Z18',
    gender: 'Feminine',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_nocturnal_rose_1786172160372.jpg',
    galleryImages: ['/images/bottle_nocturnal_rose_1786172160372.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['evening', 'date-night'],
    description:
      'Edition Z18 — Inspired by Creed Carmina. Rich Extrait de Parfum compounded with imported German oils for poised black-tie occasions.',
    isBestSeller: false,
    bestSellerOrder: 9,
    isInactive: false,
    sortOrder: 9,
    tags: ['Feminine', 'Evening']
  },
  {
    id: 'z19',
    editionNumber: 'Z19',
    brand: 'Chanel',
    name: 'Chanel Blue De Chanel',
    referenceFragrance: 'Bleu de Chanel Eau de Parfum',
    profile: 'All-Occasion Tailored Extrait',
    inspiredBy: 'Chanel Blue De Chanel',
    batch: 'Z19',
    gender: 'Male',
    concentration: 'Extrait de Parfum',
    prices: { '10ml': 2000, '30ml': 4200, '50ml': 6000 },
    stock: { '10ml': 20, '30ml': 30, '50ml': 15 },
    sizeAvailability: createDefaultSizeAvailability(),
    image: '/images/bottle_30ml_signature.jpg',
    galleryImages: ['/images/bottle_30ml_signature.jpg'],
    accentColor: '#C5A059',
    bgGlow: 'rgba(197, 160, 89, 0.12)',
    notes: { top: [], heart: [], base: [], published: false },
    occasionIds: ['office', 'daytime', 'signature'],
    description:
      'Edition Z19 — Inspired by Chanel Blue De Chanel. Effortlessly versatile Extrait de Parfum formulated with imported German perfume oils for Sri Lankan boardrooms and evenings alike.',
    isBestSeller: true,
    bestSellerOrder: 6,
    isInactive: false,
    sortOrder: 10,
    tags: ['Male', 'Office', 'Signature']
  }
];

export const DEFAULT_BOTTLE_FORMATS: BottleFormatConfig[] = [
  {
    id: '10ml',
    sizeLabel: '10 ml',
    formatName: 'Pocket',
    badge: 'Try a new aura',
    startingPriceLabel: 'From Rs. 2,000',
    spraysEstimate: 'More than 150 sprays',
    bottleImage: '/images/bottle_10ml_pocket.jpg',
    cinematicTitle: 'Discovery & Carry Flacon',
    criticRating: 9.2,
    sensoryMoodProse:
      'Designed for effortless pocket carry and midday refreshment across Colombo commutes or weekend escapes, giving you generous time to experience an Extrait de Parfum on skin before choosing a larger flacon.',
    bottleCraftNotes:
      'Heavy-walled clear architectural glass finished with a precision black cap and minimal serif label.',
    atomizerMistSpec: 'Fine pressurized micro-mist plume calibrated for clean pulse-point application.',
    flaconWeightSpec: 'Approx. 48g pocket glass • Travel cabin ready',
    occasionPairing: 'Office carry, gym kit, dinner transitions, and fragrance testing',
    travelSuitability: 'Flight-safe & humid climate seal',
    collectorQuote: 'Ideal for testing a new Z Edition for three full weeks before upgrading to 50 ml.',
    collectorAttribution: 'PERZAURA Studio Curators • Colombo',
    isActive: true,
    displayOrder: 1
  },
  {
    id: '30ml',
    sizeLabel: '30 ml',
    formatName: 'Signature',
    badge: 'Everyday signature wear',
    startingPriceLabel: 'From Rs. 3,000',
    spraysEstimate: 'More than 300 sprays',
    bottleImage: '/images/bottle_30ml_signature.jpg',
    cinematicTitle: 'Daily Ritual Flacon',
    criticRating: 9.6,
    sensoryMoodProse:
      'Balanced in the hand and generous on the dresser—the 30 ml Signature bottle delivers months of confident daily wear with Extrait de Parfum longevity that stays composed through tropical afternoons and air-conditioned offices.',
    bottleCraftNotes:
      'Thick-base square clear glass flacon crowned with a weighted matte obsidian collar and gold atomizer.',
    atomizerMistSpec: 'Wide satin dispersion cone for even collarbone and collar projection.',
    flaconWeightSpec: 'Approx. 135g solid glass flacon',
    occasionPairing: 'Daily executive wear, evening dinners, and curated rotation',
    travelSuitability: 'Hand-luggage compliant & compact desk footprint',
    collectorQuote: 'The most balanced daily size in the Z Collection—compact yet commanding.',
    collectorAttribution: 'PERZAURA Collector Circle • Kandy',
    isActive: true,
    displayOrder: 2
  },
  {
    id: '50ml',
    sizeLabel: '50 ml',
    formatName: 'Grand',
    badge: 'For making it your signature',
    startingPriceLabel: 'From Rs. 4,000',
    spraysEstimate: 'More than 500 sprays',
    bottleImage: '/images/bottle_50ml_grand.jpg',
    cinematicTitle: 'Statement Reserve Flacon',
    criticRating: 9.8,
    sensoryMoodProse:
      'For the edition you reach for instinctively. The 50 ml Grand Reserve anchors your dressing table with substantial crystal-clear glass walls and delivers maximum value per millilitre for committed daily signature wear.',
    bottleCraftNotes:
      'Monumental clear crystal-base glass silhouette with heavy magnetic obsidian cap and gold plaque detailing.',
    atomizerMistSpec: 'High-volume luxury mist valve for seamless single-press aura diffusion.',
    flaconWeightSpec: 'Approx. 240g heavyweight display glass',
    occasionPairing: 'Your primary signature scent, weddings, and milestone gifting',
    travelSuitability: 'Countertop display centerpiece with leak-resistant crimped collar',
    collectorQuote: 'Unmatched oil concentration longevity wrapped in understated Sri Lankan luxury.',
    collectorAttribution: 'PERZAURA Collector Circle • Galle',
    isActive: true,
    displayOrder: 3
  }
];

export const DEFAULT_OCCASION_CATEGORIES: OccasionCategory[] = [
  {
    id: 'daytime',
    slug: 'daytime-warm-weather',
    title: 'Daytime & Warm Weather',
    subtitle: 'Composed Clarity for Tropical Light',
    description:
      'Editions crafted to stay crisp, airy, and polished under Sri Lankan sun and coastal humidity.',
    productIds: ['z16', 'z19', 'z15', 'z13'],
    displayOrder: 1,
    isActive: true
  },
  {
    id: 'evening',
    slug: 'evening-after-hours',
    title: 'Evening & After Hours',
    subtitle: 'Commanding Projection After Dusk',
    description:
      'Rich, concentrated Extrait de Parfum creations built for receptions, dinners, and late nights.',
    productIds: ['z10', 'z11', 'z12', 'z14', 'z17', 'z18'],
    displayOrder: 2,
    isActive: true
  },
  {
    id: 'office',
    slug: 'office-boardroom',
    title: 'Office & Boardroom',
    subtitle: 'Tailored Presence in Air-Conditioned Spaces',
    description:
      'Focused, confident trails engineered to command respect in formal meetings without overwhelming.',
    productIds: ['z10', 'z19', 'z16', 'z13'],
    displayOrder: 3,
    isActive: true
  },
  {
    id: 'date-night',
    slug: 'intimate-date-night',
    title: 'Date Night & Special Occasions',
    subtitle: 'Close-Range Magnetism',
    description:
      'Memorable signatures designed for inviting skin-scent allure across evening gatherings.',
    productIds: ['z11', 'z12', 'z15', 'z17', 'z18'],
    displayOrder: 4,
    isActive: true
  },
  {
    id: 'signature',
    slug: 'all-year-signature',
    title: 'Everyday Signatures',
    subtitle: 'Versatile Wardrobe Cornerstones',
    description:
      'Reliable multi-setting Extraits chosen most frequently by collectors across Sri Lanka.',
    productIds: ['z10', 'z19', 'z12', 'z15', 'z16', 'z14'],
    displayOrder: 5,
    isActive: true
  }
];

export const DEFAULT_JOURNAL_CATEGORIES: JournalCategoryConfig[] = [
  { id: 'cat-journal', name: 'Fragrance Journal', slug: 'fragrance-journal', visible: true, order: 1 },
  { id: 'cat-craft', name: 'Extrait Craft', slug: 'extrait-craft', visible: true, order: 2 },
  { id: 'cat-climate', name: 'Tropical Climate Guide', slug: 'tropical-climate-guide', visible: true, order: 3 },
  { id: 'cat-rituals', name: 'Wearing Rituals', slug: 'wearing-rituals', visible: true, order: 4 }
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 'store',
  whatsappNumber: '94785791791',
  whatsappDisplay: '078 579 1791',
  careHoursLabel: '24/7',
  responseSlaLabel: 'We aim to reply within 30 minutes.',
  colomboFeeLKR: 350,
  colomboTimeline: '1–2 working days',
  colomboSuburbsFeeLKR: 425,
  colomboSuburbsTimeline: '1–2 working days',
  islandwideFeeLKR: 500,
  islandwideTimeline: '2–4 working days',
  codMaxSubtotalLKR: 2500,
  codEnabled: true,
  bankTransferEnabled: true,
  conciergeVisible: true,
  homepageConfig: {
    heroTitle: 'THE Z COLLECTION',
    heroTagline: 'Your Aura Precedes You.',
    heroSubtitle:
      'Concentrated Extrait de Parfum crafted with fine perfume oils imported from Germany—tailored for composed all-day wear in Sri Lanka.',
    heroImage: '/images/perzaura_hero_bg_1786172102883.jpg',
    brandStatementLead: 'Quiet Luxury. Lasting Concentration.',
    brandStatementBody:
      'Every Z Collection bottle is compounded with imported German perfume oils in high-longevity Extrait de Parfum strength, poured into minimalist clear architectural glass in 10 ml, 30 ml, and 50 ml formats.',
    discoverySetTitle: 'Explore 10 ml Pocket Editions',
    discoverySetSubtitle: 'Experience any Z10–Z19 Extrait de Parfum from Rs. 2,000 before choosing your 50 ml Reserve.',
    featuredFragranceIds: ['z10', 'z11', 'z12', 'z15', 'z16', 'z19']
  },
  aboutConfig: {
    badgeText: 'PERZAURA Sri Lanka',
    heroHeading: 'Composed Luxury, Crafted for Lasting Memory.',
    tagline: 'Your Aura Precedes You.',
    storyParagraph1:
      'PERZAURA was founded in Sri Lanka with a singular conviction: exceptional fragrance should feel calm, enduring, and honest. Rather than fleeting body mists or diluted sprays, we bottle pure Extrait de Parfum crafted with fine perfume oils imported from Germany.',
    storyParagraph2:
      'Each edition in the Z10–Z19 Collection is evaluated in real tropical warmth and air-conditioned spaces across Colombo, Kandy, and Galle before release—ensuring graceful projection from morning boardrooms to evening receptions.',
    principle1Title: 'German Perfume Oils',
    principle1Desc:
      'Compounded with fine imported German perfume oils selected for clarity, balance, and 8+ hours of skin longevity.',
    principle2Title: 'Three Measured Formats',
    principle2Desc:
      'Choose 10 ml Pocket (>150 sprays), 30 ml Signature (>300 sprays), or 50 ml Grand (>500 sprays) in clear heavy-base glass flacons.',
    principle3Title: 'Human WhatsApp Concierge',
    principle3Desc:
      'No stored customer addresses or intrusive tracking—every order is confirmed personally on WhatsApp at 078 579 1791.'
  },
  exchangePolicySummary:
    'Due to hygiene and fragrance integrity, opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days.',
  exchangePolicyFull:
    'Due to hygiene and fragrance integrity, opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days of delivery. Contact PERZAURA Client Care via WhatsApp (078 579 1791) with your sealed package photo.',
  footerDescription:
    'Modern Sri Lankan Extrait de Parfum house crafting the Z10–Z19 Collection with fine perfume oils imported from Germany.',
  customFilters: ['Best Seller', 'Evening', 'Daytime', 'Office', 'Classic', 'Signature'],
  journalCategories: DEFAULT_JOURNAL_CATEGORIES,
  bottleFormats: DEFAULT_BOTTLE_FORMATS,
  occasionCategories: DEFAULT_OCCASION_CATEGORIES
};

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    id: 'art-extrait-longevity',
    title: 'Why Extrait de Parfum Outlasts Tropical Humidity in Sri Lanka',
    slug: 'why-extrait-de-parfum-outlasts-tropical-humidity',
    category: 'Extrait Craft',
    readTime: '4 min read',
    excerpt:
      'Understanding oil concentration, pulse-point warmth, and why German perfume oils hold steady through Colombo heat and air-conditioned evenings.',
    image: '/images/raw_ingredients_oud_1786172180172.jpg',
    coverImageAlt: 'PERZAURA Extrait de Parfum bottle and raw essence study',
    coverMediaType: 'image',
    date: 'February 14, 2026',
    author: 'PERZAURA Editorial',
    pullQuote:
      'True elegance is not loudness in the first five minutes—it is composure in the eighth hour.',
    contentParagraphs: [
      'High humidity accelerates the evaporation of conventional alcohol-heavy fragrances. Without a dense perfume oil backbone, top impressions disappear before you reach your first meeting.',
      'By formulating the Z Collection (Z10–Z19) at Extrait de Parfum strength using fine perfume oils imported from Germany, each spray settles closer to skin warmth and unfurls gradually across eight hours and beyond.',
      'For balanced projection in warm Sri Lankan weather, two sprays on moisturized wrists or behind the ears outperform heavy overspraying—letting your aura precede you calmly.'
    ],
    blocks: [
      {
        id: 'b-1',
        type: 'paragraph',
        content:
          'High humidity accelerates the evaporation of conventional alcohol-heavy fragrances. Without a dense perfume oil backbone, top impressions disappear before you reach your first meeting.'
      },
      {
        id: 'b-2',
        type: 'heading',
        level: 2,
        content: 'German Perfume Oils & Balanced Diffusion'
      },
      {
        id: 'b-3',
        type: 'paragraph',
        content:
          'By formulating the Z Collection (Z10–Z19) at Extrait de Parfum strength using fine perfume oils imported from Germany, each spray settles closer to skin warmth and unfurls gradually across eight hours and beyond.'
      },
      {
        id: 'b-4',
        type: 'quote',
        content:
          'True elegance is not loudness in the first five minutes—it is composure in the eighth hour.',
        citation: 'PERZAURA Atelier Manifesto'
      }
    ],
    tags: ['Extrait de Parfum', 'Sri Lanka', 'Longevity'],
    status: 'published',
    isPublished: true,
    relatedFragranceIds: ['z10', 'z16', 'z19'],
    seoTitle: 'Why Extrait de Parfum Outlasts Tropical Humidity | PERZAURA Journal',
    seoDescription:
      'Discover how PERZAURA Extrait de Parfum crafted with German perfume oils maintains composed 8+ hour longevity in Sri Lanka.'
  },
  {
    id: 'art-choosing-bottle-size',
    title: 'Choosing Between 10 ml Pocket, 30 ml Signature, and 50 ml Grand Flacons',
    slug: 'choosing-10ml-30ml-50ml-bottle-sizes',
    category: 'Wearing Rituals',
    readTime: '3 min read',
    excerpt:
      'A practical spray-count and wardrobe guide to selecting the right clear-glass PERZAURA flacon for discovery, travel, or daily signature wear.',
    image: '/images/bottle_50ml_grand.jpg',
    coverImageAlt: 'PERZAURA clear architectural glass perfume flacon',
    coverMediaType: 'image',
    date: 'February 02, 2026',
    author: 'PERZAURA Editorial',
    pullQuote:
      'Build a wardrobe with precision: explore with 10 ml, wear daily with 30 ml, and commit with 50 ml.',
    contentParagraphs: [
      'At PERZAURA, we deliberately offer three purposeful bottle sizes across Z10–Z19. Each tier serves a distinct rhythm in your fragrance wardrobe.',
      'The 10 ml Pocket flacon delivers over 150 sprays—starting from Rs. 2,000, making it ideal for trying a new scent over several weeks and qualifying for Cash on Delivery within Sri Lanka.',
      'For committed everyday wear, the 30 ml Signature (>300 sprays) and 50 ml Grand (>500 sprays) flacons offer substantial heavy-base glass weight and enduring value.'
    ],
    blocks: [
      {
        id: 'bs-1',
        type: 'paragraph',
        content:
          'At PERZAURA, we deliberately offer three purposeful bottle sizes across Z10–Z19. Each tier serves a distinct rhythm in your fragrance wardrobe.'
      },
      {
        id: 'bs-2',
        type: 'list',
        listStyle: 'unordered',
        items: [
          '**10 ml — Pocket**: Over 150 sprays. Ideal for sampling, travel carry, and Cash on Delivery trials.',
          '**30 ml — Signature**: Over 300 sprays. Our signature daily-wear balance for desk or vanity.',
          '**50 ml — Grand**: Over 500 sprays. Maximum value per millilitre for your primary signature edition.'
        ]
      }
    ],
    tags: ['Bottle Guide', '10ml', '30ml', '50ml'],
    status: 'published',
    isPublished: true,
    relatedFragranceIds: ['z12', 'z15', 'z19'],
    seoTitle: '10 ml vs 30 ml vs 50 ml Perfume Bottle Guide | PERZAURA',
    seoDescription:
      'Compare PERZAURA 10 ml Pocket, 30 ml Signature, and 50 ml Grand clear glass flacons by spray count and lifestyle fit.'
  }
];
