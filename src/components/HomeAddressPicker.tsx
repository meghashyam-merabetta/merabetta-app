import { ResponsiveText as Text } from './ResponsiveText';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { HomeDelivery } from './HomeDesign';
import { Button, Icon, IconButton } from './ui';
import { useStore } from '../services/store';
import { formatAddress } from '../services/recipients';
import { colors, s } from '../theme';

export function HomeAddressPicker({ onManage, compact = false }: { onManage: () => void; compact?: boolean }) {
  const { state, update } = useStore();
  const [open, setOpen] = useState(false);
  const selected = state.addresses.find(a => a.id === state.defaultAddressId) || state.addresses[0];
  return <>
    <HomeDelivery city={selected?.city} postalCode={selected?.postalCode} addressLabel={selected ? formatAddress(selected) : undefined} compact={compact}
      onPress={() => setOpen(true)} />
    <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
      <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={[s.between, { padding: 16 }]}><Text style={s.heading}>Delivery address</Text><IconButton name="close" label="Close addresses" onPress={() => setOpen(false)} /></View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <Text style={s.muted}>Choose your default address for future orders.</Text>
          {state.addresses.map(address => <Pressable key={address.id} accessibilityRole="radio" accessibilityState={{ checked: address.id === selected?.id }}
            onPress={() => {
              update(previous => ({ ...previous, defaultAddressId: address.id, address: formatAddress(address) }));
              setOpen(false);
            }} style={[s.row, { padding: 16, borderWidth: 1, borderRadius: 14, borderColor: address.id === selected?.id ? colors.purple : colors.line }]}>
            <Icon name={address.id === selected?.id ? 'radio-button-on' : 'radio-button-off'} color={colors.purple} />
            <View style={{ flex: 1, gap: 6 }}><Text style={s.text}>{formatAddress(address)}</Text>{address.id === selected?.id && <Text style={s.muted}>Default address</Text>}</View>
          </Pressable>)}
          {!state.addresses.length && <Text style={s.muted}>No saved addresses. Add your delivery address.</Text>}
          <Button secondary label="Add / manage addresses" onPress={() => { setOpen(false); onManage(); }} />
        </ScrollView>
      </SafeAreaView></SafeAreaProvider>
    </Modal>
  </>;
}
