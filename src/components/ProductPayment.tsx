import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useState } from "react";
import { AppState, View } from 'react-native';
import { openPayment } from '../services/payment-browser';
import { request } from "../services/customer-api";
import type { Order } from "../services/store";
import { Button } from "./ui";
import { s } from "../theme";
export function ProductPayment({order,onChanged}:{order:Order;onChanged:(order:Order)=>void}) {
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const check=async()=>{if(busy)return;setBusy(true);setError("");try{onChanged(await request<Order>(`/orders/${order.id}`));}catch(e){setError(e instanceof Error?e.message:"Could not verify payment.");}finally{setBusy(false);}};
 useEffect(()=>{const listener=AppState.addEventListener('change',state=>{if(state==='active')void check();});return()=>listener.remove();},[order.id,busy]);
 if(order.paymentMethod==='cod'||order.paymentStatus==='Paid'||order.kind!=='products'||!/^MB(?:[0-9]{11}|[a-f0-9]{18})$/.test(order.id))return null;
 return <View style={{padding:16,gap:12}}>
  <Text style={s.muted}>{order.paymentStatus === 'Failed' ? 'Payment failed. Reserved stock has been released. Check the status before placing a new order if money was debited.' : order.paymentStatus === 'Pending' ? 'Payment pending. This order will stay here until HDFC confirms or declines it. Check the status again; do not pay again if money was debited.' : 'Your order is saved. Complete payment securely with HDFC, then check the payment status here.'}</Text>
  {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  {order.paymentUrl&&<Button disabled={busy} label="Pay securely with HDFC" onPress={async()=>{try{await openPayment(order.paymentUrl!, order.paymentReturnUrl, order.id);void check();}catch{setError('Could not open the payment page. Please try again.');}}}/>}
  <Button secondary loading={busy} label="Check payment status" onPress={check}/>
 </View>;
}
