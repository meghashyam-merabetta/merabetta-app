import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  seniorLivingApi,
  type SeniorLivingSubscriptionPurchase,
} from '../services/senior-living-api';
import {
  canDownloadSeniorLivingInvoice,
  formatSeniorLivingAmount,
  formatSeniorLivingDate,
  formatSeniorLivingInvoiceDownloadError,
  formatSeniorLivingPaymentStatus,
  formatSeniorLivingSubscriptionStatus,
  unavailableSeniorLivingInvoiceMessage,
} from '../services/senior-living-orders';
import { ResponsiveText as Text } from './ResponsiveText';
import { Button, Icon, IconButton } from './ui';
import { colors, s } from '../theme';

const STATUS_TONES = {
  active: { bg: '#EAF7EF', fg: '#18724B' },
  paid: { bg: '#EAF7EF', fg: '#18724B' },
  expired: { bg: '#F2EEF7', fg: '#5D4E6D' },
  pending: { bg: '#FFF5DF', fg: '#956014' },
  cancelled: { bg: '#FFF0F3', fg: '#B42F4D' },
  failed: { bg: '#FFF0F3', fg: '#B42F4D' },
  neutral: { bg: colors.lavenderLight, fg: colors.purple },
} as const;

export function SeniorLivingSubscriptionCard({
  purchase,
}: {
  purchase: SeniorLivingSubscriptionPurchase;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [unavailableReason, setUnavailableReason] = useState('');
  const [preview, setPreview] = useState<{ uri: string; filename: string } | null>(null);
  const downloadLock = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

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

  const subStatus = formatSeniorLivingSubscriptionStatus(purchase.subscriptionStatus);
  const payStatus = formatSeniorLivingPaymentStatus(purchase.paymentStatus);
  const subTone = STATUS_TONES[subStatus.tone];
  const payTone = STATUS_TONES[payStatus.tone];

  const purchaseDateText = formatSeniorLivingDate(purchase.purchaseDate, { includeTime: true });
  const startsAtText = formatSeniorLivingDate(purchase.startsAt);
  const expiresAtText = formatSeniorLivingDate(purchase.expiresAt);
  const amountText = formatSeniorLivingAmount(purchase.amountPaidPaise, purchase.currency);
  const downloadable = canDownloadSeniorLivingInvoice(purchase) && !unavailableReason;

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
      // Ignore share cancellation.
    }
  };

  const downloadInvoice = async () => {
    if (downloadLock.current || busy) return;
    downloadLock.current = true;
    setBusy(true);
    setError('');
    try {
      const { base64, filename } = await seniorLivingApi.downloadInvoice(
        purchase.checkoutId,
        purchase.isTestOrder,
      );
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
      const formatted = formatSeniorLivingInvoiceDownloadError(e);
      if (mounted.current) {
        if (formatted.markUnavailable) {
          setUnavailableReason(formatted.message);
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
    <View style={styles.card}>
      <LinearGradient
        colors={['#F0E2F8', '#FFFAFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerIcon}>
          <Icon name="home-outline" size={18} color={colors.purple} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={styles.planName}>
            {purchase.planName || 'Senior Living Plus'}
          </Text>
          {!!purchaseDateText && <Text style={styles.dateText}>{purchaseDateText}</Text>}
        </View>
        <View style={[styles.pill, { backgroundColor: subTone.bg }]}>
          <Text style={[styles.pillText, { color: subTone.fg }]}>{subStatus.label}</Text>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {purchase.isTestOrder && (
          <View style={styles.testBanner}>
            <View style={styles.testBadge}>
              <Text style={styles.testBadgeText}>TEST INVOICE</Text>
            </View>
            <Text style={styles.testNotice}>Not valid for tax purposes</Text>
          </View>
        )}

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Amount paid</Text>
            <Text style={styles.metaValue}>{amountText}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Payment</Text>
            <View style={[styles.pill, { backgroundColor: payTone.bg, alignSelf: 'flex-start' }]}>
              <Text style={[styles.pillText, { color: payTone.fg }]}>{payStatus.label}</Text>
            </View>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Checkout ID</Text>
          <Text selectable style={styles.monoValue}>
            {purchase.checkoutId || purchase.subscriptionId}
          </Text>
        </View>

        {(!!startsAtText || !!expiresAtText) && (
          <View style={styles.metaGrid}>
            {!!startsAtText && (
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Starts</Text>
                <Text style={styles.metaValue}>{startsAtText}</Text>
              </View>
            )}
            {!!expiresAtText && (
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Valid until</Text>
                <Text style={styles.metaValue}>{expiresAtText}</Text>
              </View>
            )}
          </View>
        )}

        {downloadable ? (
          <View style={{ gap: 8, marginTop: 4 }}>
            <Button
              secondary
              label={purchase.isTestOrder ? 'Download Test Invoice' : 'Download Invoice'}
              loading={busy}
              disabled={busy}
              onPress={() => void downloadInvoice()}
            />
            {!!error && (
              <Text accessibilityRole="alert" style={s.error}>
                {error}
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.noticeRow}>
            <Icon name="information-circle-outline" size={16} color={colors.muted} />
            <Text style={[s.muted, { flex: 1 }]}>
              {unavailableReason || unavailableSeniorLivingInvoiceMessage(purchase)}
            </Text>
          </View>
        )}
      </View>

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
                {purchase.isTestOrder ? 'Test Senior Living Invoice' : 'Senior Living Invoice'}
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
                  title="Senior Living Invoice PDF"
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  dateText: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    padding: 14,
    gap: 12,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  metaItem: {
    flex: 1,
    gap: 3,
  },
  metaRow: {
    gap: 3,
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    color: colors.muted,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  monoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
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
