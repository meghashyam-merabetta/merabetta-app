import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { loadSavedItems, saveItemChanges, SavedItems } from './saved-items';
import type { Product } from '../data/types';
import { emptyRecipient, formatAddress, Recipient, SavedAddress } from './recipients';
import { Account, ApiError, customerApi, clearToken, onSessionExpired } from './customer-api';
type UserProfile = { id?: string; name: string; firstName?: string; lastName?: string; dateOfBirth?: string | null; gender?: string | null; phone?: string; email?: string; profileCompleted?: boolean };
// Keep tracking metadata separate from the numeric delivery charge.
interface OrderDeliveryFields { deliveryTracking?: import('./order-delivery').Delivery; displayStatus?: string; refundState?: string | null; cancellationReason?: string | null }
export type Order = OrderDeliveryFields & { labId?: string; providerStatus?: string; canResumePayment?: boolean; isTestOrder?: boolean; paymentEnvironment?: string; refundStatus?: string; cancelled?: boolean; fulfillmentBlocked?: boolean; receiptUrl?: string | null; handling?: number; paymentReturnUrl?: string | null; paymentMethod?: "online" | "cod"; orderNumber?: string; addressSnapshot?: import("./recipients").CareAddress; deliveryAddress?: import("./recipients").CareAddress; providerBookingId?: string; canManageBooking?: boolean; subtotal?: number; discount?: number; collection?: number; delivery?: number; couponCode?: string | null; reports?: {id:string;label:string;patientId?:string}[]; paymentUrl?: string | null; totalEstimated?: boolean; additionalMembers?: { id: string; name: string; age: number; gender: string; items: { id: string; quantity: number; snapshot?: Product }[] }[]; kind?: "products" | "labs"; paymentStatus?: string; id: string; date: string; status: string; total: number; items: { id: string; quantity: number; snapshot?: Product; area?: LabArea }[]; address: string; slot: string; collectionDate?: string; slotId?: string; deliveryNotes?: string; recipient?: Recipient; orderedBy?: UserProfile };
import type { LabArea } from "../components/LabAreaPicker";
type State = { defaultAddressId?: string; labAreas: Record<string, LabArea>; user: UserProfile | null; cart: Record<string, number>; wishlist: string[]; orders: Order[]; address: string; recipients: Recipient[]; addresses: SavedAddress[]; defaultRecipientId: string };
const initial: State = { labAreas: {}, user: null, cart: {}, wishlist: [], orders: [], address: '', recipients: [], addresses: [], defaultRecipientId: '' };
type Store = { state: State; ready: boolean; account: Account | null; acceptAccount: (data: Account) => void; logout: () => Promise<void>; deleteAccount: () => Promise<void>; retrySession: () => Promise<void>; update: (fn: (s: State) => State) => void; add: (id: string, delta?: number) => void; wish: (id: string) => void; reset: () => void; storageError: string };
const Context = createContext<Store>(null!);
function mergeAccount(previous: State, data: Account): State {
 const same = previous.user?.id === data.user.id;
 return { ...(same ? previous : initial), user: data.user.profileCompleted ? data.user : null, addresses: data.addresses, defaultAddressId: same && data.addresses.some(a => a.id === previous.defaultAddressId) ? previous.defaultAddressId : data.addresses[0]?.id, recipients: data.members.map(m => ({ ...emptyRecipient(), ...m })), defaultRecipientId: same && data.members.some(m => m.id === previous.defaultRecipientId) ? previous.defaultRecipientId : data.members[0]?.id || '', address: data.addresses[0] ? formatAddress(data.addresses[0]) : '' };
}
export function StoreProvider({ children }: { children: React.ReactNode }) {
 const [state, setState] = useState<State>(initial);
 const [account, setAccount] = useState<Account | null>(null);
 const [ready, setReady] = useState(false);
 const [storageError, setStorageError] = useState('');
 const writes = useRef(Promise.resolve());
 const savedWrites = useRef(Promise.resolve());
 const savedGeneration = useRef(0);
 const savedSnapshot = useRef<SavedItems>({cart:{},wishlist:[]});
 const [savedOwner,setSavedOwner] = useState('');
 const [savedReload,setSavedReload] = useState(0);
 const savedFailed = useRef(false);
 useEffect(() => onSessionExpired(() => {
  ++savedGeneration.current;
  savedFailed.current = true;
  setSavedOwner('');
  setAccount(null);
  setState(initial);
  setStorageError('');
  writes.current = writes.current.then(() => AsyncStorage.removeItem('merabetta-demo-v1')).catch(() => {});
 }), []);
 useEffect(() => {
  if (!account?.user.id) return;
  let checking = false;
  let disposed = false;
  const checkSession = async () => {
   if (disposed || checking || AppState.currentState !== 'active') return;
   checking = true;
   try { await customerApi.me(); }
   catch { /* A 401 clears the session centrally; network failures do not sign users out. */ }
   finally { checking = false; }
  };
  const subscription = AppState.addEventListener('change', status => { if (status === 'active') void checkSession(); });
  const interval = setInterval(() => { void checkSession(); }, 30000);
  return () => { disposed = true; subscription.remove(); clearInterval(interval); };
 }, [account?.user.id]);
 const acceptAccount = (data: Account) => { setAccount(data); setState(p => mergeAccount(p, data)); setStorageError(''); };
 const retrySession = async () => {
  await savedWrites.current;
  setSavedReload(value=>value+1);
  try { acceptAccount(await customerApi.me()); }
  catch(e) { if(e instanceof ApiError && e.status===401){await clearToken();setAccount(null);setState(initial);setStorageError('');}else setStorageError(e instanceof Error ? e.message : 'Could not restore session.'); }
 };
 useEffect(() => {
  const generation = ++savedGeneration.current;
  setSavedOwner('');
  savedFailed.current = false;
  if(!account?.user.id) return;
  const owner=account.user.id;
  (async()=>{
   await savedWrites.current;
   const values=await loadSavedItems();
   if(generation!==savedGeneration.current)return;
   // Do not discard a locally cached cart while the server sync catches up
   // (important for Healthians items added immediately before app close).
   savedSnapshot.current=values;
   setState(previous=>({
    ...previous,
    ...values,
    cart:Object.fromEntries(Object.entries({ ...previous.cart, ...values.cart }).filter(([, quantity]) => Number(quantity) > 0)),
    wishlist:Array.from(new Set([...previous.wishlist, ...values.wishlist])),
   }));
   setSavedOwner(owner);
  })().catch(()=>{if(generation===savedGeneration.current)setStorageError('Cart and wishlist could not be loaded. Please retry.');});
  return()=>{++savedGeneration.current;};
 },[account?.user.id,savedReload]);
 useEffect(()=>{
  if(!savedOwner || savedOwner!==account?.user.id || savedFailed.current)return;
  const previous=savedSnapshot.current;
  const next={cart:state.cart,wishlist:state.wishlist};
  savedSnapshot.current=next;
  const generation=savedGeneration.current;
  savedWrites.current=savedWrites.current.then(async()=>{
   if(generation!==savedGeneration.current || savedFailed.current)return;
   await saveItemChanges(previous,next);
  }).catch(()=>{
   if(generation!==savedGeneration.current)return;
   // Keep the local cart usable when the saved-items endpoint is temporarily
   // unavailable; the next cart change will retry the server sync.
   savedFailed.current=false;
  });
 },[state.cart,state.wishlist,savedOwner,account?.user.id]);
 useEffect(() => {
  let mounted = true;
  (async () => {
   let cached = initial;
   try { const raw=await AsyncStorage.getItem('merabetta-demo-v1'); if(raw){const x=JSON.parse(raw); if(x && Array.isArray(x.orders)&&Array.isArray(x.wishlist)&&x.cart&&typeof x.cart==='object') cached={...initial,...x};} } catch { /* Server remains authoritative for customer data. */ }
   try { const data=await customerApi.me();if(mounted){setAccount(data);setState(mergeAccount(cached,data));} }
   catch(e){if(e instanceof ApiError && e.status===401)await clearToken();else if(mounted)setStorageError(e instanceof Error?e.message:'Could not restore session.');}
   finally{if(mounted)setReady(true);}
  })();return()=>{mounted=false;};
 }, []);
 useEffect(() => {
  if(ready && state.user) writes.current=writes.current.then(()=>AsyncStorage.setItem('merabetta-demo-v1',JSON.stringify(state))).catch(()=>setStorageError('Local order data could not be saved.'));
 },[state,ready]);
 const clear = async () => {setState(initial);setAccount(null);setStorageError('');await writes.current;await AsyncStorage.removeItem('merabetta-demo-v1');};
 const logout=async()=>{await savedWrites.current;await customerApi.logout();await clear();};
 const deleteAccount=async()=>{await savedWrites.current;await customerApi.deleteAccount();await clear();};
 const update=(fn:(s:State)=>State)=>setState(fn);
 const canSave=()=>ready && !!account?.user.id;
 const add=(id:string,delta=1)=>{if(!canSave()){setStorageError('Cart is loading or unavailable. Please retry.');return;}setStorageError('');setState(p=>{const cart={...p.cart};const qty=Math.min(id.startsWith('redcliffe:')?1:99,(cart[id]||0)+delta);if(qty<=0)delete cart[id];else cart[id]=qty;return{...p,cart};});};
 const wish=(id:string)=>{if(!canSave()){setStorageError('Wishlist is loading or unavailable. Please retry.');return;}setStorageError('');setState(p=>({...p,wishlist:p.wishlist.includes(id)?p.wishlist.filter(x=>x!==id):[...p.wishlist,id]}));};
 return <Context.Provider value={{state,account,ready,acceptAccount,logout,deleteAccount,retrySession,update,add,wish,reset:()=>setState(initial),storageError}}>{children}</Context.Provider>;
}
export const useStore=()=>useContext(Context);
