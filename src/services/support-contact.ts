import { Linking } from 'react-native';

// Same care-team contact as the app's published policies.
export const SUPPORT_PHONE = '+918999188267';
export const SUPPORT_PHONE_LABEL = '+91 89991 88267';

export async function openSupportContact(channel: 'phone' | 'whatsapp', message = '') {
  const text = message.trim();
  const url = channel === 'phone'
    ? `tel:${SUPPORT_PHONE}`
    : `https://wa.me/${SUPPORT_PHONE.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  await Linking.openURL(url);
}
