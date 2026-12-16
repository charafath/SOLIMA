"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

type Lang = "fr" | "en";
type Win = Window & { solimaGoogleInit?: () => void; google?: { translate: { TranslateElement: new (o: object, id: string) => unknown } } };

// Google Traduction (gratuit, sans clé) lit la langue voulue dans le cookie « googtrans ».
const readLang = (): Lang => (/(^|;\s*)googtrans=\/fr\/en/.test(document.cookie) ? "en" : "fr");

let googleLoaded = false;
/** Chargé uniquement quand le visiteur a choisi l'anglais : sinon aucun appel à Google. */
function loadGoogleTranslate() {
  if (googleLoaded) return;
  googleLoaded = true;
  // Google remplace les textes par des <font> : sans ce correctif React plante en retirant un nœud déplacé.
  const remove = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    return child.parentNode === this ? (remove.call(this, child) as T) : child;
  };
  const insert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    return ref && ref.parentNode !== this ? node : (insert.call(this, node, ref) as T);
  };
  const w = window as Win;
  const holder = document.createElement("div");
  holder.id = "google-translate-holder";
  holder.hidden = true;
  document.body.appendChild(holder);
  w.solimaGoogleInit = () => w.google && new w.google.translate.TranslateElement({ pageLanguage: "fr", includedLanguages: "en,fr", autoDisplay: false }, holder.id);
  const s = document.createElement("script");
  s.src = "https://translate.google.com/translate_a/element.js?cb=solimaGoogleInit";
  s.async = true;
  document.body.appendChild(s);
}

function switchLang(lang: Lang) {
  const past = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  if (lang === "en") document.cookie = "googtrans=/fr/en; path=/; max-age=31536000; SameSite=Lax";
  else for (const d of ["", `; domain=${location.hostname}`, `; domain=.${location.hostname}`]) document.cookie = `googtrans=; path=/${d}; ${past}`;
  location.reload();
}

/** Texte lisible de la page (contenu principal visible, sans éléments masqués), découpé en phrases courtes. */
function pageSentences(): string[] {
  const main = document.querySelector("main");
  if (!main) return [];
  const parts: string[] = [];
  let lastBlock: Element | null = null;
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    const text = n.textContent?.replace(/\s+/g, " ").trim();
    if (!el || !text || el.closest("[aria-hidden=true],script,style,noscript,.sr-only") || !el.getClientRects().length) continue;
    const block = el.closest("p,h1,h2,h3,h4,li,dt,dd,a,button,label,figcaption,blockquote,td,th");
    parts.push(block !== lastBlock && parts.length && !/[.!?:…]$/.test(parts[parts.length - 1]) ? `. ${text}` : ` ${text}`);
    lastBlock = block;
  }
  // Les navigateurs coupent les phrases trop longues : morceaux de 200 caractères au plus.
  return (parts.join("").match(/[^.!?…]+[.!?…]*/g) ?? [])
    .flatMap((s) => s.match(/.{1,200}(\s|$)/g) ?? [])
    .map((s) => s.trim())
    .filter((s) => /\p{L}/u.test(s));
}

/** Choix de la langue (FR / EN) et lecture audio de la page, dans l'en-tête. */
export default function LanguageMenu() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("fr");
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // changement de page : la lecture de l'ancienne page s'arrête
  useEffect(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const l = readLang();
    setLang(l);
    if (l === "en") loadGoogleTranslate();
    setCanSpeak("speechSynthesis" in window);
    return () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  function toggleSpeech() {
    const synth = window.speechSynthesis;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const sentences = pageSentences();
    if (!sentences.length) return;
    const code = lang === "en" ? "en" : "fr";
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(code));
    synth.cancel();
    sentences.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = code === "en" ? "en-GB" : "fr-FR";
      if (voice) u.voice = voice;
      u.rate = 1;
      if (i === sentences.length - 1) u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      synth.speak(u);
    });
    setSpeaking(true);
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative notranslate" translate="no">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Langue (${lang === "en" ? "English" : "Français"}) et lecture audio`}
        data-lang-toggle
        className={`inline-flex h-10 items-center gap-1 rounded-full px-2 text-sm font-bold transition hover:bg-solima-pearl active:scale-95 sm:px-2.5 ${open ? "bg-solima-pearl text-solima-red" : "text-solima-ink"}`}
      >
        <span className="relative">
          <Icon name="globe" className="h-5 w-5" />
          {speaking && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse rounded-full bg-solima-red ring-2 ring-white" aria-hidden="true" />}
        </span>
        <span className="uppercase">{lang}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Langue et lecture audio"
          className="fixed inset-x-3 top-[4.25rem] z-50 animate-slide-down rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72"
        >
          <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">Langue du site</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {([["fr", "Français"], ["en", "English"]] as const).map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                data-lang-option={code}
                onClick={() => (lang === code ? setOpen(false) : switchLang(code))}
                className={`min-h-11 rounded-xl text-sm font-semibold transition ${lang === code ? "bg-solima-ink text-white" : "bg-slate-100 text-solima-ink hover:bg-slate-200"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {canSpeak && (
            <button type="button" onClick={toggleSpeech} data-speak className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-50 text-sm font-semibold text-solima-red transition hover:bg-red-100">
              <Icon name={speaking ? "close" : "play"} className="h-4 w-4" />
              {speaking ? (lang === "en" ? "Stop reading" : "Arrêter la lecture") : lang === "en" ? "Listen to this page" : "Écouter la page"}
            </button>
          )}
          <p className="mt-2 px-1 text-[11px] leading-snug text-slate-500">
            {lang === "en" ? "Automatic translation by Google Translate." : "Anglais : traduction automatique par Google Traduction."}
          </p>
        </div>
      )}
    </div>
  );
}
