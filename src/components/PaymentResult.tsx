import React from 'react';
import { View } from 'react-native';
import { ResponsiveText as Text } from './ResponsiveText';
import { Button, Icon } from './ui';
import { ProductPayment } from './ProductPayment';
import { PaymentReceipt } from './PaymentReceipt';
import type { Order } from '../services/store';
import { colors, s } from '../theme';

export function PaymentResult({ order, onChanged, onOrders }: { order: Order; onChanged: (order: Order) => void; onOrders: () => void }) {
  const paid = order.paymentStatus === 'Paid';
  const cod = order.paymentMethod === 'cod';
  const failed = order.paymentStatus === 'Failed';
  const awaiting = order.paymentStatus === 'Awaiting confirmation';
  const cancelled = failed && order.status === 'Cancelled';
  const success = paid || cod;
  return <View style={s.empty}>
    <Icon name={success ? 'checkmark-circle-outline' : failed ? 'close-circle-outline' : 'time-outline'} size={76} color={success ? '#18724b' : colors.purple} />
    <Text style={s.title}>{cod ? 'Order confirmed' : paid ? 'Payment successful' : awaiting ? 'Awaiting confirmation' : cancelled ? 'Payment cancelled' : failed ? 'Payment unsuccessful' : 'Payment pending'}</Text>
    <Text style={[s.muted, { textAlign: 'center' }]}>{cod ? 'Pay when your order is delivered.' : paid ? (order.isTestOrder ? 'Sandbox payment verified. No goods will be supplied.' : 'Your payment has been verified and your order is confirmed.')  : awaiting ? 'We received you back from the payment page and are checking with the bank.' : failed ? 'Your items remain in the cart. If money was debited, contact support before paying again.' : 'We are checking with the bank. This page updates automatically. If money was debited, do not pay again.'}</Text>
    <Text style={s.heading}>Order #{order.orderNumber || order.id}</Text>
    <Text style={s.heading}>INR {order.total.toFixed(2)}</Text>
    <ProductPayment order={order} onChanged={onChanged} />
    {paid && <PaymentReceipt order={order} />}
    <Button label="View my orders" onPress={onOrders} />
  </View>;
}
