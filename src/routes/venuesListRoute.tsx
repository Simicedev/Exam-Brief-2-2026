/* eslint-disable react-refresh/only-export-components */
import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, SearchX, X } from "lucide-react";
import { ApiError, apiClient } from "../api/apiClient";
import type { Venue } from "../api/interfaceHolidazeApi";
import SkeletonCard from "@/components/skeletonCard/SkeletonCard";
import VenueCard from "@/components/venueCard/VenueCard";
import { toVenueCardData } from "@/lib/venue";

type VenuesSearch = {
  city?: string;
  country?: string;
  query?: string;
  date?: string;
  returnDate?: string;
  guests?: number;
  page?: number;
};

type VenuesQueryResult = {
  venues: Venue[];
  totalPages: number;
};

const API_PAGE_SIZE = 21;
const DISPLAY_PAGE_SIZE = 21;

const toPositiveNumber = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return undefined;
};

const fetchVenuesPage = async (page: number) => {
  return apiClient.venues.list({
    _bookings: true,
    page,
    limit: API_PAGE_SIZE,
    sort: "created",
    sortOrder: "desc",
  });
};

const fetchAllVenues = async () => {
  const venues: Venue[] = [];
  let page = 1;
  let isLastPage = false;

  while (!isLastPage) {
    const response = await fetchVenuesPage(page);
    venues.push(...response.data);
    isLastPage = response.meta.isLastPage;
    page += 1;
  }

  return venues;
};

const hasDateOverlap = (venue: Venue, selectedFrom: Date, selectedTo: Date) => {
  const bookings = venue.bookings ?? [];

  return bookings.some((booking) => {
    const bookingFrom = new Date(booking.dateFrom);
    const bookingTo = new Date(booking.dateTo);

    return selectedFrom <= bookingTo && selectedTo >= bookingFrom;
  });
};

