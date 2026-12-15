export type MediaKind = "image" | "gallery" | "video";

export interface ActionMediaItem {
  id: number | string;
  title: string;
  excerpt?: string | null;
  media_type: MediaKind;
  cover_image_url?: string | null;
  gallery_urls?: string[] | null;
  video_url?: string | null;
  location?: string | null;
  published_at?: string | null;
}
