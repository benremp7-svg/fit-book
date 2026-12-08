export type Category = 'top' | 'bottom' | 'shoe' | 'acc';

export type TopKind =
  | 'hoodie' | 'waffle' | 'zip' | 'sherpa' | 'crew' | 'mock' | 'qzip' | 'sweater'
  | 'tee' | 'polo' | 'ls' | 'henley' | 'rugby' | 'flannel' | 'denimjkt' | 'leather'
  | 'puffer' | 'wind'
  | 'oxford' | 'cordshirt' | 'cardigan' | 'knitpolo' | 'fairisle' | 'halfzip' | 'snap'
  | 'vest' | 'puffvest' | 'coach' | 'rain' | 'field' | 'quilted';
export type BottomKind =
  | 'sweat' | 'wide' | 'jogger' | 'jean' | 'twill' | 'chino' | 'trouser' | 'cargo' | 'cord'
  | 'track' | 'nylon' | 'tech';
export type ShoeKind = 'af1' | 'samba' | 'runner' | 'golf';
export type AccKind = 'cap' | 'beanie' | 'bag' | 'socks' | 'bucket' | 'gaiter' | 'crossbody';
export type DrawKind = TopKind | BottomKind | ShoeKind | AccKind;

/** A hex string, the literal "camo", or a two-tone base + stripe. */
export type ColorValue = string | { base: string; stripe: string | null };

/** Price and link for one color, when the store prices or links colors separately. */
export interface ColorInfo {
  price: number;
  url: string;
}

export interface Piece {
  id: string;
  category: Category;
  brand: string;
  name: string;
  retailer: string;
  /** Lowest price across the colors the book uses ("from" price). */
  price: number;
  drawKind: DrawKind;
  /** Product page. Per-color pages are in colorInfo. */
  url: string;
  colors: Record<string, ColorValue>;
  /** Exact price and page per color, as seen on the store. */
  colorInfo?: Record<string, ColorInfo>;
  onWishlist: boolean;
  note: string | null;
  /** He already owns this (left out of shopping totals). */
  owned?: boolean;
  /** Size to order that was in stock and fits about 4′8″. */
  size?: string;
  /** Date the price and link were last confirmed on the store page. */
  checkedOn: string;
}

export interface Slot {
  piece: string;
  color: string;
}

export type VibeId = 'clean' | 'smart' | 'prep' | 'earth' | 'cozy' | 'street' | 'golf';

export interface Vibe {
  id: VibeId;
  label: string;
  blurb: string;
}

export type VariantKind = 'colorway' | 'warmer' | 'lighter' | 'shoes' | 'budget';

/** Overrides applied on top of the original outfit. Only what changes is listed. */
export interface VariantSwap {
  top?: Partial<Slot>;
  bottom?: Partial<Slot>;
  shoes?: Partial<Slot>;
  /** An open layer worn over the top; null removes the original's layer. */
  layer?: Slot | null;
  /** Replaces the extras list. */
  extras?: Slot[];
  whiteTeeUnder?: boolean;
}

export interface Variant {
  label: string;
  kind: VariantKind;
  swap: VariantSwap;
}

export interface Outfit {
  number: number;
  name: string;
  vibe: VibeId;
  top: Slot;
  bottom: Slot;
  shoes: Slot;
  /** Optional open jacket, vest or overshirt worn over the top. */
  layer?: Slot;
  extras: Slot[];
  whiteTeeUnder: boolean;
  pinNote: string | null;
  /** Stored for checking only; always use outfitTotal() in the UI. */
  total: number;
  variants: Variant[];
}

export interface Lookbook {
  checkedOn: string;
  vibes: Vibe[];
  pieces: Piece[];
  outfits: Outfit[];
}
