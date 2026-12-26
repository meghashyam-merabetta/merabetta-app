import { request } from "./customer-api";

export const NOTIFICATIONS_UI_ENABLED = true;

export type CustomerNotification = {
  id: string;
  eventId: string;
  eventType: string;
  entityType: string;
  entityId: string;
  title: string;
  body: string;
  actionUrl: string | null;
  metadata?: Record<string, unknown>;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
};

export type NotificationPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
};

export type NotificationListResponse = {
  data: CustomerNotification[];
  pagination: NotificationPagination;
};

export const notificationsApi = {
  list: ({
    page = 1,
    limit = 20,
    unreadOnly = false,
  }: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  } = {}) => {
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("limit", String(limit));
    if (unreadOnly) qs.set("unreadOnly", "true");
    return request<NotificationListResponse>(`/notifications?${qs.toString()}`);
  },

  unreadCount: () =>
    request<{ unreadCount: number }>("/notifications/unread-count"),

  markRead: (notificationId: string) =>
    request<{ data: CustomerNotification }>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      "PATCH",
      {},
    ),

  markAllRead: () =>
    request<{ updatedCount: number }>("/notifications/read-all", "PATCH", {}),
};
