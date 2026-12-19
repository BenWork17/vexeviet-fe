import { describe, expect, it } from 'vitest';
import {
  buildGoogleStreetViewEmbedUrl,
  buildGoogleStreetViewExternalUrl,
  computeCompassBearing,
  EXPLORE_DESTINATIONS,
  resolveStreetViewHeading,
  type Camera3DVantagePoint,
} from '@/lib/data/explore-destinations';

describe('Explore 360° Camera Curation & URL Builders', () => {
  it('computes accurate WGS84 compass bearings for cardinal directions', () => {
    expect(computeCompassBearing([16.0, 108.0], [16.1, 108.0])).toBe(0);
    expect(computeCompassBearing([16.0, 108.0], [16.0, 108.1])).toBe(90);
    expect(computeCompassBearing([16.0, 108.0], [15.9, 108.0])).toBe(180);
    expect(computeCompassBearing([16.0, 108.0], [16.0, 107.9])).toBe(270);
  });

  it('inverts pitch sign for legacy cbp Street View embed while keeping standard sign on external URL', () => {
    const sample: Camera3DVantagePoint = {
      id: 'test-ngomon',
      label: 'Ngọ Môn Đại Nội Huế',
      shortLabel: 'Ngọ Môn',
      coordinates: [16.4692, 107.5777],
      streetViewLatLng: [16.4675, 107.5795],
      streetViewHeading: 325,
      streetViewPitch: 14,
      streetViewFov: 85,
      pitch: 65,
      bearing: -35,
      zoom: 15.6,
      altitudeMeters: 190,
      imageUrl: 'https://example.com/a.jpg',
      description: 'Test angle',
      bestTime: '07:00 – 09:00',
    };

    const embedUrl = buildGoogleStreetViewEmbedUrl(sample);
    const externalUrl = buildGoogleStreetViewExternalUrl(sample);

    expect(embedUrl).toContain('cbll=16.4675,107.5795');
    expect(embedUrl).toContain('cbp=12,325,,0,-14');
    expect(embedUrl).toContain('output=svembed');

    expect(externalUrl).toContain('viewpoint=16.4675,107.5795');
    expect(externalUrl).toContain('heading=325');
    expect(externalUrl).toContain('pitch=14');
    expect(externalUrl).toContain('fov=85');
  });

  it('provides 3-4 verified scenic 360° vantage points within Vietnam for every explore destination', () => {
    const seenIds = new Set<string>();
    let totalAngles = 0;

    for (const dest of EXPLORE_DESTINATIONS) {
      expect(dest.camera3DAngles.length).toBeGreaterThanOrEqual(3);
      expect(dest.camera3DAngles.length).toBeLessThanOrEqual(4);
      expect(dest.shortCaption?.trim().length).toBeGreaterThan(10);

      for (const angle of dest.camera3DAngles) {
        totalAngles += 1;
        expect(seenIds.has(angle.id)).toBe(false);
        seenIds.add(angle.id);

        expect(angle.shortLabel).toBeTruthy();
        expect((angle.shortLabel ?? '').length).toBeLessThanOrEqual(24);

        const [lat, lng] = angle.streetViewLatLng ?? angle.coordinates;
        expect(lat).toBeGreaterThanOrEqual(8);
        expect(lat).toBeLessThanOrEqual(24);
        expect(lng).toBeGreaterThanOrEqual(102);
        expect(lng).toBeLessThanOrEqual(110);

        const heading = resolveStreetViewHeading(angle);
        expect(heading).toBeGreaterThanOrEqual(0);
        expect(heading).toBeLessThan(360);

        const svPitch = angle.streetViewPitch ?? 0;
        expect(svPitch).toBeGreaterThanOrEqual(-15);
        expect(svPitch).toBeLessThanOrEqual(25);
      }
    }

    expect(totalAngles).toBe(39);
  });
});
