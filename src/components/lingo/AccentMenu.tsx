import { useEffect, useRef, useState } from "react";
import { Check, Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { TARGETS, type NativeLang, type TargetLang } from "@/lib/lingo/content";
import { langName, makeT } from "@/lib/lingo/i18n";
import { ACCENT_EVENT, accentOptions, getAccent, setAccent, speak, stopSpeaking, unlockAudio } from "@/lib/voice";
import { cn } from "@/lib/utils";

const SAMPLE: Record<string, string> = {
  en: "Hi! This is how I sound now.", es: "¡Hola! Así sueno ahora.", fr: "Salut ! Voici ma nouvelle voix.",
  de: "Hallo! So klinge ich jetzt.", it: "Ciao! Ecco come suono adesso.", ja: "こんにちは！今はこんな声です。", pt: "Olá! É assim que eu soo agora.",
};

/** Header menu icon: quick accent switcher for the language being learned, plus a shortcut to full settings. */
export function AccentMenu({ native, target, rate, onOpenSettings }: { native: NativeLang; target: TargetLang; rate: number; onOpenSettings: () => void }) {
  const t = makeT(native);
  const [open, setOpen] = useState(false);
  const [accent, setLocal] = useState(() => getAccent(target));
  const ref = useRef<HTMLDivElement>(null);
  const options = accentOptions(target);
  const current = options.find((o) => o.value === accent) ?? options[0];
  const info = TARGETS.find((x) => x.id === target)!;

  useEffect(() => { setLocal(getAccent(target)); }, [target]);
  useEffect(() => {
    const sync = () => setLocal(getAccent(target));
    window.addEventListener(ACCENT_EVENT, sync);
    return () => window.removeEventListener(ACCENT_EVENT, sync);
  }, [target]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const pick = (value: string) => {
    void unlockAudio();
    setAccent(target, value);
    setLocal(value);
    stopSpeaking();
    // Preview the new accent right away (must run inside the tap for iOS audio).
    speak(SAMPLE[target] ?? SAMPLE.en, value === "auto" ? info.locale : value, rate);
    toast.success(`${t("accentSaved")}: ${options.find((o) => o.value === value)?.label ?? value}`);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative shrink-0">
      <button aria-label={t("accent")} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} title={`${t("accent")}: ${current.label}`}
        className={cn("flex min-h-11 min-w-11 items-center gap-1 rounded-lg border-2 px-2 py-1 text-sm", open ? "border-primary bg-accent" : "border-border")}>
        <span aria-hidden className="text-lg leading-none">{current.flag}</span>
        <span className="hidden text-xs min-[380px]:inline">{accent === "auto" ? "Auto" : accent.slice(3)}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border-2 border-border bg-card p-2 shadow-xl animate-in zoom-in-95">
          <p className="px-2 pb-2 pt-1 text-xs font-extrabold uppercase text-muted-foreground">{t("accent")} · {info.flag} {langName(target, native)}</p>
          {options.map((o) => (
            <button key={o.value} role="menuitemradio" aria-checked={o.value === accent} onClick={() => pick(o.value)}
              className={cn("flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left text-sm font-bold transition", o.value === accent ? "bg-accent text-accent-foreground" : "hover:bg-muted")}>
              <span aria-hidden className="text-lg">{o.flag}</span><span className="flex-1">{o.label}</span>{o.value === accent && <Check className="h-4 w-4" />}
            </button>
          ))}
          <button role="menuitem" onClick={() => { setOpen(false); onOpenSettings(); }} className="mt-1 flex w-full items-center gap-2 rounded-xl border-t-2 border-border px-2 py-2.5 text-left text-sm font-bold text-muted-foreground hover:bg-muted">
            <SettingsIcon className="h-4 w-4" />{t("allSettings")}
          </button>
        </div>
      )}
    </div>
  );
}
