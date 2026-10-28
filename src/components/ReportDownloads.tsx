import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { request } from '../services/customer-api';
import { Button, Icon, IconButton } from './ui';
import { colors, s } from '../theme';
import type { Order } from '../services/store';

export function ReportDownloads({ order }: { order: Order }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  const files = useRef(new Set<string>());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      for (const uri of files.current) {
        if (Platform.OS === 'web') URL.revokeObjectURL(uri);
        else void FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
      }
      files.current.clear();
    };
  }, []);
  const close = () => {
    setPreview('');
    setError('');
  };
  const open = async (reportId: string) => {
    if (busy) return;
    setBusy(reportId); setError('');
    try {
      const data = await request<{ filename: string; base64: string }>(`/lab-bookings/${encodeURIComponent(order.id)}/reports/${reportId}`);
      if (!mounted.current) return;
      if (Platform.OS === 'web') {
        const bytes = Uint8Array.from(atob(data.base64), c => c.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        files.current.add(url); setPreview(url);
      } else {
        if (!FileSystem.cacheDirectory) throw Error('Report storage is unavailable.');
        const uri = FileSystem.cacheDirectory + `report-${reportId}-${Date.now()}.pdf`;
        await FileSystem.writeAsStringAsync(uri, data.base64, { encoding: FileSystem.EncodingType.Base64 });
        if (!mounted.current) { await FileSystem.deleteAsync(uri, { idempotent: true }); return; }
        files.current.add(uri);
        if (Platform.OS === 'android') {
          const { startActivityAsync } = await import('expo-intent-launcher');
          const contentUri = await FileSystem.getContentUriAsync(uri);
          try { await startActivityAsync('android.intent.action.VIEW', { data: contentUri, type: 'application/pdf', flags: 1 }); }
          catch { throw Error('Could not open the report. Install a PDF viewer and try again.'); }
        } else setPreview(uri);
      }
    } catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'Could not open report.'); }
    finally { if (mounted.current) setBusy(''); }
  };
  if (!order.reports?.length) return null;
  return <View style={{ flexShrink: 1, gap: 6, maxWidth: '100%' }}>
    {order.reports.map(report => <Pressable key={report.id} accessibilityRole="button" accessibilityLabel={`Download ${report.label}`} accessibilityState={{ disabled: !!busy, busy: busy === report.id }} disabled={!!busy} onPress={() => void open(report.id)} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: '#FFD8A3', shadowColor: '#251131', shadowOffset: { width: 0, height: 2 }, shadowOpacity: pressed ? 0.08 : 0.18, shadowRadius: 4, elevation: pressed ? 1 : 3, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.orange, opacity: pressed || busy ? 0.65 : 1 })}>
      {busy === report.id ? <ActivityIndicator size="small" color="#382314" /> : <Icon name="download-outline" size={18} color="#382314" />}
      <Text style={{ color: '#382314', fontSize: 13, fontWeight: '600', flexShrink: 1 }}>Download report</Text>
    </Pressable>)}
    {!!error && !preview && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Modal visible={!!preview} animationType="slide" onRequestClose={close} presentationStyle="fullScreen">
      <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.heading}>Lab report</Text>
          <IconButton name="close" label="Close report" onPress={close} />
        </View>
        {!!error && <Text accessibilityRole="alert" style={[s.error, { padding: 16 }]}>{error}</Text>}
        {!!preview && (Platform.OS === 'web'
          ? <iframe title="Lab report PDF" src={preview} style={{ flex: 1, width: '100%', border: 0 }} />
          : <WebView source={{ uri: preview }} originWhitelist={['file://*']} allowingReadAccessToURL={preview} javaScriptEnabled={false} onShouldStartLoadWithRequest={event => event.url === preview || event.url === 'about:blank'} onError={() => setError('Could not preview this PDF. Use Save / Share to open it in another PDF viewer.')} style={{ flex: 1 }} />)}
        {!!preview && Platform.OS !== 'web' && <View style={{ padding: 12 }}><Button secondary label="Save / Share PDF" onPress={async () => {
          try {
            if (!await Sharing.isAvailableAsync()) throw Error('Sharing is unavailable on this device.');
            await Sharing.shareAsync(preview, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
          } catch (e) { setError(e instanceof Error ? e.message : 'Could not share report.'); }
        }} /></View>}
      </SafeAreaView></SafeAreaProvider>
    </Modal>
  </View>;
}
