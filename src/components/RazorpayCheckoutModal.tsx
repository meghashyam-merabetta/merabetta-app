import React, { useMemo } from "react";
import { Linking, Modal, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import type { RazorpayConfirmation, RazorpayLaunch } from "../services/senior-living-api";
import { colors } from "../theme";

type Props = {
  visible: boolean;
  launch: RazorpayLaunch | null;
  description: string;
  prefill?: { contact?: string; email?: string };
  onSuccess: (confirmation: RazorpayConfirmation) => void;
  onDismiss: () => void;
};

function buildCheckoutHtml(
  launch: RazorpayLaunch,
  description: string,
  prefill?: { contact?: string; email?: string }
): string {
  const options = {
    key: launch.key,
    order_id: launch.order_id,
    amount: launch.amount,
    currency: launch.currency,
    name: "Merabetta",
    description,
    prefill: prefill ?? {},
    retry: { enabled: false },
    theme: { color: colors.purple },
    modal: { confirm_close: true },
  };

  const optionsJson = JSON.stringify(options).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <style>
      body {
        margin: 0;
        padding: 24px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #ffffff;
        color: #1f2937;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        box-sizing: border-box;
        text-align: center;
      }
      .status { font-size: 14px; color: #6b7280; }
    </style>
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  </head>
  <body>
    <div class="status" id="status">Opening Razorpay checkout...</div>
    <script>
      (function () {
        function post(msg) {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify(msg));
          }
        }
        try {
          if (typeof Razorpay === "undefined") {
            document.getElementById("status").textContent = "Unable to load Razorpay checkout.";
            post({ type: "failed" });
            return;
          }
          var opts = ${optionsJson};
          opts.handler = function (response) {
            post({
              type: "success",
              payload: {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              }
            });
          };
          opts.modal = Object.assign({}, opts.modal, {
            ondismiss: function () {
              post({ type: "dismiss" });
            }
          });
          var rzp = new Razorpay(opts);
          rzp.on("payment.failed", function () {
            post({ type: "failed" });
          });
          rzp.open();
        } catch (err) {
          document.getElementById("status").textContent = "Could not open Razorpay checkout.";
          post({ type: "failed" });
        }
      })();
    </script>
  </body>
</html>`;
}

export function RazorpayCheckoutModal({
  visible,
  launch,
  description,
  prefill,
  onSuccess,
  onDismiss,
}: Props) {
  const html = useMemo(() => {
    if (!launch) return "";
    return buildCheckoutHtml(launch, description, prefill);
  }, [launch, description, prefill]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data);
      if (parsed?.type === "success" && parsed.payload) {
        onSuccess(parsed.payload as RazorpayConfirmation);
        return;
      }
      if (parsed?.type === "dismiss" || parsed?.type === "failed") {
        onDismiss();
      }
    } catch {
      onDismiss();
    }
  };

  return (
    <Modal visible={visible && Boolean(launch)} animationType="slide" onRequestClose={onDismiss}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Complete Payment</Text>
          <Pressable onPress={onDismiss} style={styles.closeBtn} hitSlop={8}>
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
        {launch ? (
          <WebView
            originWhitelist={["*"]}
            source={{ html, baseUrl: "https://checkout.razorpay.com" }}
            javaScriptEnabled
            domStorageEnabled
            onMessage={handleMessage}
            onShouldStartLoadWithRequest={(req) => {
              const url = req.url || "";
              if (
                url.startsWith("http://") ||
                url.startsWith("https://") ||
                url.startsWith("about:blank")
              ) {
                return true;
              }
              Linking.openURL(url).catch(() => {});
              return false;
            }}
            style={styles.webview}
          />
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  title: { fontSize: 16, fontWeight: "700", color: colors.ink },
  closeBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  closeText: { fontSize: 14, fontWeight: "600", color: colors.purple },
  webview: { flex: 1 },
});
