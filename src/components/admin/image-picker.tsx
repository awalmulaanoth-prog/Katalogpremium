"use client";
import { useEffect, useMemo, useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { buttonCls } from "@/components/ui";
import { useI18n } from "@/lib/i18n/provider";
import { validateImage, type UploadKind } from "@/lib/validations/schemas";

export type PickerValue = { url: string | null; file: File | null };

function usePreview(file: File | null | undefined) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}

export function ImagePicker({ label, hint, kind, value, onChange, round }: {
  label: string; hint?: string; kind: UploadKind; value: PickerValue; onChange: (v: PickerValue) => void; round?: boolean;
}) {
  const { l } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const preview = usePreview(value.file) ?? value.url;

  const pick = (f: File | undefined) => {
    if (!f) return;
    const err = validateImage(kind, f);
    if (err) return void toast.error(err);
    onChange({ url: value.url, file: f });
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex items-center gap-4">
        <div className={`grid h-24 w-24 shrink-0 place-items-center overflow-hidden border border-dashed border-border bg-surface ${round ? "rounded-full" : "rounded-2xl"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-muted" />}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => input.current?.click()} className={buttonCls("ghost", "sm")}>
              {preview ? l("Ganti", "Replace") : l("Pilih gambar", "Choose image")}
            </button>
            {preview && (
              <button type="button" onClick={() => onChange({ url: null, file: null })} className={buttonCls("danger", "sm")}>{l("Hapus", "Remove")}</button>
            )}
          </div>
          <p className="text-xs text-muted">{hint ?? "PNG, JPG, WebP"}</p>
        </div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
          onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
    </div>
  );
}

export type ShotItem = { key: string; path?: string; file?: File };

function ShotThumb({ item, onRemove, onMove }: { item: ShotItem; onRemove: () => void; onMove: (d: -1 | 1) => void }) {
  const preview = usePreview(item.file);
  const src = preview ?? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/app-screenshots/${item.path}`;
  return (
    <div className="relative shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-40 w-auto rounded-xl border border-border bg-surface object-cover" />
      <button type="button" onClick={onRemove} aria-label="Remove" className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/70 text-white"><X className="h-4 w-4" /></button>
      <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between">
        <button type="button" onClick={() => onMove(-1)} aria-label="Move left" className="h-7 w-7 rounded-full bg-black/70 text-white">‹</button>
        <button type="button" onClick={() => onMove(1)} aria-label="Move right" className="h-7 w-7 rounded-full bg-black/70 text-white">›</button>
      </div>
    </div>
  );
}

export function ScreenshotsPicker({ items, onChange, max = 8 }: { items: ShotItem[]; onChange: (v: ShotItem[]) => void; max?: number }) {
  const { l } = useI18n();
  const input = useRef<HTMLInputElement>(null);

  const add = (files: FileList | null) => {
    if (!files) return;
    const next = [...items];
    for (const f of Array.from(files)) {
      if (next.length >= max) { toast.error(l(`Maksimal ${max} screenshot`, `Maximum ${max} screenshots`)); break; }
      const err = validateImage("screenshot", f);
      if (err) { toast.error(`${f.name}: ${err}`); continue; }
      next.push({ key: `${Date.now()}-${Math.random()}`, file: f });
    }
    onChange(next);
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };

  return (
    <div>
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
        {items.map((it, i) => (
          <ShotThumb key={it.key} item={it} onRemove={() => onChange(items.filter((_, k) => k !== i))} onMove={(d) => move(i, d)} />
        ))}
        {items.length < max && (
          <button type="button" onClick={() => input.current?.click()}
            className="grid h-40 w-24 shrink-0 place-items-center rounded-xl border border-dashed border-border bg-surface text-muted transition-colors hover:border-primary/60 hover:text-foreground">
            <ImagePlus className="h-6 w-6" />
          </button>
        )}
      </div>
      <input ref={input} type="file" multiple accept="image/png,image/jpeg,image/webp" className="hidden"
        onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
    </div>
  );
}
