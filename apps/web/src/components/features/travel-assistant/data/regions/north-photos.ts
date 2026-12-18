import type { PlaceCategory, TravelPlace } from '../../types';

/**
 * Curated, verified Unsplash photo URLs grouped by Northern Vietnam scenery
 * and travel categories so every card renders reliably with Wikimedia fallback.
 */
export const NORTH_PHOTOS = {
  hanoiLake:
    'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?auto=format&fit=crop&q=80&w=960',
  temple:
    'https://images.unsplash.com/photo-1555921015-5532091f6026?auto=format&fit=crop&q=80&w=960',
  pagodaWater:
    'https://images.unsplash.com/photo-1550159930-40066082a4fc?auto=format&fit=crop&q=80&w=960',
  heritage:
    'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&q=80&w=960',
  monument:
    'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&q=80&w=960',
  oldTown:
    'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&q=80&w=960',
  karstBay:
    'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960',
  beach:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=960',
  islandCoast:
    'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80&w=960',
  bayView:
    'https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&q=80&w=960',
  peakClouds:
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=960',
  mountainPass:
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=80&w=960',
  highland:
    'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&q=80&w=960',
  craftVillage:
    'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&q=80&w=960',
  streetFood:
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960',
  noodles:
    'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&q=80&w=960',
  seafood:
    'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&q=80&w=960',
} as const;

export type NorthPhotoKey = keyof typeof NORTH_PHOTOS;

export function makeNorthPlace(
  id: string,
  name: string,
  category: PlaceCategory,
  description: string,
  cost: number,
  durationHours: number,
  bestTime: string,
  lat: number,
  lng: number,
  photo: NorthPhotoKey,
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
    imageUrl: NORTH_PHOTOS[photo],
    ...(wikiSlug ? { wikiSlug } : {}),
  };
}
