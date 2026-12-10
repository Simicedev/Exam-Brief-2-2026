/* eslint-disable react-refresh/only-export-components */
import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, BadgePercent, Check, Copy, Gift, MapPin, Sparkles, Users } from "lucide-react";
import { apiClient } from "../api/apiClient";
import type { Venue } from "../api/interfaceHolidazeApi";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import SkeletonCard from "@/components/skeletonCard/SkeletonCard";
import VenueCard from "@/components/venueCard/VenueCard";
import { toVenueCardData, type VenueCardData } from "@/lib/venue";

type PopularArea = {
  country: string;
  venues: VenueCardData[];
  totalGuests: number;
};

const PROMO_CODE = "GETAWAY15";

const fetchVenues = async () => {
  const response = await apiClient.venues.list({
    _bookings: true,
    limit: 100,
  });

  return response.data;
};

function toPopularAreas(venues: Venue[]): PopularArea[] {
  const grouped = new Map<string, PopularArea>();

  for (const venue of venues) {
    const country = venue.location.country?.trim();
    const preview = toVenueCardData(venue);

    // Only keep venues with a valid area name and a display image.
    if (!country || !preview.imageUrl) {
      continue;
    }

    const key = country.toLowerCase();
    const totalGuests = (venue.bookings ?? []).reduce((sum, booking) => sum + booking.guests, 0);
    const existing = grouped.get(key);

    if (existing) {
      existing.totalGuests += totalGuests;
      if (existing.venues.length < 3) {
        existing.venues.push(preview);
      }
      continue;
    }

    grouped.set(key, { country, venues: [preview], totalGuests });
  }

  return Array.from(grouped.values())
    .filter((area) => area.venues.length >= 3)
    .sort((a, b) => b.totalGuests - a.totalGuests);
}

function countCountries(venues: Venue[]) {
  return new Set(
    venues.map((venue) => venue.location.country?.trim().toLowerCase()).filter(Boolean),
  ).size;
}

export const Route = createFileRoute("/homeRoute")({
  component: HomePageRoute,
});