export const Route = createFileRoute("/venuesListRoute")({
  validateSearch: (search: Record<string, unknown>): VenuesSearch => ({
    city: typeof search.city === "string" ? search.city : undefined,
    country: typeof search.country === "string" ? search.country : undefined,
    query:
      typeof search.query === "string"
        ? search.query.trim()
        : typeof search.q === "string"
          ? search.q.trim()
          : undefined,
    date: typeof search.date === "string" ? search.date : undefined,
    returnDate: typeof search.returnDate === "string" ? search.returnDate : undefined,
    guests: toPositiveNumber(search.guests),
    page: toPositiveNumber(search.page),
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const isAreaView = Boolean(search.city || search.country);
  const currentPage = search.page ?? 1;
  const loadingLabel = search.city && search.country
    ? `Loading venues in ${search.city}, ${search.country}...`
    : search.country
      ? `Loading venues in ${search.country}...`
      : "Loading venues...";
  const hasActiveFilters = Boolean(
    search.city || search.country || search.query || search.date || search.returnDate || search.guests,
  );
  
  const { data, isLoading, isError, error } = useQuery({
    queryKey: [
      "venues",
      "list",
      hasActiveFilters ? "filtered-all-pages" : "single-page",
      hasActiveFilters ? null : currentPage,
    ],
    queryFn: async () => {
      if (hasActiveFilters) {
        const venues = await fetchAllVenues();
        return {
          venues,
          totalPages: Math.max(1, Math.ceil(venues.length / DISPLAY_PAGE_SIZE)),
        } satisfies VenuesQueryResult;
      }

      const response = await fetchVenuesPage(currentPage);
      return {
        venues: response.data,
        totalPages: response.meta.pageCount,
      } satisfies VenuesQueryResult;
    },
    staleTime: hasActiveFilters ? 5 * 60_000 : 30_000,
    refetchOnWindowFocus: false,
    retry: (failureCount, queryError) => {
      if (queryError instanceof ApiError && queryError.status === 429) {
        return false;
      }

      return failureCount < 2;
    },
  });

  React.useEffect(() => {
    if (isError) {
      const message = error instanceof Error ? error.message : "Unknown error";
      toast.error(`Failed to fetch venues: ${message}`);
    }
  }, [isError, error]);

  const setPage = React.useCallback(
    (nextPage: number) => {
      navigate({
        to: "/venuesListRoute",
        search: (prev) => ({ ...prev, page: Math.max(1, nextPage) }),
        replace: true,
      });
    },
    [navigate],
  );

  const filterKey = `${search.city ?? ""}|${search.country ?? ""}|${search.query ?? ""}|${search.date ?? ""}|${search.returnDate ?? ""}|${search.guests ?? ""}`;
  const previousFilterKey = React.useRef(filterKey);

  React.useEffect(() => {
    if (previousFilterKey.current !== filterKey) {
      previousFilterKey.current = filterKey;
      setPage(1);
    }
  }, [filterKey, setPage]);

  const filteredVenues = React.useMemo(() => {
    const venues = data?.venues ?? [];
    const query = search.query?.toLowerCase() ?? "";
    const queryTokens = query
      .split(/[^a-z0-9]+/i)
      .map((token) => token.trim())
      .filter(Boolean);
    const selectedFrom = search.date ? new Date(search.date) : undefined;
    const selectedTo = search.returnDate ? new Date(search.returnDate) : undefined;

    const matchingVenues = venues.filter((venue: Venue) => {
      const hasImage = Boolean(venue.media?.[0]?.url?.trim());
      const matchesCity = search.city
        ? venue.location.city?.toLowerCase() === search.city.toLowerCase()
        : true;
      const matchesCountry = search.country
        ? venue.location.country?.toLowerCase() === search.country.toLowerCase()
        : true;
      const searchableText = `${venue.name} ${venue.location.city ?? ""} ${venue.location.country ?? ""}`.toLowerCase();
      const matchesQuery = queryTokens.length > 0
        ? queryTokens.every((token) => searchableText.includes(token))
        : true;
      const matchesGuests = search.guests ? venue.maxGuests === search.guests : true;

      const matchesAvailability =
        selectedFrom && selectedTo ? !hasDateOverlap(venue, selectedFrom, selectedTo) : true;

      return hasImage && matchesCity && matchesCountry && matchesQuery && matchesGuests && matchesAvailability;
    });

    return matchingVenues.sort((a, b) => {
      const aCreated = Date.parse(a.created);
      const bCreated = Date.parse(b.created);

      return (Number.isNaN(bCreated) ? 0 : bCreated) - (Number.isNaN(aCreated) ? 0 : aCreated);
    });
  }, [data, search.city, search.country, search.query, search.date, search.returnDate, search.guests]);

  const totalPages = hasActiveFilters
    ? Math.max(1, Math.ceil(filteredVenues.length / DISPLAY_PAGE_SIZE))
    : data?.totalPages ?? currentPage;

  const safeCurrentPage = Math.min(currentPage, totalPages);
  const hasPrevPage = safeCurrentPage > 1;
  const hasNextPage = safeCurrentPage < totalPages;

  const visibleVenues = React.useMemo(() => {
    if (!hasActiveFilters) {
      return filteredVenues;
    }

    const start = (safeCurrentPage - 1) * DISPLAY_PAGE_SIZE;
    return filteredVenues.slice(start, start + DISPLAY_PAGE_SIZE);
  }, [filteredVenues, hasActiveFilters, safeCurrentPage]);

  React.useEffect(() => {
    if (isLoading) {
      return;
    }

    if (currentPage > totalPages) {
      setPage(totalPages);
    }
  }, [currentPage, totalPages, isLoading, setPage]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTypingTarget =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (isTypingTarget) {
        return;
      }

      if (event.key === "ArrowRight" && hasNextPage) {
        setPage(safeCurrentPage + 1);
      }

      if (event.key === "ArrowLeft" && hasPrevPage) {
        setPage(safeCurrentPage - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [hasNextPage, hasPrevPage, safeCurrentPage, setPage]);

  const activeFilters = [
    search.query && { key: "query", label: `"${search.query}"` },
    search.city && { key: "city", label: search.city },
    search.country && { key: "country", label: search.country },
    search.date && search.returnDate && {
      key: "dates",
      label: `${new Date(search.date).toLocaleDateString()} – ${new Date(search.returnDate).toLocaleDateString()}`,
    },
    search.guests && { key: "guests", label: `${search.guests} guests` },
  ].filter((filter): filter is { key: string; label: string } => Boolean(filter));

  const clearFilters = () => {
    navigate({ to: "/venuesListRoute", search: {} });
  };

  const removeFilter = (key: string) => {
    navigate({
      to: "/venuesListRoute",
      search: (prev) => {
        const next = { ...prev, page: undefined };
        if (key === "dates") {
          next.date = undefined;
          next.returnDate = undefined;
        } else {
          next[key as "query" | "city" | "country" | "guests"] = undefined;
        }
        return next;
      },
    });
  };

  const pagination = (
    <nav aria-label="Pagination" className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setPage(safeCurrentPage - 1)}
        disabled={!hasPrevPage}
        className="grid size-10 cursor-pointer place-items-center rounded-full border border-slate-200 bg-white text-[#232c3d] shadow-sm transition hover:-translate-x-0.5 hover:border-amber-300 hover:bg-amber-50 disabled:pointer-events-none disabled:opacity-40"
        aria-label="Go to previous page"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      <p className="min-w-24 rounded-full bg-slate-100 px-3 py-2 text-center text-sm font-medium text-slate-700" aria-live="polite">
        Page {safeCurrentPage} of {totalPages}
      </p>
      <button
        type="button"
        onClick={() => setPage(safeCurrentPage + 1)}
        disabled={!hasNextPage}
        className="grid size-10 cursor-pointer place-items-center rounded-full border border-slate-200 bg-white text-[#232c3d] shadow-sm transition hover:translate-x-0.5 hover:border-amber-300 hover:bg-amber-50 disabled:pointer-events-none disabled:opacity-40"
        aria-label="Go to next page"
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );

  return (
    <section className="mx-auto max-w-7xl space-y-6 p-6 text-left">
      <header className="vc-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-amber-700 uppercase">
            {hasActiveFilters ? "Search results" : "All stays"}
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#232c3d] sm:text-4xl">
            {search.city && search.country
              ? `Venues in ${search.city}, ${search.country}`
              : isAreaView
                ? `Destinations in ${search.country}`
                : "Explore all venues"}
          </h1>
          {!isLoading && hasActiveFilters ? (
            <p className="mt-1 text-sm text-slate-600">
              {filteredVenues.length} {filteredVenues.length === 1 ? "venue matches" : "venues match"} your search
            </p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-1">
          {pagination}
          <p className="hidden text-xs text-slate-400 sm:block">Tip: use ← → keys to change page</p>
        </div>
      </header>

      {activeFilters.length > 0 ? (
        <div className="vc-fade-in flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => removeFilter(filter.key)}
              className="group inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 transition hover:border-amber-300 hover:bg-amber-100"
              aria-label={`Remove filter ${filter.label}`}
            >
              {filter.label}
              <X aria-hidden="true" className="size-3 transition-transform group-hover:rotate-90" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="cursor-pointer rounded-full px-3 py-1 text-xs font-medium text-slate-600 underline-offset-4 hover:text-[#232c3d] hover:underline"
          >
            Clear all
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <span aria-hidden="true" className="size-2.5 animate-ping rounded-full bg-amber-500" />
          <div>
            <p className="text-sm font-medium text-slate-800">{loadingLabel}</p>
            <p className="text-xs text-slate-600">Please wait while we fetch available venues.</p>
          </div>
        </div>
      ) : null}

      <SkeletonCard isLoading={isLoading} variant="grid" />

      {!isLoading && filteredVenues.length === 0 && (
        <div className="vc-fade-up flex flex-col items-center gap-3 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-white text-slate-400 shadow-sm">
            <SearchX aria-hidden="true" className="size-6" />
          </span>
          <p className="text-lg font-semibold text-[#232c3d]">No venues found for this area.</p>
          <p className="max-w-sm text-sm text-slate-600">Try different dates, fewer filters or another destination.</p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 cursor-pointer rounded-full bg-[#232c3d] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#35445c]"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      )}

      {!isLoading && filteredVenues.length > 0 && (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visibleVenues.map((venue, index) => (
              <VenueCard key={venue.id} venue={toVenueCardData(venue)} index={index} />
            ))}
          </div>
          {totalPages > 1 ? <div className="flex justify-center pt-2">{pagination}</div> : null}
        </>
      )}
    </section>
  );
}
