import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

type SkeletonCardProps = {
  isLoading: boolean;
  /** "areas" mirrors the home page's grouped rows, "grid" mirrors the venues list. */
  variant?: "areas" | "grid";
};

function VenueCardSkeleton() {
  return (
    <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white py-0 ring-0" aria-hidden="true">
      <div className="vc-shimmer h-44 w-full" />
      <CardHeader className="gap-2 px-5 pt-5">
        <div className="vc-shimmer h-4 w-3/4 rounded" />
        <div className="vc-shimmer h-4 w-1/3 rounded" />
      </CardHeader>
      <CardContent className="space-y-2 px-5">
        <div className="vc-shimmer h-3 w-2/3 rounded" />
        <div className="flex gap-2">
          <div className="vc-shimmer h-6 w-24 rounded-full" />
          <div className="vc-shimmer h-6 w-16 rounded-full" />
        </div>
      </CardContent>
      <CardFooter className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
        <div className="vc-shimmer h-10 w-full rounded-full" />
      </CardFooter>
    </Card>
  );
}

export default function SkeletonCard({ isLoading, variant = "areas" }: SkeletonCardProps) {
  if (!isLoading) {
    return null;
  }

  if (variant === "grid") {
    return (
      <div role="status" aria-label="Loading venues" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <VenueCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div role="status" aria-label="Loading popular areas" className="space-y-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-3xl border border-slate-200 bg-white/60 p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div className="vc-shimmer h-6 w-36 rounded-full" />
            <div className="vc-shimmer h-9 w-32 rounded-full" />
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[0, 1, 2].map((j) => (
              <VenueCardSkeleton key={j} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
