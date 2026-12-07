export type Category = 'top' | 'bottom' | 'shoe' | 'acc';

export type TopKind =
  | 'hoodie' | 'waffle' | 'zip' | 'sherpa' | 'crew' | 'mock' | 'qzip' | 'sweater'
  | 'tee' | 'polo' | 'ls' | 'henley' | 'rugby' | 'flannel' | 'denimjkt' | 'leather'
  | 'puffer' | 'wind';
export type BottomKind = 'sweat' | 'jogger' | 'jean' | 'ultra' | 'twill' | 'chino' | 'cargo' | 'cord' | 'track';
export type ShoeKind = 'af1' | 'samba' | 'runner' | 'golf';
export type AccKind = 'cap' | 'beanie' | 'bag' | 'socks';
export type DrawKind = TopKind | BottomKind | ShoeKind | AccKind;

/** A hex string, the literal "camo", or a two-tone base + stripe. */
export type ColorValue = string | { base: string; stripe: string | null };

export interface Piece {
  id: string;
  category: Category;
  brand: string;
  name: string;
  retailer: string;
  price: number;
  drawKind: DrawKind;
  url: string;
  colors: Record<string, ColorValue>;
  onWishlist: boolean;
  note: string | null;
}

export interface Slot {
  piece: string;
  color: string;
}

export type VibeId = 'clean' | 'denim' | 'prep' | 'earth' | 'cozy' | 'street' | 'golf';

export interface Vibe {
  id: VibeId;
  label: string;
  blurb: string;
}

export interface Outfit {
  number: number;
  name: string;
  vibe: VibeId;
  top: Slot;
  bottom: Slot;
  shoes: Slot;
  extras: Slot[];
  whiteTeeUnder: boolean;
  pinNote: string | null;
  /** Stored for checking only; always use outfitTotal() in the UI. */
  total: number;
}

export interface Lookbook {
  checkedOn: string;
  vibes: Vibe[];
  pieces: Piece[];
  outfits: Outfit[];
}
