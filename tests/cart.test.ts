import test from "node:test";
import assert from "node:assert/strict";
import { sectionItems, removePurchased } from "../src/services/cart.ts";
test("product and lab carts stay independent",()=>{
 const items=[{id:"p",quantity:2},{id:"l",lab:true,quantity:1}];
 assert.deepEqual(sectionItems(items,"Products").map(i=>i.id),["p"]);
 assert.deepEqual(sectionItems(items,"Labs").map(i=>i.id),["l"]);
 assert.deepEqual(removePurchased({p:2,l:1},sectionItems(items,"Labs")),{p:2});
 assert.deepEqual(removePurchased({p:2,l:1},sectionItems(items,"Products")),{l:1});
});
test("checkout completion preserves quantities added during a booking request",()=>{
 const cart={p:2,l:3};assert.deepEqual(removePurchased(cart,[{id:"l",quantity:1}]),{p:2,l:2});assert.equal(cart.l,3);
});
