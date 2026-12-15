/* eslint-disable @next/next/no-img-element -- les visuels viennent du disque média (domaine variable), comme dans ActionMediaFeed */
import Link from "next/link";
import { SERVER_API_URL } from "@/lib/server-api";
import { getEmbedVideoUrl } from "@/lib/video";
import { DEMO_NEWS, withDemo } from "@/lib/demo-content";
import Reveal from "./Reveal";
import { Icon } from "./icons";

type NewsPost = {
  id: number;
  title: string;
  category: string | null;
  location: string | null;
  excerpt: string;
  cover_image_url: string | null;
  media_type?: "image" | "video" | "gallery";
  video_url?: string | null;
  published_at: string | null;
};

async function getNews(): Promise<NewsPost[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/news`, { next: { revalidate: 60 } });
    return res.ok ? ((await res.json()) as NewsPost[]) : [];
  } catch {
    return [];
  }
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";
}

// Image permanente de chaque emplacement : une vraie publication sans photo garde le visuel de sa place.
const SLOT_IMAGES = DEMO_NEWS.map((d) => d.cover_image_url);

/** Visuel : photo réelle, miniature YouTube, sinon image permanente de l'emplacement (jamais d'image cassée). */
function visual(post: NewsPost, slot: number): string | null {
  if (post.cover_image_url) return post.cover_image_url;
  const id = getEmbedVideoUrl(post.video_url)?.split("youtube-nocookie.com/embed/")[1];
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : SLOT_IMAGES[slot] ?? null;
}

function NewsCard({ post, slot, featured = false }: { post: NewsPost; slot: number; featured?: boolean }) {
  const img = visual(post, slot);
  const isVideo = post.media_type === "video";
  return (
    <Link href="/actions" className={`group flex w-full overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-soft ${featured ? "flex-col" : "flex-col sm:flex-row"}`}>
      <span className={`relative block shrink-0 overflow-hidden bg-gradient-to-br from-[#0b1730] to-solima-red ${featured ? "h-56 sm:h-72 lg:h-auto lg:min-h-[280px] lg:flex-1" : "h-40 sm:h-auto sm:w-40"}`}>
        {img
          ? <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          : <span className="absolute inset-0 grid place-items-center text-white/80"><Icon name="heart" className="h-10 w-10" /></span>}
        {isVideo && <span className="absolute inset-0 grid place-items-center"><span className="grid h-12 w-12 place-items-center rounded-full border-2 border-white bg-black/40 text-white backdrop-blur-sm"><Icon name="play" className="ml-0.5 h-5 w-5" /></span></span>}
      </span>
      <span className={`flex flex-1 flex-col ${featured ? "p-6" : "p-4"}`}>
        <span className="flex flex-wrap items-center gap-2 text-xs">
          {post.category && <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-semibold text-solima-red">{post.category}</span>}
          {post.location && <span className="flex items-center gap-1 text-slate-500"><Icon name="pin" className="h-3.5 w-3.5" />{post.location}</span>}
        </span>
        <span className={`mt-2 block font-bold leading-snug text-solima-ink group-hover:text-solima-red ${featured ? "text-xl" : "line-clamp-2 text-sm"}`}>{post.title}</span>
        {post.excerpt && <span className={`mt-1.5 block text-slate-600 ${featured ? "text-sm leading-relaxed" : "line-clamp-2 text-xs"}`}>{post.excerpt}</span>}
        <span className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-400">
          <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
          {featured && <span className="font-semibold text-solima-red">Voir plus →</span>}
        </span>
      </span>
    </Link>
  );
}

/** Actualités de l'accueil : la mise en page s'adapte seule au nombre de publications (1 à 4). */
export default async function NewsFeed() {
  const posts = withDemo(await getNews(), DEMO_NEWS).slice(0, 4);
  if (!posts.length) return null;
  const [first, ...rest] = posts;

  return (
    <section aria-labelledby="news-title" className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-solima-red">Journal de terrain</p>
          <h2 id="news-title" className="mt-1 font-display text-2xl font-extrabold text-solima-ink sm:text-3xl">Actualités importantes</h2>
        </div>
        <Link href="/actions" className="text-sm font-semibold text-solima-red hover:underline">Photos &amp; vidéos →</Link>
      </div>
      <div className={`mt-6 grid gap-5 ${rest.length ? "lg:grid-cols-2" : ""}`}>
        <Reveal className={`flex ${rest.length ? "lg:row-span-3" : ""}`}><NewsCard post={first} slot={0} featured /></Reveal>
        {rest.map((post, i) => <Reveal key={post.id} delay={(i + 1) * 120} className="flex"><NewsCard post={post} slot={i + 1} /></Reveal>)}
      </div>
    </section>
  );
}
