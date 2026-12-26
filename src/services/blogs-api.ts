import { request } from "./customer-api";

export type BlogCategory = {
  id: string;
  name: string;
  slug: string;
  sort_order?: number;
  post_count?: number;
};

export type BlogPostCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  featured_media_url: string | null;
  featured_media_alt: string | null;
  author_name: string;
  tags: string[];
  is_featured: boolean;
  reading_time_minutes: number;
  published_at: string | null;
  updated_at: string;
  category: { id: string; name: string; slug: string } | null;
};

export type BlogRelatedProduct = {
  id: string;
  productId?: string;
  name: string;
  subtitle?: string;
  price: number;
  mrp?: number;
  image?: string;
  available?: boolean;
};

export type BlogPostDetail = BlogPostCard & {
  content_html: string;
  meta_title: string;
  meta_description: string | null;
  related_product_ids: string[];
  related_products: BlogRelatedProduct[];
  related_posts: BlogPostCard[];
};

export type BlogPagination = {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
};

export type BlogListResponse = {
  data: BlogPostCard[];
  pagination: BlogPagination;
};

export function formatBlogDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export const blogsApi = {
  list: ({
    page = 1,
    limit = 12,
    category,
    q,
    featured,
  }: {
    page?: number;
    limit?: number;
    category?: string;
    q?: string;
    featured?: boolean;
  } = {}) => {
    const qs = new URLSearchParams();
    if (page > 1) qs.set("page", String(page));
    qs.set("limit", String(limit));
    if (category?.trim()) qs.set("category", category.trim());
    if (q?.trim()) qs.set("q", q.trim());
    if (featured !== undefined) qs.set("featured", String(featured));
    const suffix = qs.toString();
    return request<BlogListResponse>(`/blogs${suffix ? `?${suffix}` : ""}`);
  },

  categories: () => request<{ data: BlogCategory[] }>("/blogs/categories"),

  detail: (slug: string) =>
    request<{ data: BlogPostDetail }>(`/blogs/${encodeURIComponent(slug)}`),
};
