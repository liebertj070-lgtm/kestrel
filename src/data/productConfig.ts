import sageImg from '../assets/images/kestrel_sage_studio_1797626242345.jpg';
import obsidianImg from '../assets/images/kestrel_obsidian_studio_1797626238955.jpg';
import glacierImg from '../assets/images/kestrel_glacier_studio_1797626240190.jpg';
import bronzeImg from '../assets/images/kestrel_bronze_studio_1797626240927.jpg';
import alpineShowcaseImg from '../assets/images/kestrel_showcase_alpine_1797626241472.jpg';
import craftMacroImg from '../assets/images/kestrel_craft_macro_1797626240638.jpg';
import roadWalkerBaseImg from '../assets/images/road_walker_base_1797627545010.jpg';
import roadWalkerSageImg from '../assets/images/road_walker_sage_1797627561152.jpg';
import roadWalkerObsidianImg from '../assets/images/road_walker_obsidian_1797627562147.jpg';
import roadWalkerGlacierImg from '../assets/images/road_walker_glacier_1797627562963.jpg';
import roadWalkerBronzeImg from '../assets/images/road_walker_bronze_1797627562164.jpg';

export type FinishId = 'sage' | 'obsidian' | 'glacier' | 'bronze';
export type CushionId = 'lambskin' | 'alcantara' | 'merino';
export type EditionId = 'standard' | 'studio' | 'field';

export interface FinishMeta {
  id: FinishId;
  name: string;
  shortName: string;
  swatch: string;
  accent: string;
  accentHover: string;
  shellSpec: string;
  earcupNote: string;
  image: string;
  roadWalkerImage: string;
  alt: string;
  priceDelta: number;
  inStock: boolean;
}

export interface CushionOption {
  id: CushionId;
  name: string;
  detail: string;
  weightDeltaG: number;
  priceDelta: number;
  isolationNote: string;
}

export interface EditionOption {
  id: EditionId;
  name: string;
  price: number;
  includes: string;
  weightDeltaG: number;
  warranty: string;
}

export interface ProductConfig {
  finish: FinishId;
  cushion: CushionId;
  edition: EditionId;
}

export interface BagItem {
  id: string;
  finish: FinishId;
  cushion: CushionId;
  edition: EditionId;
  unitPrice: number;
  qty: number;
}

export const DEFAULT_CONFIG: ProductConfig = {
  finish: 'sage',
  cushion: 'lambskin',
  edition: 'standard',
};

export const FINISH_ORDER: FinishId[] = ['sage', 'obsidian', 'glacier', 'bronze'];

export const FINISH_META: Record<FinishId, FinishMeta> = {
  sage: {
    id: 'sage',
    name: 'Alpine Sage',
    shortName: 'Sage',
    swatch: '#4C6450',
    accent: '#3D5740',
    accentHover: '#314734',
    shellSpec: 'Bead-blasted anodized aluminum',
    earcupNote: 'Charcoal lambskin paired with brushed steel yoke',
    image: sageImg,
    roadWalkerImage: roadWalkerSageImg,
    alt: 'Kestrel H1 wireless headphones in matte Alpine Sage anodized aluminum',
    priceDelta: 0,
    inStock: true,
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Black',
    shortName: 'Obsidian',
    swatch: '#202422',
    accent: '#2B322F',
    accentHover: '#1E2421',
    shellSpec: 'PVD matte black anodized aluminum',
    earcupNote: 'Deep slate leather paired with gunmetal hinges',
    image: obsidianImg,
    roadWalkerImage: roadWalkerObsidianImg,
    alt: 'Kestrel H1 wireless headphones in matte Obsidian Black PVD aluminum',
    priceDelta: 0,
    inStock: true,
  },
  glacier: {
    id: 'glacier',
    name: 'Glacier Silver',
    shortName: 'Glacier',
    swatch: '#BFC6C3',
    accent: '#54615B',
    accentHover: '#434E49',
    shellSpec: 'Raw radial-brushed machined aluminum',
    earcupNote: 'Frost woven fabric with satin stainless yoke',
    image: glacierImg,
    roadWalkerImage: roadWalkerGlacierImg,
    alt: 'Kestrel H1 wireless headphones in raw brushed Glacier Silver aluminum',
    priceDelta: 10,
    inStock: true,
  },
  bronze: {
    id: 'bronze',
    name: 'Timber Bronze',
    shortName: 'Bronze',
    swatch: '#866852',
    accent: '#6E533F',
    accentHover: '#594232',
    shellSpec: 'Warm brushed champagne-bronze alloy',
    earcupNote: 'Espresso leather with satin brass hinge rings',
    image: bronzeImg,
    roadWalkerImage: roadWalkerBronzeImg,
    alt: 'Kestrel H1 wireless headphones in brushed Timber Bronze aluminum',
    priceDelta: 20,
    inStock: true,
  },
};

