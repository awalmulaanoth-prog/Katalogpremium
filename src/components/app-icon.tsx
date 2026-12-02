import Image from "next/image";
import { cn } from "@/lib/utils";

export function AppIcon({ url, name, size = 64, className }: { url: string | null; name: string; size?: number; className?: string }) {
  const radius = { borderRadius: Math.round(size * 0.26) };
  if (url) {
    return (
      <Image
        src={url} alt={name} width={size} height={size} style={radius} unoptimized
        className={cn("shrink-0 bg-surface object-cover", className)}
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size, ...radius, fontSize: size * 0.4 }}
      className={cn("grid shrink-0 place-items-center bg-brand-gradient font-bold text-white", className)}
      aria-label={name}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}
