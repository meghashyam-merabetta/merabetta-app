import React, { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import {
  CustomerNotification,
  NotificationPagination,
  notificationsApi,
} from "../services/notifications-api";
import {
  setPushPreferences,
  syncPushDevice,
} from "../services/push-device";
import { colors, s } from "../theme";
import { Button, Card, Empty, Icon, Loader } from "./ui";

type Props = {
  isSignedIn: boolean;
  onUnreadCountChange: (count: number) => void;
  onOpenNotification: (item: CustomerNotification) => void;
  onExploreOffers: () => void;
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationsScreen({
  isSignedIn,
  onUnreadCountChange,
  onOpenNotification,
  onExploreOffers,
}: Props) {
  const [pushStatus, setPushStatus] = useState<
    "granted" | "denied" | "undetermined" | "unsupported"
  >("undetermined");
  const [paused, setPaused] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [prefBusy, setPrefBusy] = useState(false);
  const [prefError, setPrefError] = useState("");

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [items, setItems] = useState<CustomerNotification[]>([]);
  const [pagination, setPagination] = useState<NotificationPagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const syncPrefs = useCallback(async () => {
    try {
      const state = await syncPushDevice({ signedIn: isSignedIn, askPermission: false });
      setPushStatus(state.status);
      setPaused(state.paused);
      setMarketingOptIn(state.marketingOptIn);
    } catch {
      // Non-fatal; keep existing local state.
    }
  }, [isSignedIn]);

  const loadInbox = useCallback(
    async (page = 1, append = false) => {
      if (!isSignedIn) {
        setItems([]);
        setLoading(false);
        return;
      }
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const [res, countRes] = await Promise.all([
          notificationsApi.list({ page, limit: 20, unreadOnly }),
          notificationsApi.unreadCount().catch(() => null),
        ]);
        setItems((prev) => (append ? [...prev, ...(res.data || [])] : res.data || []));
        setPagination(res.pagination || null);
        if (countRes && typeof countRes.unreadCount === "number") {
          onUnreadCountChange(countRes.unreadCount);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load notifications.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [isSignedIn, unreadOnly, onUnreadCountChange],
  );

  useEffect(() => {
    void syncPrefs();
  }, [syncPrefs]);

  useEffect(() => {
    void loadInbox(1, false);
  }, [loadInbox]);

  const handleEnablePush = async () => {
    if (prefBusy) return;
    setPrefBusy(true);
    setPrefError("");
    try {
      const next = await syncPushDevice({ signedIn: isSignedIn, askPermission: true });
      setPushStatus(next.status);
      setPaused(next.paused);
      setMarketingOptIn(next.marketingOptIn);
    } catch (e) {
      setPrefError(e instanceof Error ? e.message : "Could not enable push notifications.");
    } finally {
      setPrefBusy(false);
    }
  };

  const handleTogglePaused = async (enableDelivery: boolean) => {
    if (prefBusy) return;
    setPrefBusy(true);
    setPrefError("");
    try {
      const next = await setPushPreferences({
        paused: !enableDelivery,
        signedIn: isSignedIn,
      });
      setPushStatus(next.status);
      setPaused(next.paused);
      setMarketingOptIn(next.marketingOptIn);
    } catch (e) {
      setPrefError(e instanceof Error ? e.message : "Could not update notification settings.");
    } finally {
      setPrefBusy(false);
    }
  };

  const handleToggleMarketing = async (value: boolean) => {
    if (prefBusy) return;
    setPrefBusy(true);
    setPrefError("");
    try {
      const next = await setPushPreferences({
        marketingOptIn: value,
        signedIn: isSignedIn,
      });
      setPushStatus(next.status);
      setPaused(next.paused);
      setMarketingOptIn(next.marketingOptIn);
    } catch (e) {
      setPrefError(e instanceof Error ? e.message : "Could not update promotional preference.");
    } finally {
      setPrefBusy(false);
    }
  };

  const handleTapItem = async (item: CustomerNotification) => {
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, isRead: true } : row)),
      );
      try {
        await notificationsApi.markRead(item.id);
        const countRes = await notificationsApi.unreadCount().catch(() => null);
        if (countRes && typeof countRes.unreadCount === "number") {
          onUnreadCountChange(countRes.unreadCount);
        }
      } catch {
        // Ignore read-sync error during navigation.
      }
    }
    onOpenNotification(item);
  };

  const handleMarkAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((row) => ({ ...row, isRead: true })));
      onUnreadCountChange(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not mark all as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const hasUnread = items.some((i) => !i.isRead);

  return (
    <View style={{ gap: 16 }}>
      {/* Push Notification Settings Card */}
      {(pushStatus === "undetermined" || pushStatus === "denied") && (
        <Card>
          <View style={s.row}>
            <View style={styles.bellBadge}>
              <Icon name="notifications-outline" size={20} color={colors.purple} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.heading}>Push Notifications</Text>
              <Text style={s.muted}>
                {pushStatus === "denied"
                  ? "Blocked in phone settings"
                  : "Allow alerts for orders, lab reports & enquiries"}
              </Text>
            </View>
          </View>

          {pushStatus === "undetermined" && (
            <Button
              loading={prefBusy}
              label="Allow Push Notifications"
              onPress={handleEnablePush}
            />
          )}

          {pushStatus === "denied" && (
            <Button
              secondary
              label="Open Phone Settings"
              onPress={() => void Linking.openSettings().catch(() => {})}
            />
          )}

          {prefError ? <Text style={s.error}>{prefError}</Text> : null}
        </Card>
      )}

      {/* Filter & Mark All Read Bar */}
      <View style={styles.filterBar}>
        <View style={styles.filterChips}>
          {[
            { key: false, label: "All" },
            { key: true, label: "Unread" },
          ].map((tab) => {
            const active = unreadOnly === tab.key;
            return (
              <Pressable
                key={tab.label}
                accessibilityRole="button"
                onPress={() => setUnreadOnly(tab.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {hasUnread && (
          <Pressable
            accessibilityRole="button"
            disabled={markingAll}
            onPress={handleMarkAllRead}
          >
            <Text style={styles.markAllText}>
              {markingAll ? "Marking…" : "Mark all read"}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Notification Inbox List */}
      {loading ? (
        <Loader label="Loading notifications…" />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button secondary label="Retry" onPress={() => void loadInbox(1, false)} />
        </Card>
      ) : !items.length ? (
        <Empty
          title={unreadOnly ? "No unread notifications" : "No notifications yet"}
          description="Order updates, lab report alerts, and care offers will appear here."
          action="Explore offers"
          onPress={onExploreOffers}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => void handleTapItem(item)}
              style={[styles.notifCard, !item.isRead && styles.notifCardUnread]}
            >
              <View style={styles.notifHeader}>
                <View style={styles.notifTitleRow}>
                  {!item.isRead && <View style={styles.unreadDot} />}
                  <Text
                    style={[
                      styles.notifTitle,
                      !item.isRead && { color: colors.ink },
                    ]}
                    numberOfLines={2}
                  >
                    {item.title}
                  </Text>
                </View>
                <Text style={s.tiny}>{formatTime(item.createdAt)}</Text>
              </View>
              <Text style={s.muted}>{item.body}</Text>
            </Pressable>
          ))}

          {pagination?.hasNext && (
            <Button
              secondary
              loading={loadingMore}
              label="Load more"
              onPress={() => void loadInbox((pagination.page || 1) + 1, true)}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bellBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lavenderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f0e8f6",
  },
  switchTitle: { fontSize: 13.5, fontWeight: "600", color: colors.ink },
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  filterChips: { flexDirection: "row", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  chipText: { fontSize: 12.5, fontWeight: "600", color: colors.ink },
  chipTextActive: { color: "#fff" },
  markAllText: { fontSize: 12.5, fontWeight: "700", color: colors.purple },
  notifCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: "#f0eef8",
    gap: 6,
  },
  notifCardUnread: {
    backgroundColor: "#faf6fe",
    borderColor: "#d9c4ea",
  },
  notifHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  notifTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.orange,
  },
  notifTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: colors.muted,
  },
});
