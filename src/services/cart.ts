export function sectionItems<T extends {lab?: boolean}>(items:T[], section:string):T[] {
 return items.filter(item=>Boolean(item.lab)===(section==="Labs"));
}
export function removePurchased(cart:Record<string,number>, items:{id:string;quantity:number}[]) {
 const next={...cart}; for(const item of items){const remaining=(next[item.id]||0)-item.quantity;if(remaining>0)next[item.id]=remaining;else delete next[item.id];}return next;
}
