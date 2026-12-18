import type { PlaceCategory, TravelPlace } from '../../types';

/**
 * Curated, high-availability photo URLs for Southern Vietnam & Mekong Delta
 * destinations. Every URL is selected from verified Unsplash photography used
 * across VeXeViet travel guides so cards render reliably with lazy loading.
 */
export const SOUTH_PHOTOS = {
  saigon: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&q=80&w=960',
  skyline: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&q=80&w=960',
  nightLights: 'https://images.unsplash.com/photo-1598970434795-0c54fe7c0648?auto=format&fit=crop&q=80&w=960',
  promenade: 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?auto=format&fit=crop&q=80&w=960',
  beachTropical: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=960',
  islandLagoon: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80&w=960',
  coastPeninsula: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&q=80&w=960',
  seafood: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&q=80&w=960',
  streetFood: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960',
  noodleSoup: 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&q=80&w=960',
  heritage: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&q=80&w=960',
  pagodaClassic: 'https://images.unsplash.com/photo-1555921015-5532091f6026?auto=format&fit=crop&q=80&w=960',
  riverPagoda: 'https://images.unsplash.com/photo-1550159930-40066082a4fc?auto=format&fit=crop&q=80&w=960',
  craftVillage: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&q=80&w=960',
  mekongRiver: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960',
  forestTrail: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=80&w=960',
  mountainPeak: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=960',
  goldenFields: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&q=80&w=960',
} as const;

export type SouthPhotoKey = keyof typeof SOUTH_PHOTOS;

/** Compact factory for Southern Vietnam & Mekong Delta TravelPlace records. */
export function sp(
  id: string,
  name: string,
  category: PlaceCategory,
  description: string,
  cost: number,
  durationHours: number,
  bestTime: string,
  lat: number,
  lng: number,
  photo: SouthPhotoKey,
  wikiSlug?: string,
): TravelPlace {
  return {
    id,
    name,
    category,
    description,
    cost,
    durationHours,
    bestTime,
    lat,
    lng,
    imageUrl: SOUTH_PHOTOS[photo],
    ...(wikiSlug ? { wikiSlug } : {}),
  };
}
