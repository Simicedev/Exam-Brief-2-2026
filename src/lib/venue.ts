import type { Venue } from "../api/interfaceHolidazeApi";

/** The fields a venue card needs, normalised from the API shape. */
export type VenueCardData = {
  id: string;
  name: string;
  imageUrl: string;
  imageAlt: string;
  locationLabel: string;
  price: number;
  rating: number;
  maxGuests: number;
  amenities: string[];
};

export function getAmenities(meta: Venue["meta"] | undefined): string[] {
  return [
    meta?.wifi && "Wi-Fi",
    meta?.parking && "Parking",
    meta?.breakfast && "Breakfast",
    meta?.pets && "Pets welcome",
  ].filter((amenity): amenity is string => Boolean(amenity));
}

export function toVenueCardData(venue: Venue): VenueCardData {
  return {
    id: venue.id,
    name: venue.name,
    imageUrl: venue.media?.[0]?.url?.trim() ?? "",
    imageAlt: venue.media?.[0]?.alt?.trim() || venue.name,
    locationLabel: [venue.location.city?.trim(), venue.location.country?.trim()].filter(Boolean).join(", "),
    price: venue.price,
    rating: venue.rating ?? 0,
    maxGuests: venue.maxGuests,
    amenities: getAmenities(venue.meta),
  };
}
