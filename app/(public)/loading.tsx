import { BrandLoader } from "@/components/brand-loader";

/** Affiché instantanément au clic, le temps que la page arrive. */
export default function Loading() {
  return <BrandLoader className="min-h-[70vh]" />;
}