function HomePageRoute() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["venues", "popular-areas"],
    queryFn: fetchVenues,
  });

  React.useEffect(() => {
    if (isError) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(`Failed to fetch popular areas: ${message}`);
    }
  }, [isError, error]);

  const popularAreas = React.useMemo(() => toPopularAreas(data ?? []), [data]);
  const stats = React.useMemo(
    () => ({ venues: data?.length ?? 0, countries: countCountries(data ?? []) }),
    [data],
  );

  return (
    <div className="space-y-10 p-2 pb-12 md:p-4 lg:p-6">
      <section className="vc-hero-glow relative isolate flex min-h-95 items-end overflow-hidden rounded-3xl px-6 py-10 shadow-xl shadow-slate-900/20 sm:min-h-115 sm:px-10 sm:py-12 lg:px-16">
        <div aria-hidden="true" className="vc-float pointer-events-none absolute -top-16 right-[8%] -z-10 size-72 rounded-full bg-amber-300/20 blur-3xl" />
        <div aria-hidden="true" className="vc-float pointer-events-none absolute -bottom-24 left-[30%] -z-10 size-80 rounded-full bg-sky-400/15 blur-3xl [animation-delay:-4s]" />

        <div className="max-w-2xl text-left text-white">
          <p className="vc-fade-up mb-3 inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-amber-200/10 px-3 py-1 text-xs font-semibold tracking-[0.2em] text-amber-200 uppercase backdrop-blur">
            <Sparkles aria-hidden="true" className="size-3.5" />
            Find your somewhere
          </p>
          <h1
            className="vc-fade-up bg-linear-to-r from-white via-white to-amber-100 bg-clip-text font-serif text-6xl leading-none text-transparent sm:text-7xl"
            style={{ "--vc-delay": "80ms" } as React.CSSProperties}
          >
            VayCay
          </h1>
          <p
            className="vc-fade-up mt-5 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg"
            style={{ "--vc-delay": "160ms" } as React.CSSProperties}
          >
            Distinctive stays for slower mornings, brighter days, and stories worth bringing home.
          </p>
          <div
            className="vc-fade-up mt-7 flex flex-wrap items-center gap-x-6 gap-y-4"
            style={{ "--vc-delay": "240ms" } as React.CSSProperties}
          >
            <Link
              to="/venuesListRoute"
              className="group inline-flex items-center gap-2 rounded-full bg-amber-200 px-5 py-2.5 text-sm font-semibold text-[#232c3d] shadow-lg shadow-amber-200/20 transition hover:-translate-y-0.5 hover:bg-amber-100 hover:shadow-amber-200/40 focus-visible:ring-2 focus-visible:ring-amber-100 focus-visible:outline-none active:translate-y-0"
            >
              View all venues
              <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            {stats.venues > 0 ? (
              <dl className="flex gap-6 text-sm text-white/75">
                <div>
                  <dt className="sr-only">Venues</dt>
                  <dd>
                    <span className="block text-2xl font-semibold text-white">{stats.venues}+</span>
                    stays
                  </dd>
                </div>
                <div>
                  <dt className="sr-only">Countries</dt>
                  <dd>
                    <span className="block text-2xl font-semibold text-white">{stats.countries}</span>
                    countries
                  </dd>
                </div>
              </dl>
            ) : null}
          </div>
        </div>
      </section>

      <section aria-labelledby="popular-areas-title" className="space-y-5">
        <div className="text-left">
          <p className="text-xs font-semibold tracking-[0.2em] text-amber-700 uppercase">Trending now</p>
          <h2 id="popular-areas-title" className="mt-1 font-serif text-3xl text-[#232c3d] sm:text-4xl">
            Explore popular areas
          </h2>
          <p className="mt-1 text-sm text-slate-600">The destinations our guests are booking the most.</p>
        </div>

        <SkeletonCard isLoading={isLoading} />

        {!isLoading && popularAreas.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-slate-600">
            No venue data available yet.
          </p>
        )}

        {!isLoading && popularAreas.length > 0 && (
          <ol className="space-y-8">
            {popularAreas.slice(0, 3).map((area, areaIndex) => (
              <li
                key={area.country}
                className="vc-fade-up rounded-3xl border border-slate-200 bg-linear-to-b from-slate-50 to-white p-4 shadow-sm sm:p-6"
                style={{ "--vc-delay": `${areaIndex * 120}ms` } as React.CSSProperties}
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="inline-flex items-center gap-2 text-xl font-semibold text-[#232c3d]">
                    <span className="grid size-9 place-items-center rounded-full bg-amber-100 text-amber-700">
                      <MapPin aria-hidden="true" className="size-4" />
                    </span>
                    {area.country}
                  </h3>
                  {area.totalGuests > 0 ? (
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
                      <Users aria-hidden="true" className="size-3.5" />
                      {area.totalGuests} guests booked here
                    </p>
                  ) : null}
                </div>
                <div className="grid gap-5 md:grid-cols-3">
                  {area.venues.map((venue, index) => (
                    <VenueCard key={venue.id} venue={venue} index={index} imageHeight="h-44" />
                  ))}
                  <Link
                    className="group col-span-full inline-flex items-center gap-2 justify-self-end rounded-full bg-amber-200 px-4 py-2.5 text-sm font-semibold text-[#232c3d] transition hover:-translate-y-0.5 hover:bg-amber-100 hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#e7b85c] focus-visible:outline-none"
                    to="/venuesListRoute"
                    search={{ country: area.country }}
                  >
                    View more in {area.country}
                    <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <Card className="group relative overflow-hidden border border-emerald-200 bg-linear-to-br from-emerald-50 via-emerald-50 to-teal-100 text-left transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-900/10">
          <BadgePercent aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-6 size-36 text-emerald-200/70 transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110" />
          <CardHeader>
            <CardTitle className="text-black">15% Off This Week</CardTitle>
            <CardDescription className="text-slate-700">
              Use code <span className="font-semibold text-black">{PROMO_CODE}</span> before it is too late.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative space-y-2 text-sm text-slate-700">
            <p>Plan your next stay today and save on selected destinations.</p>
            <p>Perfect for weekend trips, family holidays, and last-minute escapes.</p>
            <CopyCodeButton code={PROMO_CODE} />
          </CardContent>
          <CardFooter className="relative">
            <p className="text-xs text-slate-600">Offer shown for design preview only.</p>
          </CardFooter>
        </Card>

        <Card className="group relative overflow-hidden border border-blue-200 bg-linear-to-br from-blue-50 via-blue-50 to-indigo-100 text-left transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-900/10">
          <Gift aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-6 size-36 text-blue-200/70 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
          <CardHeader>
            <CardTitle className="text-black">Loyalty Points Rewards</CardTitle>
            <CardDescription className="text-slate-700">
              Collect points every time you book and unlock member perks.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative space-y-2 text-sm text-slate-700">
            <p>Earn points on each reservation and use them toward future stays.</p>
            <p>More bookings means better rewards, upgrades, and exclusive deals.</p>
          </CardContent>
          <CardFooter className="relative">
            <p className="text-xs text-slate-600">Visual card only, no functionality attached.</p>
          </CardFooter>
        </Card>
      </section>
    </div>
  );
}

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Code ${code} copied`);
    } catch {
      toast.error("Could not copy the code. Please copy it manually.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-white/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-white hover:shadow-sm focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none active:scale-95"
    >
      {copied ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
      {copied ? "Copied!" : "Copy code"}
    </button>
  );
}
