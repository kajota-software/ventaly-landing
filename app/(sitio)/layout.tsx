import { Analytics } from "@/components/Analytics";

/**
 * Páginas públicas. La medición va acá y no en el layout raíz para que el
 * panel admin nunca le mande su dirección a Meta ni a Google.
 */
export default function SitioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Analytics />
      {children}
    </>
  );
}
