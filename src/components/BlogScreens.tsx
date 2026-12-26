import React, { useCallback, useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  BlogCategory,
  BlogPagination,
  BlogPostCard,
  BlogPostDetail,
  blogsApi,
  formatBlogDate,
} from "../services/blogs-api";
import { colors, s } from "../theme";
import { Button, Card, Empty, Icon, Loader, Search } from "./ui";

function authorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type HtmlBlock =
  | { kind: "heading" | "bullet" | "paragraph"; text: string }
  | { kind: "image"; uri: string };

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&hellip;/gi, "…")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function parseHtmlBlocks(html: string): HtmlBlock[] {
  if (!html) return [];
  const normalized = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<img[^>]*src=["']([^"']+)["'][^>]*>/gi, "\n\n##IMG##$1\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<(h[1-6])[^>]*>/gi, "\n\n##HEADING##")
    .replace(/<\/(h[1-6])>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "\n\n##BULLET##")
    .replace(/<\/(p|div|li|blockquote|section|article)>/gi, "\n\n")
    .replace(/<(p|div|blockquote|ul|ol)[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]{2,}/g, " ");

  return decodeEntities(normalized)
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk): HtmlBlock => {
      if (chunk.startsWith("##IMG##")) {
        return { kind: "image", uri: chunk.replace(/^##IMG##/, "").trim() };
      }
      if (chunk.startsWith("##HEADING##")) {
        return {
          kind: "heading",
          text: chunk.replace(/^##HEADING##\s*/, "").replace(/\s+/g, " ").trim(),
        };
      }
      if (chunk.startsWith("##BULLET##")) {
        return {
          kind: "bullet",
          text: chunk
            .replace(/^##BULLET##\s*/, "")
            .replace(/##(HEADING|BULLET)##\s*/g, "")
            .replace(/\s+/g, " ")
            .trim(),
        };
      }
      return {
        kind: "paragraph",
        text: chunk
          .replace(/##(HEADING|BULLET)##\s*/g, "")
          .replace(/\s+/g, " ")
          .trim(),
      };
    })
    .filter((b) => (b.kind === "image" ? Boolean(b.uri) : Boolean(b.text)));
}

export function BlogListScreen({
  onOpenPost,
}: {
  onOpenPost: (slug: string) => void;
}) {
  const [posts, setPosts] = useState<BlogPostCard[]>([]);
  const [featured, setFeatured] = useState<BlogPostCard | null>(null);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [pagination, setPagination] = useState<BlogPagination | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    blogsApi
      .categories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const load = useCallback(
    async (page = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const hasFilters = Boolean(selectedCategory || q.trim() || page > 1);
        const [listRes, featRes] = await Promise.all([
          blogsApi.list({
            page,
            limit: 12,
            category: selectedCategory || undefined,
            q: q.trim() || undefined,
          }),
          hasFilters
            ? Promise.resolve(null)
            : blogsApi.list({ limit: 1, featured: true }).catch(() => null),
        ]);
        const featPost = featRes?.data?.[0] ?? null;
        if (!append) setFeatured(hasFilters ? null : featPost);
        const nextItems = (listRes.data || []).filter(
          (item) => !featPost || hasFilters || item.id !== featPost.id,
        );
        setPosts((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setPagination(listRes.pagination || null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load blog articles.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [selectedCategory, q],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void load(1, false);
    }, q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, q]);

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 2 }}>
        <Text style={s.title}>Health &amp; Wellness Blog</Text>
        <Text style={s.muted}>
          Practical guides on healthy ageing, mobility, nutrition &amp; senior care
        </Text>
      </View>

      <Search
        value={q}
        onChange={setQ}
        placeholder="Search articles, topics, or care guides..."
      />

      {categories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => setSelectedCategory("")}
            style={[styles.filterChip, !selectedCategory && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, !selectedCategory && styles.filterTextActive]}>
              All
            </Text>
          </Pressable>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <Pressable
                key={cat.id}
                accessibilityRole="button"
                onPress={() => setSelectedCategory(cat.slug)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {loading ? (
        <Loader label="Loading articles…" />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button secondary label="Retry" onPress={() => void load(1, false)} />
        </Card>
      ) : !featured && !posts.length ? (
        <Empty
          title="No articles found"
          description="Try clearing your search or choosing another category."
          action="Reset filters"
          onPress={() => {
            setQ("");
            setSelectedCategory("");
          }}
        />
      ) : (
        <View style={{ gap: 16 }}>
          {featured && (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenPost(featured.slug)}
              style={styles.featuredCard}
            >
              {featured.featured_media_url ? (
                <Image
                  source={{ uri: featured.featured_media_url }}
                  style={styles.cardThumb}
                />
              ) : null}
              <View style={styles.cardBody}>
                <View style={styles.eyebrowPill}>
                  <Text style={styles.eyebrowText}>
                    FEATURED GUIDE{featured.category ? ` · ${featured.category.name.toUpperCase()}` : ""}
                  </Text>
                </View>
                <Text style={styles.featuredTitle}>{featured.title}</Text>
                {!!featured.excerpt && (
                  <Text style={s.muted} numberOfLines={3}>
                    {featured.excerpt}
                  </Text>
                )}
                <View style={styles.metaRow}>
                  <Text style={s.tiny}>By {featured.author_name}</Text>
                  {!!featured.published_at && (
                    <Text style={s.tiny}>· {formatBlogDate(featured.published_at)}</Text>
                  )}
                  <Text style={s.tiny}>· {featured.reading_time_minutes} min read</Text>
                </View>
                <View style={styles.ctaPill}>
                  <Text style={styles.ctaPillText}>Read full guide</Text>
                  <Icon name="arrow-forward" size={14} color="#fff" />
                </View>
              </View>
            </Pressable>
          )}

          {posts.map((post) => {
            const dateLabel = formatBlogDate(post.published_at);
            return (
              <Pressable
                key={post.id}
                accessibilityRole="button"
                onPress={() => onOpenPost(post.slug)}
                style={styles.card}
              >
                {post.featured_media_url ? (
                  <Image
                    source={{ uri: post.featured_media_url }}
                    style={styles.cardThumb}
                  />
                ) : (
                  <View style={styles.thumbPlaceholder}>
                    <Icon name="book-outline" size={34} color={colors.purple} />
                  </View>
                )}

                <View style={styles.cardBody}>
                  <View style={styles.cardTopMeta}>
                    <View style={styles.catBadge}>
                      <Text style={styles.catBadgeText}>
                        {post.category?.name || "Senior Wellness"}
                      </Text>
                    </View>
                    <Text style={s.tiny}>{post.reading_time_minutes} min read</Text>
                  </View>

                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {post.title}
                  </Text>

                  {!!post.excerpt && (
                    <Text style={s.muted} numberOfLines={2}>
                      {post.excerpt}
                    </Text>
                  )}

                  <View style={styles.cardFooter}>
                    <View style={styles.authorChip}>
                      <View style={styles.authorAvatar}>
                        <Text style={styles.authorAvatarText}>
                          {authorInitials(post.author_name)}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.authorName}>{post.author_name}</Text>
                        {!!dateLabel && <Text style={s.tiny}>{dateLabel}</Text>}
                      </View>
                    </View>
                    <Text style={styles.readMoreText}>Read article →</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}

          {pagination && pagination.page < pagination.total_pages && (
            <Button
              secondary
              loading={loadingMore}
              label="Load more articles"
              onPress={() => void load(pagination.page + 1, true)}
            />
          )}
        </View>
      )}
    </View>
  );
}

export function BlogDetailScreen({
  slug,
  onOpenPost,
  onOpenProduct,
}: {
  slug: string;
  onOpenPost: (slug: string) => void;
  onOpenProduct: (productId: string) => void;
}) {
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await blogsApi.detail(slug);
      setPost(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load article.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Loader label="Loading article…" />;

  if (error || !post) {
    return (
      <Card>
        <Text style={s.error}>{error || "Article not found."}</Text>
        <Button secondary label="Retry" onPress={load} />
      </Card>
    );
  }

  const blocks = parseHtmlBlocks(post.content_html);
  const dateLabel = formatBlogDate(post.published_at);

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 10 }}>
        <View style={styles.cardTopMeta}>
          <View style={styles.catBadge}>
            <Text style={styles.catBadgeText}>
              {post.category?.name || "Senior Wellness"}
            </Text>
          </View>
          <Text style={s.tiny}>{post.reading_time_minutes} min read</Text>
        </View>

        <Text style={styles.detailTitle}>{post.title}</Text>

        <View style={styles.authorChip}>
          <View style={styles.authorAvatar}>
            <Text style={styles.authorAvatarText}>{authorInitials(post.author_name)}</Text>
          </View>
          <View>
            <Text style={styles.authorName}>{post.author_name}</Text>
            {!!dateLabel && <Text style={s.tiny}>Published {dateLabel}</Text>}
          </View>
        </View>
      </View>

      {post.featured_media_url ? (
        <Image source={{ uri: post.featured_media_url }} style={styles.detailHeroImg} />
      ) : null}

      <Card>
        <View style={{ gap: 12 }}>
          {blocks.map((block, idx) => {
            if (block.kind === "image") {
              return (
                <Image
                  key={idx}
                  source={{ uri: block.uri }}
                  style={styles.detailInlineImg}
                />
              );
            }
            if (block.kind === "heading") {
              return (
                <Text key={idx} style={styles.articleHeading}>
                  {block.text}
                </Text>
              );
            }
            if (block.kind === "bullet") {
              return (
                <Text key={idx} style={styles.articleBody}>
                  •  {block.text}
                </Text>
              );
            }
            return (
              <Text key={idx} style={styles.articleBody}>
                {block.text}
              </Text>
            );
          })}
        </View>
      </Card>

      {post.tags?.length > 0 && (
        <View style={styles.tagsWrap}>
          {post.tags.map((tag) => (
            <View key={tag} style={styles.tagPill}>
              <Text style={styles.tagText}>#{tag}</Text>
            </View>
          ))}
        </View>
      )}

      {post.related_products?.length > 0 && (
        <View style={{ gap: 10 }}>
          <Text style={s.heading}>Recommended Care Products</Text>
          {post.related_products.map((prod) => (
            <Pressable
              key={prod.id}
              accessibilityRole="button"
              onPress={() => onOpenProduct(prod.productId || prod.id)}
            >
              <Card>
                <View style={s.row}>
                  {prod.image ? (
                    <Image
                      source={{ uri: prod.image }}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 12,
                        backgroundColor: colors.lavenderLight,
                      }}
                    />
                  ) : null}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.heading} numberOfLines={2}>
                      {prod.name}
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: colors.accent }}>
                      ₹{prod.price.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <Icon name="chevron-forward" size={18} color={colors.purple} />
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}

      {post.related_posts?.length > 0 && (
        <View style={{ gap: 10 }}>
          <Text style={s.heading}>Related Guides</Text>
          {post.related_posts.map((rel) => (
            <Pressable
              key={rel.id}
              accessibilityRole="button"
              onPress={() => onOpenPost(rel.slug)}
            >
              <Card>
                <Text style={s.heading} numberOfLines={2}>
                  {rel.title}
                </Text>
                <Text style={s.tiny}>
                  {rel.reading_time_minutes} min read
                  {rel.published_at ? ` · ${formatBlogDate(rel.published_at)}` : ""}
                </Text>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.line,
  },
  filterChipActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  filterText: { fontSize: 12, fontWeight: "600", color: colors.ink },
  filterTextActive: { color: "#fff" },
  featuredCard: {
    backgroundColor: "#f8f3fc",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#d9c4ea",
    overflow: "hidden",
  },
  eyebrowPill: {
    alignSelf: "flex-start",
    backgroundColor: "#fff4ec",
    borderWidth: 1,
    borderColor: "#f6d3bf",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  eyebrowText: { fontSize: 10.5, fontWeight: "700", color: colors.orange, letterSpacing: 0.6 },
  featuredTitle: { fontSize: 19, fontWeight: "800", color: colors.ink, lineHeight: 25 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  ctaPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.orange,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 9,
    marginTop: 2,
  },
  ctaPillText: { fontSize: 13, fontWeight: "700", color: "#fff" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#e5d9ee",
    overflow: "hidden",
  },
  cardThumb: { width: "100%", aspectRatio: 16 / 9, resizeMode: "cover", backgroundColor: "#f4edf9" },
  thumbPlaceholder: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#f4edf9",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { padding: 16, gap: 10 },
  cardTopMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  catBadge: {
    backgroundColor: colors.lavenderLight,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  catBadgeText: { fontSize: 11.5, fontWeight: "700", color: colors.purple },
  cardTitle: { fontSize: 17, fontWeight: "700", color: colors.ink, lineHeight: 23 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0e8f6",
  },
  authorChip: { flexDirection: "row", alignItems: "center", gap: 8 },
  authorAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.lavender,
    alignItems: "center",
    justifyContent: "center",
  },
  authorAvatarText: { fontSize: 11, fontWeight: "800", color: colors.purple },
  authorName: { fontSize: 12.5, fontWeight: "600", color: colors.ink },
  readMoreText: { fontSize: 12.5, fontWeight: "700", color: colors.orange },
  detailTitle: { fontSize: 22, fontWeight: "800", color: colors.ink, lineHeight: 29 },
  detailHeroImg: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 20,
    resizeMode: "cover",
    backgroundColor: "#f4edf9",
  },
  detailInlineImg: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 16,
    resizeMode: "cover",
    backgroundColor: "#f4edf9",
  },
  articleHeading: { fontSize: 17, fontWeight: "700", color: colors.ink, marginTop: 4 },
  articleBody: { fontSize: 14.5, color: colors.ink, lineHeight: 23 },
  tagsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tagPill: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  tagText: { fontSize: 12, fontWeight: "600", color: colors.purple },
});
