import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { ApiError, request } from "./customer-api";

const STORAGE_KEY = "merabetta-push-installation-v1";

export type PushInstallationState = {
  installationId?: string;
  installationToken?: string;
  marketingOptIn?: boolean;
  paused?: boolean;
  disabled?: boolean;
  linked?: boolean;
};

let syncQueue: Promise<void> = Promise.resolve();
function serialize<T>(work: () => Promise<T>): Promise<T> {
  const next = syncQueue.then(work, work);
  syncQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function makeUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function readPushInstallation(): Promise<PushInstallationState> {
  if (Platform.OS === "web") return {};
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PushInstallationState) : {};
  } catch {
    return {};
  }
}

async function savePushInstallation(next: PushInstallationState): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors so auth/checkout flows are never blocked.
  }
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("default", {
    name: "Merabetta Updates",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#8752a1",
  });
}

export async function getNativePushStatus(): Promise<
  "granted" | "denied" | "undetermined" | "unsupported"
> {
  if (Platform.OS === "web" || !Device.isDevice) return "unsupported";
  const perms = await Notifications.getPermissionsAsync();
  if (perms.granted) return "granted";
  return perms.canAskAgain ? "undetermined" : "denied";
}

export async function syncPushDevice({
  signedIn,
  askPermission = false,
  marketingOptIn: marketingOptInOverride,
}: {
  signedIn: boolean;
  askPermission?: boolean;
  marketingOptIn?: boolean;
}): Promise<{
  status: "granted" | "denied" | "undetermined" | "unsupported";
  paused: boolean;
  marketingOptIn: boolean;
}> {
  return serialize(async () => {
    const current = await readPushInstallation();
    const paused = current.paused === true;
    const marketingOptIn =
      typeof marketingOptInOverride === "boolean"
        ? marketingOptInOverride
        : current.marketingOptIn === true;

    if (Platform.OS === "web" || !Device.isDevice) {
      return { status: "unsupported", paused, marketingOptIn };
    }

    await ensureAndroidChannel();

    let perms = await Notifications.getPermissionsAsync();
    if (!perms.granted && askPermission && perms.canAskAgain) {
      perms = await Notifications.requestPermissionsAsync();
    }

    const status = perms.granted
      ? "granted"
      : perms.canAskAgain
        ? "undetermined"
        : "denied";

    const hasProof = Boolean(current.installationId && current.installationToken);

    if (!perms.granted || paused) {
      if (hasProof && !current.disabled) {
        try {
          await request(
            "/push-devices/unregister",
            "POST",
            { installationId: current.installationId },
            { "X-Installation-Token": current.installationToken! },
          );
          await savePushInstallation({ ...current, disabled: true });
        } catch {
          // Will retry on next sync.
        }
      }
      return { status, paused, marketingOptIn };
    }

    const deviceToken = await Notifications.getDevicePushTokenAsync();
    const fcmToken =
      typeof deviceToken.data === "string"
        ? deviceToken.data
        : String(deviceToken.data ?? "");
    if (!fcmToken.trim()) {
      return { status, paused, marketingOptIn };
    }

    let installation = { ...current };
    const installationId = installation.installationId ?? makeUuid();
    if (signedIn || !installation.installationId) {
      installation = {
        ...installation,
        installationId,
        linked: signedIn || installation.linked,
      };
      await savePushInstallation(installation);
    }

    const proofHeaders =
      installation.installationId && installation.installationToken
        ? { "X-Installation-Token": installation.installationToken }
        : undefined;

    try {
      const res = await request<{
        installationId: string;
        installationToken?: string;
      }>(
        "/push-devices/register",
        "POST",
        {
          installationId,
          platform: Platform.OS === "ios" ? "ios" : "android",
          fcmToken: fcmToken.trim(),
          notificationsEnabled: true,
          marketingOptIn,
        },
        proofHeaders,
      );

      if (
        res.installationId === installationId &&
        (!proofHeaders ||
          installation.disabled ||
          res.installationToken ||
          typeof marketingOptInOverride === "boolean")
      ) {
        await savePushInstallation({
          ...installation,
          installationId,
          disabled: false,
          marketingOptIn,
          linked: signedIn || installation.linked,
          installationToken:
            installation.installationToken ?? res.installationToken,
        });
      }
    } catch (error) {
      // Rotate unproven ID if server rejects an unowned/stale installationId.
      if (!proofHeaders && error instanceof ApiError && error.status === 403) {
        await savePushInstallation({
          marketingOptIn,
          paused,
        });
      }
      throw error;
    }

    return { status, paused, marketingOptIn };
  });
}

export async function setPushPreferences({
  paused,
  marketingOptIn,
  signedIn,
}: {
  paused?: boolean;
  marketingOptIn?: boolean;
  signedIn: boolean;
}) {
  const current = await readPushInstallation();
  await savePushInstallation({
    ...current,
    ...(paused !== undefined ? { paused } : {}),
    ...(marketingOptIn !== undefined ? { marketingOptIn } : {}),
  });
  return syncPushDevice({ signedIn, askPermission: paused === false });
}

export async function unlinkPushDevice(): Promise<void> {
  if (Platform.OS === "web") return;
  await serialize(async () => {
    const current = await readPushInstallation();
    if (!current.installationId || !current.installationToken) return;
    try {
      await request(
        "/push-devices/unlink",
        "POST",
        { installationId: current.installationId },
        { "X-Installation-Token": current.installationToken },
      );
    } catch {
      // Ignore unlink failures during logout so sign-out always completes.
    }
    await savePushInstallation({ ...current, linked: false });
  });
}
