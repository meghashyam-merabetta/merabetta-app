import type { CareAddress } from "./recipients";

export type LocationResult = NonNullable<CareAddress["location"]> & { city: string; state: string; postalCode: string };

export function addressFromLocation(current: CareAddress, result: LocationResult): CareAddress {
  const { city, state, postalCode, ...location } = result;
  return { ...current, location, city, state, postalCode, line2: [location.address.road, location.address.suburb || location.address.neighbourhood].filter(Boolean).join(", ").slice(0, 200) };
}

// Static maps use a 600 x 400 Web Mercator viewport at scale 1.
export function mapPoint(latitude: number, longitude: number, zoom: number, dx: number, dy: number) {
  const world = 256 * 2 ** zoom;
  const sin = Math.sin(latitude * Math.PI / 180);
  const x = (longitude + 180) / 360 * world + dx;
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world + dy;
  return {
    latitude: Math.max(-85, Math.min(85, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / world))) * 180 / Math.PI)),
    longitude: ((x / world * 360) % 360 + 360) % 360 - 180,
  };
}
