export type MediaKind = "image" | "video" | "gallery";

export interface ActionMediaItem {
  id: number | string;
  title: string;
  slug?: string;
  category?: string | null;
  location?: string | null;
  excerpt?: string;
  media_type: MediaKind;
  cover_image_url?: string | null;
  video_url?: string | null;
  gallery_urls?: string[];
  published_at?: string | null;
  /** Commentaires du public déjà validés. */
  comments_count?: number;
}
