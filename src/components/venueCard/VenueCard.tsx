import { useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Hotel, MapPin, Star, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { VenueCardData } from "@/lib/venue";
import { cn } from "@/lib/utils";

type VenueCardProps = {
  venue: VenueCardData;
  /** Position in the list, used to stagger the entrance animation. */
  index?: number;
  imageHeight?: "h-44" | "h-52";
};

export default function VenueCard({ venue, index = 0, imageHeight = "h-52" }: VenueCardProps) {
  const clampedRating = Math.max(0, Math.min(5, venue.rating));
  const roundedRating = Math.round(clampedRating);
  const [imageFailed, setImageFailed] = useState(!venue.imageUrl);

  return (
    <Card
      style={{ "--vc-delay": `${Math.min(index, 8) * 70}ms` } as CSSProperties}
      className="vc-fade-up group/card relative overflow-hidden rounded-2xl border border-slate-200 bg-white py-0 text-left shadow-sm ring-0 transition duration-300 hover:-translate-y-1.5 hover:border-amber-200 hover:shadow-xl hover:shadow-slate-900/10"
    >
      <div className={cn("relative overflow-hidden bg-slate-100", imageHeight)}>
        {imageFailed ? (
          <div className="grid h-full w-full place-items-center bg-linear-to-br from-slate-100 to-slate-200 text-slate-400">
            <Hotel aria-hidden="true" className="size-10" />
            <span className="sr-only">No image available for {venue.name}</span>
          </div>
        ) : (
          <img
            src={venue.imageUrl}
            alt={venue.imageAlt}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover/card:scale-110"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 via-black/0 to-transparent opacity-60 transition-opacity duration-500 group-hover/card:opacity-100" />
        <span
          className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#232c3d] shadow-sm backdrop-blur"
          aria-label={`${clampedRating.toFixed(1)} out of 5 stars`}
          title={`${clampedRating.toFixed(1)} / 5`}
        >
          <Star aria-hidden="true" className="size-3.5 fill-amber-400 text-amber-400" />
          {clampedRating.toFixed(1)}
        </span>
      </div>

      <CardHeader className="gap-2 px-5 pt-5 pb-2">
        <CardTitle className="line-clamp-1 text-lg font-semibold text-[#232c3d] transition-colors group-hover/card:text-amber-700">
          {venue.name}
        </CardTitle>
        <CardDescription className="flex items-baseline gap-1 text-[#232c3d]">
          <span className="text-xl font-bold">${venue.price}</span>
          <span className="text-xs font-medium text-slate-500">/ night</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 px-5 pb-5">
        {venue.locationLabel ? (
          <p className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            <MapPin aria-hidden="true" className="size-4 shrink-0 text-amber-700" />
            <span className="line-clamp-1">{venue.locationLabel}</span>
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            <Users aria-hidden="true" className="size-3.5 text-[#232c3d]" />
            Up to {venue.maxGuests} guests
          </span>
          <span aria-hidden="true" className="rounded-full bg-amber-50 px-2.5 py-1 text-xs tracking-wider text-amber-600">
            {"★".repeat(roundedRating)}
            {"☆".repeat(5 - roundedRating)}
          </span>
        </div>
        {venue.amenities.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Amenities">
            {venue.amenities.slice(0, 3).map((amenity) => (
              <li
                key={amenity}
                className="rounded-md border border-slate-200 bg-slate-50/60 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {amenity}
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>

      <CardFooter className="mt-auto border-t border-slate-100 bg-slate-50/70 px-5 py-4">
        <Link
          to="/specificVenueRoute"
          search={{ id: venue.id }}
          className="group/button inline-flex h-10 w-full items-center justify-between gap-2 rounded-full bg-[#232c3d] px-5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#35445c] hover:shadow-md hover:shadow-slate-900/20 focus-visible:ring-2 focus-visible:ring-[#e7b85c] focus-visible:outline-none active:scale-[0.98]"
        >
          View details
          <span className="sr-only"> for {venue.name}</span>
          <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover/button:translate-x-1" />
        </Link>
      </CardFooter>
    </Card>
  );
}
