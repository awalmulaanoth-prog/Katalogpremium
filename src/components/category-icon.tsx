import { BookOpen, Camera, Crown, Film, Gamepad2, Globe, Music, Package, Shield, Smartphone, Wrench, Zap, type LucideIcon } from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone, "gamepad-2": Gamepad2, wrench: Wrench, crown: Crown, package: Package,
  film: Film, music: Music, shield: Shield, camera: Camera, globe: Globe, zap: Zap, "book-open": BookOpen,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = CATEGORY_ICONS[name] ?? Package;
  return <Icon className={className} aria-hidden />;
}
