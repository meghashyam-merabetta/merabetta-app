import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { Icon } from './ui';
import { openSupportContact, SUPPORT_PHONE_LABEL } from '../services/support-contact';
import { colors, s } from '../theme';

/** Customer Support page: write a message to send on WhatsApp, or call the care team. */
export function SupportContact({ onError }: { onError: (message: string) => void }) {
  const [message, setMessage] = useState('');
  const open = (channel: 'phone' | 'whatsapp') => {
    void openSupportContact(channel, message).catch(() => onError(`Could not open ${channel === 'phone' ? 'the dialler' : 'WhatsApp'}. Contact us on ${SUPPORT_PHONE_LABEL}.`));
  };
  return <View style={{ gap: 14 }}>
    <View style={styles.intro}>
      <View style={styles.introIcon}><Icon name="headset-outline" size={32} color={colors.purple} /></View>
      <Text accessibilityRole="header" style={styles.title}>How can we help you?</Text>
      <Text style={[s.muted, { textAlign: 'center' }]}>Questions about an order, lab test or booking? Send us a message on WhatsApp or give us a call.</Text>
    </View>

    <View style={[s.card, { gap: 12 }]}>
      <Text style={s.heading}>Message us on WhatsApp</Text>
      <TextInput
        accessibilityLabel="Your message for customer support"
        value={message}
        onChangeText={setMessage}
        placeholder="Write your message here..."
        placeholderTextColor={colors.muted}
        multiline
        maxLength={1000}
        textAlignVertical="top"
        style={[s.field, styles.message]}
      />
      <Pressable accessibilityRole="button" onPress={() => open('whatsapp')} style={({ pressed }) => [styles.whatsapp, pressed && { opacity: 0.8 }]}>
        <Icon name="logo-whatsapp" size={21} color="#FFFFFF" />
        <Text style={styles.whatsappText}>Send on WhatsApp</Text>
      </Pressable>
    </View>

    <Pressable accessibilityRole="button" accessibilityLabel={`Call us at ${SUPPORT_PHONE_LABEL}`} onPress={() => open('phone')} style={({ pressed }) => [s.card, styles.call, pressed && { opacity: 0.8 }]}>
      <View style={styles.callIcon}><Icon name="call" size={20} color="#D77628" /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.muted}>Call us at</Text>
        <Text style={styles.phone}>{SUPPORT_PHONE_LABEL}</Text>
      </View>
      <Icon name="chevron-forward" size={18} color={colors.purple} />
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  intro: { alignItems: 'center', gap: 8, paddingTop: 12, paddingBottom: 4, paddingHorizontal: 12 },
  introIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0E5F7' },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  message: { minHeight: 110, paddingTop: 12, paddingBottom: 12 },
  whatsapp: { minHeight: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#13804B' },
  whatsappText: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: '#FFFFFF' },
  call: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  callIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF0E6' },
  phone: { fontSize: 17, lineHeight: 23, fontWeight: '800', color: colors.ink },
});
