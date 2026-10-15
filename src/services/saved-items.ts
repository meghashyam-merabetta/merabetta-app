import { request } from './customer-api';
export type SavedItems = { cart: Record<string, number>; wishlist: string[] };
export async function loadSavedItems(): Promise<SavedItems> {
 const [cart,wishlist] = await Promise.all([
  request<{data:{id:string;quantity:number}[]}>('/cart'),
  request<{data:{id:string}[]}>('/wishlist'),
 ]);
 return {cart:Object.fromEntries(cart.data.map(item=>[item.id,item.quantity])),wishlist:wishlist.data.map(item=>item.id)};
}
export async function saveItemChanges(previous: SavedItems, next: SavedItems) {
 for(const id of new Set([...Object.keys(previous.cart),...Object.keys(next.cart)])) {
  if(previous.cart[id] !== next.cart[id]) await request('/cart/items/'+encodeURIComponent(id),next.cart[id]?'PUT':'DELETE',next.cart[id]?{quantity:next.cart[id]}:{});
 }
 for(const id of new Set([...previous.wishlist,...next.wishlist])) {
  if(previous.wishlist.includes(id) !== next.wishlist.includes(id)) await request('/wishlist/items/'+encodeURIComponent(id),next.wishlist.includes(id)?'PUT':'DELETE',{});
 }
}
