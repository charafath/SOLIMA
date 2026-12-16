import Image from "next/image";
import { Icon, type IconName } from "./icons";
import { isRemote } from "@/lib/slots";

type Props = {
  eyebrow: string;
  title: React.ReactNode;
  text?: string;
  image: string;
  /** Puces courtes sous le titre (ex. lieux, chiffres réels). */
  chips?: { icon: IconName; label: string }[];
  children?: React.ReactNode;
};

/** Bannière photo commune aux pages intérieures : une phrase, des repères visuels, pas de pavé de texte. */
export default function PageHero({ eyebrow, title, text, image, chips, children }: Props) {
  return (
    <section className="relative isolate overflow-hidden bg-[#0b1730] text-white">
      <Image src={image} alt="" unoptimized={isRemote(image)} fill priority sizes="100vw" className="-z-10 object-cover opacity-45" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1730] via-[#0b1730]/85 to-[#0b1730]/30" aria-hidden="true" />
      <div className="absolute -bottom-10 -right-10 -z-10 h-24 w-24 rounded-tl-[70px] bg-solima-red/80 sm:-bottom-16 sm:-right-16 sm:h-56 sm:w-56 sm:rounded-tl-[120px]" aria-hidden="true" />
      <div className="mx-auto max-w-6xl px-5 pb-10 pt-9 sm:px-4 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-red-300">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-balance font-display text-[1.6rem] font-extrabold leading-[1.2] sm:text-5xl sm:leading-tight">{title}</h1>
        {text && <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:mt-4 sm:text-base">{text}</p>}
        {chips && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c.label} className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold ring-1 ring-white/20 backdrop-blur-sm">
                <Icon name={c.icon} className="h-4 w-4 text-red-300" /> {c.label}
              </li>
            ))}
          </ul>
        )}
        {children && <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">{children}</div>}
      </div>
    </section>
  );
}
