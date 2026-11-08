import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Chargement de la leçon" className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <Skeleton className="h-52 rounded-3xl" />
      <Skeleton className="mt-6 h-24 rounded-2xl" />
      <Skeleton className="mt-8 h-96 rounded-2xl" />
    </div>
  );
}
