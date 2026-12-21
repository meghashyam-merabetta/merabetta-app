import React from 'react';
import { View } from 'react-native';
import { ResponsiveText as Text } from './ResponsiveText';
import { Button, Icon } from './ui';
import { ProductPayment } from './ProductPayment';
import { OrderDocument } from './OrderDocument';
import type { Order } from '../services/store';
import { colors, s } from '../theme';

export function PaymentResult({ order, onChanged, onOrders }: { order: Order; onChanged: (order: Order) => void; onOrders: () => void }) {
  const paid = order.paymentStatus === 'Paid';
  const cod = order.paymentMethod === 'cod';
  const failed = order.paymentStatus === 'Failed';
  const awaiting = order.paymentStatus === 'Awaiting confirmation';
  const cancelled = order.status === 'Cancelled';
  const success = paid || cod;
  return <View style={s.empty}>
    <Icon name={success ? 'checkmark-circle-outline' : failed ? 'close-circle-outline' : 'time-outline'} size={76} color={success ? '#18724b' : colors.purple} />
    <Text style={s.title}>{cod ? 'Order confirmed' : paid && order.fulfillmentBlocked ? 'Payment received - review required' : paid ? 'Payment successful' : cancelled ? 'Order cancelled' : awaiting ? 'Awaiting confirmation' : failed ? 'Payment unsuccessful' : 'Payment pending'}</Text>
    <Text style={[s.muted, { textAlign: 'center' }]}>{cod ? 'Pay when your order is delivered.' : paid ? (order.fulfillmentBlocked ? 'Your payment was received and needs review. Please contact support with this order number.' : order.isTestOrder ? 'Sandbox payment verified. No goods will be supplied.' : 'Your payment has been verified and your order is confirmed.') : cancelled && !failed ? 'The order was cancelled after 48 hours. We are still checking the payment. If money was debited, contact support before paying again.' : awaiting ? 'We are checking your payment. Pending orders are cancelled after 48 hours. If money was debited, do not pay again.' : failed ? 'Your order was cancelled. If money was debited, contact support before paying again.' : 'We are checking with the bank. Pending orders are cancelled after 48 hours. If money was debited, do not pay again.'}</Text>
    <Text style={s.heading}>Order #{order.orderNumber || order.id}</Text>
    <Text style={s.heading}>INR {order.total.toFixed(2)}</Text>
    <ProductPayment order={order} onChanged={onChanged} />
    {(paid || cod) && <OrderDocument order={order} />}
    <Button label="View my orders" onPress={onOrders} />
  </View>;
}