export const CUSHION_OPTIONS: CushionOption[] = [
  {
    id: 'lambskin',
    name: 'Lambskin',
    detail: 'Passive seal · Memory core',
    weightDeltaG: 0,
    priceDelta: 0,
    isolationNote: '-44 dB hybrid ANC',
  },
  {
    id: 'alcantara',
    name: 'Alcantara',
    detail: 'Breathable · Studio neutral',
    weightDeltaG: -8,
    priceDelta: 30,
    isolationNote: '-41 dB hybrid ANC',
  },
  {
    id: 'merino',
    name: 'Acoustic Merino',
    detail: 'Ultra-soft · Long-haul travel',
    weightDeltaG: -12,
    priceDelta: 20,
    isolationNote: '-40 dB hybrid ANC',
  },
];

export const EDITION_OPTIONS: EditionOption[] = [
  {
    id: 'standard',
    name: 'Standard',
    price: 349,
    includes: 'Hard felt case, USB-C braided cable, 3.5 mm analog lead',
    weightDeltaG: 0,
    warranty: '2-year coverage',
  },
  {
    id: 'studio',
    name: 'Studio Kit',
    price: 399,
    includes: 'Standard kit plus balanced 4.4 mm cable & USB-C lossless DAC',
    weightDeltaG: 0,
    warranty: '3-year coverage',
  },
  {
    id: 'field',
    name: 'Field Kit',
    price: 429,
    includes: 'Weather-sealed hardshell case & spare acoustic merino cushions',
    weightDeltaG: 0,
    warranty: '3-year accidental',
  },
];

export const MEDIA_ASSETS = {
  alpineShowcase: alpineShowcaseImg,
  craftMacro: craftMacroImg,
  roadWalkerBase: roadWalkerBaseImg,
};

export const SHOWCASE_STAGES = [
  {
    id: 'alpine',
    src: alpineShowcaseImg,
    alt: 'Kestrel H1 headphones resting on a dark granite boulder overlooking a misty alpine ridge at dawn',
    title: 'Field-Tested Quiet',
    sub: 'IPX4 weather-sealed shell built for cold ridges and daily transit.',
    objectPosition: 'center center',
    frameClass: 'showcase-frame-alpine',
  },
  {
    id: 'crown',
    src: craftMacroImg,
    alt: 'Macro view of the machined aluminum hinge, knurled stainless steel volume crown, and stitched lambskin cushion',
    title: 'Knurled Control Crown',
    sub: 'Zero-latency stainless rotary dial tuned for gloved precision.',
    objectPosition: 'center center',
    frameClass: 'showcase-frame-macro',
  },
  {
    id: 'obsidian',
    src: obsidianImg,
    alt: 'Kestrel H1 headphones in matte Obsidian Black anodized aluminum',
    title: 'Obsidian PVD Finish',
    sub: 'Scratch-resistant vapor-deposited coat with low-glare studio sheen.',
    objectPosition: 'center center',
    frameClass: 'showcase-frame-studio',
  },
  {
    id: 'glacier',
    src: glacierImg,
    alt: 'Kestrel H1 headphones in radial-brushed Glacier Silver aluminum',
    title: 'Radial-Brushed Alloy',
    sub: 'CNC-milled 6061 aluminum cups balanced to 262 grams.',
    objectPosition: 'center center',
    frameClass: 'showcase-frame-studio',
  },
];

export function calculateConfigPrice(config: ProductConfig): number {
  const finish = FINISH_META[config.finish];
  const cushion =
    CUSHION_OPTIONS.find((c) => c.id === config.cushion) ?? CUSHION_OPTIONS[0];
  const edition =
    EDITION_OPTIONS.find((e) => e.id === config.edition) ?? EDITION_OPTIONS[0];
  return edition.price + finish.priceDelta + cushion.priceDelta;
}

export function calculateConfigWeight(config: ProductConfig): number {
  const cushion =
    CUSHION_OPTIONS.find((c) => c.id === config.cushion) ?? CUSHION_OPTIONS[0];
  return 262 + cushion.weightDeltaG;
}

export function buildConfigKey(config: ProductConfig): string {
  return `${config.finish}::${config.cushion}::${config.edition}`;
}
