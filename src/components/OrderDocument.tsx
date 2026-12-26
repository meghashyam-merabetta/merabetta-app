import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  checkOrderInvoiceAvailability,
  fetchOrderInvoicePdf,
  formatInvoiceDownloadError,
  getInvoicePrecheck,
  invoiceCacheKey,
  type InvoiceAvailabilityState,
} from '../services/order-invoice';
import { useStore, type Order } from '../services/store';
import { PaymentReceipt } from './PaymentReceipt';
import { ResponsiveText as Text } from './ResponsiveText';
import { Button, Icon, IconButton } from './ui';
import { colors, s } from '../theme';

export function OrderDocument({ order, revision = 0 }: { order: Order; revision?: number }) {
  const { account } = useStore();
  const accountId = account?.user.id ?? '';
  const precheck = getInvoicePrecheck(order);
  const orderKey = invoiceCacheKey(accountId, order);

  const [availability, setAvailability] = useState<InvoiceAvailabilityState>({ status: 'idle' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{ uri: string; filename: string } | null>(null);
  const downloadLock = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const runCheck = useCallback(
    async (force = false) => {
      if (precheck.kind !== 'check_backend') return;
      setAvailability({ status: 'checking' });
      const result = await checkOrderInvoiceAvailability(accountId, order, force);
      if (mounted.current) {
        setAvailability(result);
      }
    },
    [accountId, order, precheck.kind],
  );

  useEffect(() => {
    setError('');
    if (precheck.kind !== 'check_backend') {
      setAvailability({ status: 'idle' });
      return;
    }
    void runCheck(revision > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderKey, revision, precheck.kind]);

  useEffect(() => {
    const current = preview?.uri;
    return () => {
      if (!current) return;
      if (Platform.OS === 'web') {
        URL.revokeObjectURL(current);
      } else {
        void FileSystem.deleteAsync(current, { idempotent: true }).catch(() => {});
      }
    };
  }, [preview]);

  if (precheck.kind === 'hidden') {
    return <PaymentReceipt order={order} />;
  }

  if (precheck.kind === 'awaiting_delivery' || precheck.kind === 'unavailable') {
    return (
      <View style={styles.wrap}>
        <PaymentReceipt order={order} />
        <View style={styles.noticeRow}>
          <Icon
            name={precheck.kind === 'awaiting_delivery' ? 'time-outline' : 'information-circle-outline'}
            size={16}
            color={colors.muted}
          />
          <Text style={[s.muted, { flex: 1 }]}>{precheck.message}</Text>
        </View>
      </View>
    );
  }

  if (availability.status === 'idle' || availability.status === 'checking') {
    return <PaymentReceipt order={order} />;
  }

  if (availability.status === 'unavailable') {
    return (
      <View style={styles.wrap}>
        <PaymentReceipt order={order} />
        <View style={styles.noticeRow}>
          <Icon name="information-circle-outline" size={16} color={colors.muted} />
          <Text style={[s.muted, { flex: 1 }]}>{availability.message}</Text>
        </View>
      </View>
    );
  }

  if (availability.status === 'error') {
    return (
      <View style={styles.wrap}>
        <PaymentReceipt order={order} />
        <Text accessibilityRole="alert" style={s.error}>
          {availability.message}
        </Text>
        <Button secondary label="Retry invoice check" onPress={() => void runCheck(true)} />
      </View>
    );
  }

  const isTestInvoice = availability.isTestInvoice;

  const sharePdf = async (uri: string, filename: string) => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: filename,
          UTI: 'com.adobe.pdf',
        });
      }
    } catch {
      // Ignore user cancellation of share sheet.
    }
  };

  const open = async () => {
    if (downloadLock.current || busy) return;
    downloadLock.current = true;
    setBusy(true);
    setError('');
    try {
      const { base64, filename } = await fetchOrderInvoicePdf(order.id, isTestInvoice);
      if (Platform.OS === 'web') {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = filename;
        document.body.appendChild(link);
        try {
          link.click();
        } finally {
          link.remove();
        }
        if (mounted.current) setPreview({ uri: blobUrl, filename });
      } else {
        if (!FileSystem.cacheDirectory) throw new Error('Invoice storage is unavailable.');
        const uri = `${FileSystem.cacheDirectory}${filename}`;
        await FileSystem.writeAsStringAsync(uri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        if (Platform.OS === 'android') {
          const { startActivityAsync } = await import('expo-intent-launcher');
          const contentUri = await FileSystem.getContentUriAsync(uri);
          try {
            await startActivityAsync('android.intent.action.VIEW', {
              data: contentUri,
              type: 'application/pdf',
              flags: 1,
            });
          } catch {
            if (await Sharing.isAvailableAsync()) {
              await sharePdf(uri, filename);
            } else {
              await FileSystem.deleteAsync(uri, { idempotent: true });
              throw new Error('Install a PDF viewer to open the invoice.');
            }
          }
          if (mounted.current) setPreview({ uri, filename });
        } else if (mounted.current) {
          setPreview({ uri, filename });
        }
      }
    } catch (e) {
      const formatted = formatInvoiceDownloadError(e);
      if (mounted.current) {
        if (formatted.markUnavailable) {
          setAvailability({
            status: 'unavailable',
            isTestInvoice,
            message: formatted.message,
          });
        } else {
          setError(formatted.message);
        }
      }
    } finally {
      downloadLock.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      {isTestInvoice && (
        <View style={styles.testBanner}>
          <View style={styles.testBadge}>
            <Text style={styles.testBadgeText}>TEST INVOICE</Text>
          </View>
          <Text style={styles.testNotice}>Not valid for tax purposes</Text>
        </View>
      )}
      <Button
        secondary
        label={isTestInvoice ? 'Download Test Invoice' : 'Download Invoice'}
        loading={busy}
        disabled={busy}
        onPress={() => void open()}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Modal
        visible={!!preview && Platform.OS !== 'android'}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setPreview(null)}
      >
        <SafeAreaProvider>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
            <View style={styles.modalHeader}>
              <Text style={s.heading} numberOfLines={1}>
                {isTestInvoice ? 'Test Invoice' : 'Invoice'}
              </Text>
              <View style={styles.modalActions}>
                {!!preview && Platform.OS !== 'web' && (
                  <IconButton
                    name="share-outline"
                    label="Share or save invoice"
                    onPress={() => void sharePdf(preview.uri, preview.filename)}
                  />
                )}
                <IconButton
                  name="close"
                  label="Close invoice"
                  onPress={() => setPreview(null)}
                />
              </View>
            </View>
            {!!preview &&
              (Platform.OS === 'web' ? (
                <iframe
                  title="Invoice PDF"
                  src={preview.uri}
                  style={{ flex: 1, width: '100%', border: 0 }}
                />
              ) : (
                <WebView
                  source={{ uri: preview.uri }}
                  originWhitelist={['file://*']}
                  allowingReadAccessToURL={preview.uri}
                  javaScriptEnabled={false}
                  onShouldStartLoadWithRequest={(event) =>
                    event.url === preview.uri || event.url === 'about:blank'
                  }
                  style={{ flex: 1 }}
                />
              ))}
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: 12,
    gap: 8,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  testBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#FFF6E8',
    borderWidth: 1,
    borderColor: '#F3D49C',
  },
  testBadge: {
    backgroundColor: '#B45309',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  testBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  testNotice: {
    color: '#78350F',
    fontSize: 12,
    fontWeight: '600',
  },
  modalHeader: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
