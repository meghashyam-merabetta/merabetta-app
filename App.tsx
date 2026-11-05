import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './src/components/ResponsiveText';
import { HomeAddressPicker } from './src/components/HomeAddressPicker';
import { PaymentScreen } from './src/components/PaymentScreen';
import { newestOrdersFirst } from './src/services/order-presentation';
import { PaymentReceipt } from './src/components/PaymentReceipt';
import { ProductFilters, type ProductSort } from './src/components/ProductFilters';
import { ActiveCoupons } from './src/components/ActiveCoupons';
import { Profile } from "./src/components/Profile";
import { LabProviderBanner } from "./src/components/LabProviderBanner";
import { sectionItems, removePurchased } from "./src/services/cart";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, AppState, BackHandler, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { ProductOptions } from './src/components/ProductOptions';
import { ProductGallery } from "./src/components/ProductGallery";
import { openPayment } from './src/services/payment-browser';
import { PriceSummary } from "./src/components/PriceSummary";
import { CouponPicker } from "./src/components/CouponPicker";
import type { Coupon } from "./src/services/commerce";
import { LabCheckout, CollectionSelection } from "./src/components/LabCheckout";
import { RedcliffeParameters } from "./src/components/RedcliffeParameters";
import { TestCard, TestDetails } from "./src/components/TestPresentation";
import { request } from "./src/services/customer-api";
import type { Order } from "./src/services/store";
import { OrderCard } from "./src/components/OrderCard";
import { OrderFilters } from "./src/components/OrderFilters";
import { ProductLabTabs } from "./src/components/ProductLabTabs";
import { Auth } from "./src/components/Auth";
import { HomeBrand, HomeExplore, HomeHelp, ProductCategoryTiles } from "./src/components/HomeDesign";
import { CampaignBanner } from './src/components/CampaignBanner';
import { HomeBannerSlider } from './src/components/HomeBanners';
import {
  Banner,
  BrandLogo,
  Button,
  Card,
  Empty,
  Icon,
  IconButton,
  IconName,
  ProductCard,
  Row,
  Search,
  Section,
} from "./src/components/ui";
import { Product } from "./src/data/catalog";
import { FaqList } from "./src/components/FaqList";
import { CatalogProvider, useCatalog } from "./src/services/catalog-context";
import { LabList } from "./src/components/LabList";
import { LabCategories } from "./src/components/LabCategories";
import { asset } from "./src/services/assets";
import { totals } from "./src/services/commerce";
import { StoreProvider, useStore } from "./src/services/store";
import { colors, s } from "./src/theme";
import { RecipientForm } from "./src/components/RecipientForm";
import {
  accountId,
  emptyRecipient,
  formatAddress,
  recipientError,
  personError,
  addressError,
  recipientSnapshot,
  upsertRecipient,
  Recipient,
} from "./src/services/recipients";

type Tab = "Home" | "Categories" | "Cart" | "Labs" | "Profile";
type Page =
  | "Products"
  | "Lab Tests"
  | "Lab Categories"
  | "Product Details"
  | "Offers & Coupons"
  | "Why Trust Us?"
  | "Pre-test Instructions"
  | "Report Format"
  | "Parameters"
  | "Pre-test Expert Guidance"
  | "Frequently Booked Together"
  | "FAQs"
  | "My Orders"
  | "Wishlist"
  | "Checkout"
  | "Order Confirmed"
  | "Family & Addresses"
  | "Customer Support"
  | "Delivery Information"
  | "Privacy Policy"
  | "Terms & Conditions"
  | "Return & Refund Policy"
  | "Notifications"
  | "Report Preview";
type Route = { page: Page; id?: string; category?: string; labId?: string; catalogType?: 'test' | 'package' };
const tabIcons: Record<Tab, IconName> = {
  Home: "home-outline",
  Categories: "grid-outline",
  Cart: "cart-outline",
  Labs: "flask-outline",
  Profile: "person-outline",
};
export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <CatalogProvider>
          <Main />
          <PaymentScreen />
        </CatalogProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
function Main() {
  const {
    catalog,
    categories,
    products,
    tests,
    labs,
    loading: catalogLoading,
    error: catalogError,
    retry,
    labLoading, labError, labSync, reloadLabs,
    pricingSettings,
  } = useCatalog();
  const { state, ready, update, add, wish, logout, deleteAccount, storageError, retrySession } = useStore();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("Home");
  const [stack, setStack] = useState<Route[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [brandFilter, setBrandFilter] = useState('All brands');
  const [productSort, setProductSort] = useState<ProductSort>('default');
  const [testLimit, setTestLimit] = useState(30);
  const [productLimit, setProductLimit] = useState(30);
  const [toast, setToast] = useState("");
  const [cartSection, setCartSection] = useState("Products");
  const [unavailableModal, setUnavailableModal] = useState(false);
  const [orderSection, setOrderSection] = useState("Products");
  const [labStep, setLabStep] = useState(0);
  const [homeViewport, setHomeViewport] = useState(0);
  const homeCategoryHeight = Math.max(42, Math.min(72, (homeViewport || 600) * 0.1));
  const homeBannerHeight = Math.max(90, Math.min(170, ((homeViewport || 600) - 240 - 2 * homeCategoryHeight) / 2));
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "cod">("online");
  const [accountBusy, setAccountBusy] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const placingRef = useRef(false);
  const checkoutScroll = useRef<ScrollView>(null);
  useEffect(() => { checkoutScroll.current?.scrollTo({ y: 0, animated: false }); }, [labStep]);
  const bookingKey = useRef("");
  const bookingFingerprint = useRef("");
  const [productCoupon, setProductCoupon] = useState<Coupon | null>(null);
  const [labCoupon, setLabCoupon] = useState<Coupon | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [expanded, setExpanded] = useState<number[]>([]);
  const [orderFilter, setOrderFilter] = useState("All Orders");
  const [recipientDraft, setRecipientDraft] =
    useState<Recipient>(emptyRecipient());
  const [saveForLater, setSaveForLater] = useState(true);
  const [confirmRemoveRecipient, setConfirmRemoveRecipient] = useState(false);
  const [collection, setCollection] = useState<CollectionSelection>({ collectionDate: "", slotId: "" });
  const [error, setError] = useState("");
  const [deleteModal, setDeleteModal] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [trust, setTrust] = useState("NABL");
  const route = stack.length ? stack[stack.length - 1] : undefined;
  const page = route?.page || tab;
  useEffect(() => { setBrandFilter('All brands'); }, [page, route?.category]);
  useEffect(() => {
    setLabCoupon(null);
    setProductCoupon(null);
  }, [page, labStep, cartSection, state.user?.id]);
  useEffect(() => {
    if (page === "Lab Tests") setFilter(route?.category || "All");
  }, [page, route?.category, route?.labId]);
  useEffect(() => { setTestLimit(30); }, [page, route?.category, route?.labId, search, filter]);
  useEffect(() => { setProductLimit(30); }, [page, route?.category, search, filter, brandFilter, productSort]);
  const browsingLabs = page === "Labs" || page === "Lab Categories" || page === "Lab Tests";
  useEffect(() => {
    if (browsingLabs) reloadLabs();
  }, [browsingLabs, reloadLabs]);
  const selected = catalog.find((p) => p.id === route?.id)!;
  const selectedLab = labs.find((l) => l.id === route?.labId);
  const selectedLabTests = useMemo(() => tests.filter(test => test.labId === selectedLab?.id && (!route?.catalogType || test.catalogType === route.catalogType)).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name)), [tests, selectedLab?.id, route?.catalogType]);
  const unavailableIds = Object.keys(state.cart).filter(
    (id) => !catalog.some((p) => p.id === id),
  );
  const labsPending = unavailableIds.some((id) => id.startsWith("redcliffe:")) && (labLoading || !!labError);
  useEffect(() => {
    if (page === "Cart" && ready && !catalogLoading && !catalogError && !labsPending && unavailableIds.length) {
      setUnavailableModal(true);
    } else if (page !== "Cart" || !unavailableIds.length) {
      setUnavailableModal(false);
    }
  }, [page, ready, catalogLoading, catalogError, labsPending, unavailableIds.length]);
  const allCartItems = catalog
    .filter((p) => state.cart[p.id])
    .map((p) => ({ ...p, quantity: state.cart[p.id] }));
  const cartItems = sectionItems(allCartItems, cartSection);
  const coupon = cartSection === "Labs" ? labCoupon : productCoupon;
  const bill = totals(cartItems, coupon, cartSection === "Labs" ? "labs" : "products", pricingSettings);
  const labCouponEligibleSubtotal = cartItems.reduce((sum, item) => sum + (item.couponEligible ? item.price * item.quantity : 0), 0);
  const couponPicker = (autoApply = false) => <CouponPicker key={cartSection} scope={cartSection === "Labs" ? "labs" : "products"} value={coupon} onChange={cartSection === "Labs" ? setLabCoupon : setProductCoupon} disabled={placing} autoApply={autoApply} eligibleSubtotal={cartSection === "Labs" ? labCouponEligibleSubtotal : 0} />;
  const sectionOrders = newestOrdersFirst(state.orders.filter(o => o.kind ? o.kind === (orderSection === "Labs" ? "labs" : "products") : o.items.some(i => Boolean((i.snapshot || catalog.find(p => p.id === i.id))?.lab) === (orderSection === "Labs"))).map(o => { const items=o.items.filter(i=>Boolean((i.snapshot || catalog.find(p=>p.id===i.id))?.lab)===(orderSection==="Labs")); return items.length===o.items.length ? o : {...o,items,total:items.reduce((n,i)=>n+((i.snapshot || catalog.find(p=>p.id===i.id))?.price || 0)*i.quantity,0)}; }));
  useEffect(() => {
    if (!state.user?.id) return;
    let active = true;
    let refreshing = false;
    const refresh = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const { data } = await request<{data: Order[]; statusRefreshFailed?: boolean}>("/lab-bookings");
        if (active) update(p => ({...p, orders:[...data, ...p.orders.filter(o => !data.some(b => b.id === o.id))]}));
      } catch (e) { if (active) {
        update(p => ({...p, orders: p.orders.map(o => o.kind === "labs" ? {...o, canManageBooking: false} : o)}));
        setToast(e instanceof Error ? e.message : "Could not refresh bookings.");
      } } finally { refreshing = false; }
    };
    void refresh();
    const timer = page === "My Orders" ? setInterval(() => { if (AppState.currentState === "active") void refresh(); }, 30000) : undefined;
    const listener = AppState.addEventListener('change', status => { if (status === 'active' && page === "My Orders") void refresh(); });
    return () => { active = false; if (timer) clearInterval(timer); listener.remove(); };
  }, [state.user?.id, page === "My Orders"]);
  useEffect(() => {
    if(!state.user?.id)return;
    let active=true, refreshing=false;
    const refresh=async()=>{
      if(refreshing)return;refreshing=true;
      try {
        const {data}=await request<{data:Order[]}>("/orders");
        if(active)update(p=>{
          if(p.user?.id!==state.user?.id)return p;
          let cart=p.cart;
          for(const order of data)if(order.paymentStatus==="Paid" && p.orders.some(old=>old.id===order.id && old.paymentStatus!=="Paid"))cart=removePurchased(cart,order.items);
          return {...p,cart,orders:[...data,...p.orders.filter(o=>!data.some(d=>d.id===o.id))]};
        });
      }catch(e){if(active && page==="My Orders")setToast(e instanceof Error?e.message:"Could not refresh orders.");}
      finally{refreshing=false;}
    };
    void refresh();
    const listener=AppState.addEventListener('change',status=>{if(status==='active')void refresh();});
    const timer=setInterval(()=>{if(AppState.currentState==='active')void refresh();},30000);
    return()=>{active=false;listener.remove();clearInterval(timer);};
  },[state.user?.id,page==="My Orders"]);
  const count = Object.values(state.cart).reduce((a, b) => a + b, 0);
  const notify = (text: string) => setToast(text);
  const go = (page: Page, extra: Omit<Route, "page"> = {}) => {
    setStack((p) => [...p, { page, ...extra }]);
    setSearch("");
    setFilter(page === "Lab Tests" ? extra.category || "All" : "All");
    setExpanded([]);
    setError("");
    setQuantity(1);
  };
  const back = () => {
    if (placingRef.current) return;
    if (page === "Checkout" && cartSection === "Labs" && labStep > 0) { setLabStep(step => step - 1); setError(""); return; }
    setStack((p) => p.slice(0, -1));
    setSearch("");
    setFilter("All");
    setError("");
  };
  const switchTab = (next: Tab) => {
    setTab(next);
    setStack([]);
    setSearch("");
    setFilter("All");
    setError("");
  };
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (deleteModal) {
        setDeleteModal(false);
        return true;
      }
      if (stack.length) {
        back();
        return true;
      }
      if (tab !== "Home") {
        switchTab("Home");
        return true;
      }
      return false;
    });
    return () => listener.remove();
  }, [stack, tab, deleteModal, labStep, cartSection]);
  const addItem = (p: Product, n = 1) => {
    if (!p.lab && (p.available === false || (p.stock !== undefined && (state.cart[p.id] || 0) + n > p.stock))) { notify('This quantity is not available in stock'); return; }
    if (p.lab) {
      if (p.labId !== "redcliffe") return;
      if (state.cart[p.id]) { notify("This test is already in your Labs cart"); return; }
      n = 1;
    }
    add(p.id, n);
    setCartSection(p.lab ? "Labs" : "Products");
    notify(`${p.name} added to cart`);
  };
  const cards = (items: Product[]) =>
    items.length ? (
      <View style={s.grid}>
        {items.map((p) => p.lab ? (
          <TestCard key={p.id} product={p} onOpen={() => go("Product Details", { id: p.id })}
            onAdd={() => addItem(p)}
            inCart={!!state.cart[p.id]} onCart={() => { setCartSection("Labs"); switchTab("Cart"); }} />
        ) : (
          <ProductCard
            key={p.id}
            product={p}
            onOpen={() => go("Product Details", { id: p.id })}
            onAdd={() => addItem(p)}
            onWish={() => wish(p.id)}
            wished={state.wishlist.includes(p.id)}
          />
        ))}
      </View>
    ) : (
      <Empty
        title="Nothing here yet"
        description="Try a different search or explore our collection."
        action="Explore all products"
        onPress={() => {
          setSearch("");
          setFilter("All");
          go("Products");
        }}
      />
    );
  const chips = (labels: string[], value: string, set: (v: string) => void) => (
    <FlatList
      horizontal
      data={labels}
      extraData={value}
      keyExtractor={label => label}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={3}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
      renderItem={({ item: x }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: value === x }}
          key={x}
          onPress={() => set(x)}
          style={[s.pill, value === x && s.selectedPill]}
        >
          <Text style={[s.pillText, value === x && s.selectedPillText]}>
            {x}
          </Text>
        </Pressable>
      )}
    />
  );
  const rootCategories = categories.filter(category => category.parentId === null);
  const categoryGrid = (full = false) => <ProductCategoryTiles
    home
    columns={full ? 3 : 4}
    imageHeight={full ? undefined : homeCategoryHeight}
    categories={full ? rootCategories : rootCategories.slice(0, 7)}
    onSelect={category => go("Products", { category: category.allProducts ? undefined : category.id })}
    onViewAll={full ? undefined : () => switchTab("Categories")}
  />;
  const supportFooter = () => <HomeHelp onError={notify}
    onDelivery={() => go("Delivery Information")} onReturns={() => go("Return & Refund Policy")}
    onPrivacy={() => go("Privacy Policy")} />;
  const quantityControl = (value: number, onChange: (n: number) => void) => (
    <View style={s.quantity}>
      <Pressable
        accessibilityLabel="Decrease quantity"
        onPress={() => onChange(-1)}
        style={s.quantityButton}
      >
        <Icon name="remove" size={15} />
      </Pressable>
      <Text style={s.text}>{value}</Text>
      <Pressable
        accessibilityLabel="Increase quantity"
        onPress={() => onChange(1)}
        style={s.quantityButton}
      >
        <Icon name="add" size={15} />
      </Pressable>
    </View>
  );
  const summary = () => <PriceSummary bill={bill} coupon={coupon} labs={cartSection === "Labs"} />;
  const toggle = (i: number) =>
    setExpanded((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  const prepareRecipient = () => {
    setLabStep(0);
    setCollection({ collectionDate: "", slotId: "" });
    const saved =
      state.recipients.find((r) => r.id === state.defaultRecipientId) ||
      state.recipients[0];
    setRecipientDraft(
      saved
        ? { ...recipientSnapshot(saved), address: { ...(state.addresses.find(a => a.id === state.defaultAddressId && a.ownerId === accountId(state.user)) || state.addresses.find(a => a.ownerId === accountId(state.user)) || emptyRecipient().address) } }
        : { ...emptyRecipient(state.user?.name || ""), address: { ...(state.addresses.find(a => a.id === state.defaultAddressId && a.ownerId === accountId(state.user)) || state.addresses.find(a => a.ownerId === accountId(state.user)) || emptyRecipient().address) } },
    );
    bookingKey.current = "booking-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    setSaveForLater(true);
    setConfirmRemoveRecipient(false);
    setError("");
  };
  const changeRecipient = (r: Recipient) => {
    setRecipientDraft(r);
    setError("");
    setConfirmRemoveRecipient(false);
  };
  const completedRecipient = () =>
    recipientSnapshot(
      recipientDraft,
      recipientDraft.id ||
        `person-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
  const checkoutProblem = () => {
    if (!cartItems.length) return "Your selected cart is empty.";
    if (unavailableIds.length) return "Remove unavailable items from your cart.";
    if (cartSection === "Labs") {
      if (!state.recipients.some(p => p.id === recipientDraft.id)) return "Select or add the person this booking is for.";
      const problem = personError(recipientDraft); if (problem) return problem;
      if (!collection.collectionDate || !collection.slotId) return "Select a collection date and time.";
    }
    return addressError(recipientDraft.address);
  };
  const placeOrder = async () => {
    if (placingRef.current) return;
    const problem = checkoutProblem(); if (problem) { setError(problem); setPaymentOpen(false); return; }
    if (cartSection === "Products") {setPaymentMethod("online");setPaymentOpen(true);return;}
    placingRef.current=true;setPlacing(true);setError("");
    try {
      const payload = {couponCode: labCoupon?.code, memberId:recipientDraft.id, address:recipientSnapshot(recipientDraft).address, notes:recipientDraft.notes, ...collection, items:cartItems.map(p=>({id:p.id,quantity:p.quantity}))};
      const fingerprint=JSON.stringify(payload);
      if(bookingFingerprint.current!==fingerprint){bookingKey.current="booking-"+Date.now()+"-"+Math.random().toString(36).slice(2);bookingFingerprint.current=fingerprint;}
      const order = await request<Order>("/lab-bookings", "POST", {...payload,requestKey:bookingKey.current});
      update(p=>p.user?.id !== state.user?.id ? p : ({...p,defaultRecipientId:recipientDraft.id,cart:removePurchased(p.cart,cartItems),orders:[order,...p.orders.filter(o=>o.id!==order.id)]}));
      setOrderFilter("All Orders");setOrderSection("Labs");setStack([{page:"Order Confirmed",id:order.id}]);
    } catch(e) {setError(e instanceof Error?e.message:"Could not create booking. Please try again.");}
    finally {placingRef.current=false;setPlacing(false);}
  };
  const startProductPayment = async () => {
    if (placingRef.current) return;
    const problem=checkoutProblem(); if(problem){setError(problem);return;}
    placingRef.current=true;setPlacing(true);setError("");setPaymentOpen(false);
    try {
      const body={paymentMethod,items:cartItems.map(p=>({id:p.id,quantity:p.quantity})),address:recipientSnapshot(recipientDraft).address,notes:recipientDraft.notes,couponCode:productCoupon?.code};
      const fingerprint=JSON.stringify(body);
      if(bookingFingerprint.current!==fingerprint){bookingFingerprint.current=fingerprint;bookingKey.current="product-"+Date.now()+"-"+Math.random().toString(36).slice(2);}
      const order=await request<Order>("/orders","POST",{...body,requestKey:bookingKey.current});
      // Keep the attempt visible while the server reconciles its payment.
      update(p=>p.user?.id !== state.user?.id ? p : ({...p,orders:order.paymentMethod === "cod" || order.paymentStatus === "Paid" ? p.orders : [order,...p.orders.filter(o=>o.id!==order.id)]}));
      const finish = (confirmed: Order) => {
        update(p=>p.user?.id !== state.user?.id ? p : ({...p,cart:p.orders.some(o=>o.id===confirmed.id && (o.paymentStatus==="Paid" || o.paymentMethod==="cod")) ? p.cart : removePurchased(p.cart,confirmed.items),orders:[confirmed,...p.orders.filter(o=>o.id!==confirmed.id)]}));
        setProductCoupon(null); bookingFingerprint.current=''; bookingKey.current='';
        setOrderSection("Products");setOrderFilter("All Orders");setStack([{page:"Order Confirmed",id:confirmed.id}]);
      };
      if(order.paymentMethod === 'cod' || order.paymentStatus === 'Paid') { finish(order); return; }
      switchTab("Home");
      if(!order.paymentUrl) { notify("Payment could not start. Your products are still in the cart."); return; }
      setVerifyingPayment(true);
      try {
        await openPayment(order.paymentUrl, order.paymentReturnUrl, order.id);
        const refreshed=await request<Order>(`/orders/${order.id}`);
        if(refreshed.paymentStatus === 'Paid') { finish(refreshed); return; }
        update(p=>p.user?.id !== state.user?.id ? p : ({...p,orders:p.orders.map(existing=>existing.id===refreshed.id?refreshed:existing)}));
        if(refreshed.paymentStatus === 'Failed') {
          bookingFingerprint.current=''; bookingKey.current='';
          notify("Payment failed. Your products are still in the cart.");
        } else notify("Payment pending. Check My Orders for the latest status before retrying.");
        setOrderSection("Products"); setOrderFilter("All Orders"); setStack([{page:"My Orders"}]);
        return;
      } catch { notify("Payment could not be verified yet. Check My Orders for the latest status before retrying."); setOrderSection("Products"); setOrderFilter("All Orders"); setStack([{page:"My Orders"}]); return; }
      switchTab("Home");
    } catch(e){switchTab("Home");notify(e instanceof Error?e.message:"Could not start payment. Your cart is unchanged.");setPaymentOpen(false);}
    finally{placingRef.current=false;setPlacing(false);setVerifyingPayment(false);}
  };

  function render() {
    if (verifyingPayment) return <View style={s.empty}>
      <ActivityIndicator size="large" color={colors.purple} />
      <Text style={s.heading}>Verifying payment...</Text>
      <Text style={s.muted}>Please wait while we confirm your payment status.</Text>
    </View>;
    if (!tests.length && (page === "Lab Categories" || page === "Lab Tests" || (page === "Cart" && cartSection === "Labs") || (page === "Checkout" && cartSection === "Labs")) && (labLoading || labError || labSync.status !== "complete"))
      return !labError ? <View style={s.empty}><ActivityIndicator color={colors.purple} /><Text style={s.muted}>Loading tests…</Text></View> : <Empty title="Could not load Merabetta tests" description={labError} action="Retry" onPress={reloadLabs} />;
    if (catalogLoading)
      return (
        <View style={s.empty}>
          <ActivityIndicator color={colors.accent} />
          <Text style={s.muted}>Loading your care collection…</Text>
        </View>
      );
    if (catalogError)
      return (
        <Empty
          title="Unable to load catalogue"
          description={catalogError}
          action="Try again"
          onPress={retry}
        />
      );
    if (
      [
        "Product Details",
        "Parameters",
        "Pre-test Instructions",
        "Report Format",
        "Report Preview",
        "Pre-test Expert Guidance",
        "Frequently Booked Together",
      ].includes(page) &&
      !selected
    )
      return (
        <Empty
          title="Item unavailable"
          description="This item is no longer in the current catalogue."
          action="Explore labs"
          onPress={() => switchTab("Labs")}
        />
      );
    if (page === "Labs")
      return <LabList onSelect={(labId) => go("Lab Categories", { labId })} />;
    if (page === "Home") {
      return <>
        <View style={{ gap: 8 }}>
        <HomeAddressPicker onManage={() => go("Family & Addresses")} />
        <Search value={search} onChange={setSearch} />
        {search ? cards(products.filter(p => (p.name + " " + p.category).toLowerCase().includes(search.toLowerCase()))) : <>
          <HomeBannerSlider group="home-essentials" variant="essentials" height={homeBannerHeight} action="Shop everyday essentials" onPress={() => go("Products")} />
          {categoryGrid()}
          <HomeBannerSlider group="home-labs" variant="labs" height={homeBannerHeight} action="Explore tests and packages" onPress={() => switchTab("Labs")} />
        </>}
        </View>
        {!search && <><HomeExplore onComingSoon={title => notify(title + " is coming soon.")} />{supportFooter()}</>}
      </>;
    }
    if (page === "Categories")
      return (
        <>
          <Search value={search} onChange={setSearch} />
          {search
            ? cards(
                products.filter((p) =>
                  (p.name + p.category)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                ),
              )
            : <>
                <Section title="Shop by category" action={`${rootCategories.length} categories`} />
                <Button secondary label="Explore all products" onPress={() => {setSearch('');setFilter('All');setBrandFilter('All brands');go('Products');}} />
                {categoryGrid(true)}
              </>}
          <Banner bannerKey="categories" onPress={() => go("Products")} small />
        </>
      );
    if (page === "Lab Categories") {
      if (!selectedLab) return <Empty title="Lab unavailable" description="Please choose another lab." action="Choose a lab" onPress={() => switchTab("Labs")} />;
      return <LabCategories name={selectedLab.name} tests={selectedLabTests} onSelect={(category, catalogType) => go("Lab Tests", {labId:selectedLab.id,category,catalogType})} />;
    }
    if (page === "Products" || page === "Lab Tests") {
      const lab = page === "Lab Tests";
      if (lab && !selectedLab)
        return (
          <Empty
            title="Lab unavailable"
            description="Please choose another lab."
            action="Choose a lab"
            onPress={() => switchTab("Labs")}
          />
        );
      const source = lab
        ? selectedLabTests
        : products.filter(
            (p) => !route?.category || p.categoryId === route.category || !!p.categoryIds?.includes(route.category),
          );
      const list = source.filter(
        (p) =>
          (p.name + " " + p.subtitle + " " + (p.brandName || ''))
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (filter === "All" || (p.categories?.length ? p.categories : [p.category]).includes(filter)) &&
          (lab || brandFilter === 'All brands' || p.brandName === brandFilter),
      );
      if (!lab && productSort !== 'default') list.sort((a, b) => {
        if (productSort === 'name-asc' || productSort === 'name-desc') {
          const comparison = a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true });
          return productSort === 'name-asc' ? comparison : -comparison;
        }
        return productSort === 'price-asc' ? a.price - b.price : b.price - a.price;
      });
      return (
        <>
          <Search
            value={search}
            onChange={setSearch}
            placeholder={
              lab ? "Search tests and health packages..." : "Search products..."
            }
          />
          {lab && selectedLab && <LabProviderBanner lab={selectedLab} />}
          {!lab && <ProductFilters
            categories={Array.from(new Set(source.flatMap(p => p.categories?.length ? p.categories : [p.category])))}
            brands={Array.from(new Set(source.map(p => p.brandName).filter((name): name is string => !!name)))}
            category={filter} brand={brandFilter} sort={productSort}
            onApply={(category, brand) => {setFilter(category);setBrandFilter(brand);}} onSort={setProductSort}
          />}
          {!lab && <Banner bannerKey="products-list" small action="View offers and coupons" onPress={() => go("Offers & Coupons")} />}
          <Section
            title={lab ? (route?.catalogType === 'package' ? "Health packages" : "Tests") : "Our products"}
            action={`${list.length} available`}
          />
          {list.length ? (
            <>
              {cards(list.slice(0, lab ? testLimit : productLimit))}
              {lab && list.length > testLimit && <Button secondary label={`Load more tests (${Math.min(testLimit, list.length)} of ${list.length})`} onPress={() => setTestLimit(limit => limit + 30)} />}
              {!lab && list.length > productLimit && <Button secondary label={`Load more products (${productLimit} of ${list.length})`} onPress={() => setProductLimit(limit => limit + 30)} />}
            </>
          ) : (
            <Empty
              title={lab ? "No tests available" : "No products found"}
              description="Try another search or browse the full collection."
              action={lab ? "Choose another lab" : "Clear search"}
              onPress={() => {
                if (lab) switchTab("Labs");
                else {
                  setSearch("");
                  setFilter("All");
                  setBrandFilter('All brands');
                }
              }}
            />
          )}
        </>
      );
    }
    if (page === "Product Details" && !selected)
      return <Empty title="Product unavailable" description="This product is no longer available." action="Browse products" onPress={() => go("Products")} />;
    if (page === "Product Details" && selected?.lab)
      return <TestDetails key={selected.id} product={selected} onAdd={() => addItem(selected)}
        inCart={!!state.cart[selected.id]}
        onCart={() => { setCartSection("Labs"); switchTab("Cart"); }}
        homeCollection={!!labs.find(lab => lab.id === selected.labId)?.homeCollection}
        onInfo={info => go(info as Page, { id: selected.id })} />;
    if (page === "Product Details")
      return (
        <>
          <ProductGallery key={selected.id + JSON.stringify(selected.images || [])} product={selected} wished={state.wishlist.includes(selected.id)} onWish={() => wish(selected.id)} />
          <View style={{ gap: 10, backgroundColor:colors.surface, padding:18, borderRadius:20, borderWidth:1, borderColor:colors.line }}>
            {!!selected.brandName && <Text style={[s.tiny,{color:colors.purple,fontWeight:'700',letterSpacing:1}]}>{selected.brandName.toUpperCase()}</Text>}
            <Text style={s.title}>{selected.name}</Text>
            <Text style={s.muted}>{selected.subtitle}</Text>
            {!selected.lab && <>
              <View style={[s.row,{gap:6}]}><Icon name={selected.available === false ? 'alert-circle-outline' : 'checkmark-circle'} size={16} color={selected.available === false ? colors.muted : colors.accent}/><Text style={s.tiny}>{selected.available === false ? 'Out of stock' : 'In stock'}</Text></View>
            </>}
            <View style={s.row}>
              <Text style={[s.title, { fontSize: 27 }]}>₹{selected.price}</Text>
              <Text style={[s.muted, { textDecorationLine: "line-through" }]}>
                ₹{selected.mrp}
              </Text>
              {selected.mrp > selected.price && <View style={s.badge}>
                <Text style={s.badgeText}>
                  {Math.round((1 - selected.price / selected.mrp) * 100)}% OFF
                </Text>
              </View>}
            </View>
            <Text style={s.tiny}>Inclusive of all taxes</Text>
          </View>
          {!selected.lab && <ProductOptions product={selected} variants={selected.productId ? products.filter(p => p.productId === selected.productId) : [selected]} onSelect={id => {setQuantity(1);setStack(previous => [...previous.slice(0,-1), {page:'Product Details',id}]);}} />}
          {selected.lab ? (
            <>
              <View style={s.grid}>
                {[
                  [
                    "Includes",
                    `${selected.parameters} parameters`,
                    "list-outline",
                  ],
                  [
                    "Report time",
                    selected.reportTime || `Within ${selected.reportHours} hours`,
                    "document-text-outline",
                  ],
                  [
                    "Sample type",
                    selected.sampleType || "Ask your lab",
                    "water-outline",
                  ],
                  [
                    "Collection",
                    labs.find((l) => l.id === selected.labId)?.homeCollection
                      ? "At your home"
                      : "At the lab",
                    "home-outline",
                  ],
                  [
                    "Preparation",
                    selected.fasting || "Confirm with your lab",
                    "time-outline",
                  ],
                ].map(([a, b, c]) => (
                  <Card key={a} style={{ width: "47%", flexGrow: 1 }}>
                    <Icon name={c as IconName} color={colors.purple} />
                    <Text style={s.tiny}>{a}</Text>
                    <Text style={[s.text, { fontWeight: "600" }]}>{b}</Text>
                  </Card>
                ))}
              </View>
              <Card>
                {(
                  [
                    "Parameters",
                    "Pre-test Instructions",
                    "Report Format",
                    "Why Trust Us?",
                    "Pre-test Expert Guidance",
                    "Frequently Booked Together",
                  ] as Page[]
                ).map((p) => (
                  <Row
                    key={p}
                    title={p}
                    onPress={() => go(p, { id: selected.id })}
                  />
                ))}
              </Card>
            </>
          ) : (
            <Card>
              <Text style={s.heading}>Product description</Text>
              <Text selectable style={[s.text, {lineHeight:24}]}>
                {selected.description || selected.subtitle}
              </Text>
              <Row
                title="Offers & coupons"
                subtitle="Save more on your everyday essentials"
                onPress={() => go("Offers & Coupons")}
              />
              <Row
                title="Delivery & returns"
                onPress={() => go("Return & Refund Policy")}
              />
            </Card>
          )}
          {selected.mrp > selected.price && <View style={s.success}>
            <Icon name="pricetag" color={colors.accent} size={18} />
            <Text style={[s.text, { color: colors.accent }]}>
              You save ₹{selected.mrp - selected.price} ({Math.round((selected.mrp - selected.price) / selected.mrp * 100)}%) on this{" "}
              {selected.lab ? "test" : "product"}
            </Text>
          </View>}
          {!selected.lab && <View style={s.between}>
            <Text style={s.text}>Quantity</Text>
            {quantityControl(quantity, (n) =>
              setQuantity((q) => Math.max(1, Math.min(selected.stock ?? 99, 99, q + n))),
            )}
          </View>}
          <Button
            label={selected.lab ? "Add test to cart" : selected.available === false ? "Out of stock" : "Add to cart"}
            disabled={!selected.lab && selected.available === false}
            onPress={() => addItem(selected, quantity)}
          />
          <Button
            secondary
            label="View cart"
            onPress={() => switchTab("Cart")}
          />
        </>
      );
    if (page === "Cart")
      return <>
        <ProductLabTabs value={cartSection} onChange={setCartSection} />
        {cartItems.length || unavailableIds.length ? (
        <>
          {unavailableIds.length > 0 && (
            <Card>
              <Text style={s.heading}>Some items are no longer available</Text>
              <Text style={s.muted}>
                Remove unavailable items before checkout. Your other selections
                are kept.
              </Text>
              <Button
                secondary
                label="Review unavailable items"
                onPress={() => setUnavailableModal(true)}
              />
            </Card>
          )}
          <View style={s.success}>
            <Icon name="checkmark-circle" color={colors.accent} />
            <Text style={[s.text, { color: colors.accent }]}>
              You save ₹{bill.savings} ({bill.mrp > 0 ? Math.round(bill.savings / bill.mrp * 100) : 0}%) on this order
            </Text>
          </View>
          {cartItems.map((p) => (
            <Card key={p.id}>
              <View style={s.row}>
                <Pressable onPress={() => go("Product Details", { id: p.id })}>
                  <Image
                    source={asset(p.image)}
                    style={{ width: 68, height: 72, borderRadius: 12 }}
                    resizeMode="contain"
                  />
                </Pressable>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={[s.text, { fontWeight: "700" }]}>{p.name}</Text>
                  <Text style={s.tiny}>{p.lab ? p.labName : p.subtitle}</Text>
                  <View style={s.between}>
                    <Text style={s.heading}>₹{p.price * p.quantity}</Text>
                    {p.lab ? <Text style={s.tiny}>1 test per member</Text> : quantityControl(p.quantity, (n) => add(p.id, n))}
                  </View>
                </View>
                <Pressable
                  accessibilityLabel={`Remove ${p.name}${p.labName ? ` from ${p.labName}` : ""}`}
                  onPress={() => add(p.id, -p.quantity)}
                >
                  <Icon name="close" size={18} color={colors.muted} />
                </Pressable>
              </View>
            </Card>
          ))}

          {summary()}
          <Button
            label={cartSection === "Labs" ? "Proceed to booking" : `Proceed to checkout - Rs. ${bill.total}`}
            disabled={unavailableIds.length > 0}
            onPress={() => {
              prepareRecipient();
              go("Checkout");
            }}
          />
        </>
      ) : (
        <Empty
          title={cartSection === "Labs" ? "Your Labs cart is empty" : "Your Products cart is empty"}
          description="Add a little care to your day."
          action={cartSection === "Labs" ? "Explore labs" : "Explore products"}
          onPress={() => cartSection === "Labs" ? switchTab("Labs") : go("Products")}
        />
      )}
      <Modal visible={unavailableModal} transparent animationType="fade" onRequestClose={() => setUnavailableModal(false)}>
        <View style={s.modal}><Card>
          <Text style={s.heading}>Some items are no longer available</Text>
          <Text style={s.muted}>Remove unavailable items before checkout. Your other selections are kept.</Text>
          <Button label="Remove unavailable items" onPress={() => {
            update((p) => ({
              ...p,
              cart: Object.fromEntries(Object.entries(p.cart).filter(([id]) => !unavailableIds.includes(id))),
            }));
            setUnavailableModal(false);
          }} />
          <Button secondary label="Cancel" onPress={() => setUnavailableModal(false)} />
        </Card></View>
      </Modal></>;
    if (page === "Profile")
      return <Profile
        name={state.user?.name}
        phone={state.user?.phone}
        email={state.user?.email}
        onNavigate={(destination) => {
          if (destination === "Family & Addresses") prepareRecipient();
          go(destination);
        }}
        onDelete={() => setDeleteModal(true)}
        busy={accountBusy}
        onLogout={async () => { if (accountBusy) return; setAccountBusy(true); try { await logout(); switchTab("Home"); } catch(e) { notify(e instanceof Error ? e.message : "Could not sign out."); } finally { setAccountBusy(false); } }}
      />;
    if (page === "Wishlist")
      return cards(products.filter((p) => !p.lab && state.wishlist.includes(p.id)));
    if (page === "Offers & Coupons")
      return (
        <>

          <ActiveCoupons />
          <Button label="View cart" onPress={() => switchTab("Cart")} />
        </>
      );
    if (page === "Why Trust Us?")
      return (
        <>
          {chips(["NABL", "Quality", "Experience", "Support"], trust, setTrust)}
          <Card>
            <View
              style={[
                s.avatar,
                {
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  alignSelf: "center",
                  backgroundColor: "#eee9fb",
                },
              ]}
            >
              <Icon name="ribbon-outline" color={colors.purple} size={48} />
            </View>
            <Text style={[s.title, { textAlign: "center" }]}>
              {trust === "NABL"
                ? "Quality you can count on"
                : trust === "Quality"
                  ? "Care in every detail"
                  : trust === "Experience"
                    ? "People behind your care"
                    : "Here when you need us"}
            </Text>
            <Text style={[s.muted, { textAlign: "center" }]}>
              {trust === "NABL"
                ? "Sample partner accreditation details. Actual lab credentials must be verified before launch."
                : trust === "Quality"
                  ? "Thoughtful sample handling and clear reports throughout your health journey."
                  : trust === "Experience"
                    ? "Our demo care team helps you understand the booking and reporting process."
                    : "Get help with bookings, reports and orders through our support screen."}
            </Text>
            <View style={s.grid}>
              {[
                ["checkmark-circle-outline", "Accurate results"],
                ["shield-checkmark-outline", "Certified labs"],
                ["people-outline", "Expert team"],
                ["lock-closed-outline", "Secure process"],
              ].map(([icon, label]) => (
                <View
                  key={label}
                  style={{
                    width: "47%",
                    alignItems: "center",
                    padding: 14,
                    gap: 8,
                  }}
                >
                  <Icon
                    name={icon as IconName}
                    color={colors.accent}
                    size={30}
                  />
                  <Text style={s.text}>{label}</Text>
                </View>
              ))}
            </View>
            <Button
              secondary
              label="Talk to support"
              onPress={() => go("Customer Support")}
            />
          </Card>
        </>
      );
    if (page === "Pre-test Instructions") {
      const instructions = selected.specimenInstructions?.trim();
      return <>
        <Text style={s.title}>{selected.name}</Text>
        <Section title="Pre-test instructions" />
        <Card>
          <Text style={s.muted}>Provided by {selected.labName || "your laboratory"}</Text>
          <Text selectable style={{ fontSize: 15, lineHeight: 24, color: colors.ink }}>{instructions || "Preparation instructions are not available for this test yet. Please confirm with the lab before sample collection."}</Text>
        </Card>
        {!!instructions && <Button secondary label="Share preparation guide" onPress={() => {
          void Share.share({ message: selected.name + "\n\n" + instructions }).catch(() => notify("Sharing is unavailable on this device"));
        }} />}
      </>;
    }
    if (page === "Parameters") {
      if (selected?.packageCode) return <RedcliffeParameters code={selected.packageCode} name={selected.name} />;
      const groups = selected.groups || [];
      return (
        <>
          <Text style={s.title}>{selected.parameters} test parameters</Text>
          <Text style={s.muted}>Sample test groups for {selected.name}</Text>
          <Card>
            {groups.map((x, i) => (
              <View key={x}>
                <Row
                  title={x}
                  subtitle="Tap to view sample details"
                  icon={expanded.includes(i) ? "chevron-up" : "chevron-down"}
                  onPress={() => toggle(i)}
                />
                {expanded.includes(i) && (
                  <Text style={[s.muted, { paddingVertical: 12 }]}>
                    This group is included in the selected package. The complete
                    parameter list and clinical interpretation will be provided
                    by the performing laboratory.
                  </Text>
                )}
              </View>
            ))}
          </Card>
        </>
      );
    }
    if (page === "Report Format" || page === "Report Preview")
      return (
        <>
          <Card>
            <View style={s.row}>
              <View style={s.avatar}>
                <Icon name="document-text-outline" color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.heading}>Digital health report</Text>
                <Text style={s.muted}>A clear view of your wellbeing</Text>
              </View>
            </View>
          </Card>
          {page === "Report Format" ? (
            <>
              <Text style={s.heading}>What's included?</Text>
              {[
                "Test summary & results",
                "Reference ranges",
                "Clinician notes, where applicable",
                "Shareable report",
              ].map((x) => (
                <View style={s.row} key={x}>
                  <Icon
                    name="checkmark-circle"
                    color={colors.accent}
                    size={19}
                  />
                  <Text style={s.text}>{x}</Text>
                </View>
              ))}
              <Button
                secondary
                label="View sample report"
                onPress={() => go("Report Preview", { id: selected.id })}
              />
            </>
          ) : (
            <Card>
              <Text style={s.heading}>MERABETTA · SAMPLE REPORT</Text>
              <Text style={s.muted}>
                Example patient · Demo only{"\n"}No diagnostic or clinical use
              </Text>
              <View style={s.divider} />
              {[
                ["Parameter", "Result", "Reference"],
                ["Haemoglobin", "14.2 g/dL", "13–17"],
                ["WBC count", "7,200 /µL", "4,000–11,000"],
                ["Platelets", "250,000 /µL", "150k–450k"],
              ].map(([a, b, c]) => (
                <View key={a} style={s.between}>
                  <Text style={[s.tiny, { flex: 1 }]}>{a}</Text>
                  <Text style={[s.tiny, { flex: 1 }]}>{b}</Text>
                  <Text style={[s.tiny, { flex: 1 }]}>{c}</Text>
                </View>
              ))}
              <Text style={s.tiny}>
                Illustrative values only. Reference ranges vary by laboratory
                and patient.
              </Text>
              <Button
                secondary
                label="Share sample report"
                onPress={() => {
                  void Share.share({
                    message:
                      "Merabetta sample report — DEMO ONLY, not for diagnosis. Haemoglobin: 14.2 g/dL; WBC: 7,200 /µL; Platelets: 250,000 /µL. Illustrative values only.",
                  }).catch(() => notify("Sharing is unavailable"));
                }}
              />
            </Card>
          )}
        </>
      );
    if (page === "Pre-test Expert Guidance")
      return (
        <>
          <Card style={{ backgroundColor: colors.lavenderLight }}>
            <Icon
              name="person-circle-outline"
              size={90}
              color={colors.accent}
            />
            <Text style={s.title}>
              Have questions?{"\n"}We're here for you.
            </Text>
            <Text style={s.muted}>
              Get help preparing for your lab appointment and navigating your
              report.
            </Text>
            <Button
              label="Chat with our care team"
              onPress={() => go("Customer Support")}
            />
          </Card>
          <Text style={s.heading}>Expert support includes</Text>
          {[
            "Test preparation queries",
            "Understanding the report process",
            "Booking and collection assistance",
          ].map((x) => (
            <View key={x} style={s.row}>
              <Icon name="checkmark-circle" color={colors.accent} />
              <Text style={s.text}>{x}</Text>
            </View>
          ))}
          <Text style={s.tiny}>
            Demo support does not offer medical advice.
          </Text>
        </>
      );
    if (page === "Frequently Booked Together")
      return (
        <>
          <Text style={s.muted}>
            Complete your wellness routine with these popular tests.
          </Text>
          {cards(
            tests.filter(
              (x) => x.labId === selected.labId && x.id !== selected.id,
            ),
          )}
          <Banner bannerKey="booked-together" variant="labs" action="Explore tests and packages" onPress={() => switchTab("Labs")} />
        </>
      );
    if (page === "FAQs")
      return <FaqList />;
    if (page === "My Orders")
      return (
        <>
          <OrderFilters section={orderSection} onSectionChange={value => {setOrderSection(value);setOrderFilter("All Orders");}} filter={orderFilter} onFilterChange={setOrderFilter} statuses={Array.from(new Set(["All Orders", ...(orderSection === "Labs" ? ["Booking created"] : ["Payment pending", "Confirmed", "Processing", "Delivered", "Cancelled"]), ...sectionOrders.map(order => order.status)]))} />
          {sectionOrders.filter(
            (o) => orderFilter === "All Orders" || o.status === orderFilter,
          ).length ? (
            sectionOrders
              .filter(
                (o) => orderFilter === "All Orders" || o.status === orderFilter,
              )
              .map((o) => (
                <OrderCard key={o.id} order={o} catalog={catalog} onBookingChanged={order => update(p => ({...p, cart: order.kind === "products" && order.paymentStatus === "Paid" && p.orders.find(x=>x.id===order.id)?.paymentStatus !== "Paid" ? removePurchased(p.cart, order.items) : p.cart, orders:p.orders.map(x => x.id === order.id ? order : x)}))} onCancel={() => {
                  update(p => ({ ...p, orders: p.orders.map(x => x.id === o.id ? { ...x, status: "Cancelled" } : x) }));
                  notify("Demo order cancelled");
                }} />
              ))
          ) : (
            <Empty
              title={orderSection === "Labs" ? "No lab bookings yet" : "No product orders yet"}
              description="Your care essentials will appear here after checkout."
              action={orderSection === "Labs" ? "Explore labs" : "Start shopping"}
              onPress={() => orderSection === "Labs" ? switchTab("Labs") : go("Products")}
            />
          )}
        </>
      );
    if (page === "Checkout" && cartSection === "Labs")
      return <LabCheckout coupon={labCoupon} couponPicker={couponPicker(true)} step={labStep} onStepChange={step => { setLabStep(step); setError(""); }} items={cartItems} recipient={recipientDraft} onRecipientChange={changeRecipient} saved={state.recipients} accountName={state.user?.name || ""} selection={collection} onSelectionChange={value => { setCollection(value); setError(""); }} busy={placing} error={error} onBook={placeOrder} onCart={() => switchTab("Cart")} />;
    if (page === "Checkout")
      return (
        <>
          <View style={s.success}>
            <Icon name="lock-closed-outline" color={colors.accent} />
            <Text style={s.text}>{cartSection === "Labs" ? "Lab booking - payment information will follow" : "Product checkout - secure payment"}</Text>
          </View>
          <Card>
            <Text style={s.heading}>Ordered by</Text>
            <Text style={s.text}>{state.user?.name || "My account"}</Text>
            <Text style={s.muted}>
              {state.user?.phone
                ? `+91 ${state.user.phone}`
                : state.user?.email}
            </Text>
          </Card>
          <RecipientForm
            value={recipientDraft}
            onChange={changeRecipient}
            saved={state.recipients}
            accountName={state.user?.name || ""}
            error={error}
            isCheckout
            hasTests={cartItems.some((p) => p.lab)}
            saveForLater={saveForLater}
            onSaveForLater={setSaveForLater}
          />

          <Card><Text style={s.heading}>{cartSection === "Labs" ? "Payment after booking" : "HDFC secure payment"}</Text><Text style={s.muted}>{cartSection === "Labs" ? "You will receive payment information shortly after your booking is created." : "Choose online payment or Cash on Delivery. Online orders are confirmed only after successful payment."}</Text></Card>
          {couponPicker()}
          {summary()}
          {error.length > 0 && <Text style={s.error}>{error}</Text>}
          <Button
            loading={placing}
            label={placing ? "Creating booking..." : cartSection === "Labs" ? "Create booking" : `Continue to payment - Rs. ${bill.total}`}
            disabled={placing || !cartItems.length || unavailableIds.length > 0}
            onPress={placeOrder}
          />
        </>
      );
    if (page === "Order Confirmed" && /pending/i.test(state.orders.find(o => o.id === route?.id)?.status || ""))
      return <View style={{ gap: 20, paddingVertical: 28, alignItems: "center" }}>
        <Icon name="time-outline" color={colors.purple} size={64} />
        <Text style={s.title}>Booking confirmation pending</Text>
        <Text style={[s.muted, { textAlign: "center" }]}>Your request has been saved, but the lab has not confirmed your booking yet. You do not need to submit it again.</Text>
        <Card style={{ alignSelf: "stretch" }}><Text style={s.heading}>Booking ID: {state.orders.find(o => o.id === route?.id)?.providerBookingId || "Awaiting confirmation"}</Text><Text style={s.muted}>You can check the status in My Orders. If it remains pending, contact support with this reference.</Text></Card>
        <View style={{ alignSelf: "stretch", gap: 12 }}>
          <Button label="View booking status" onPress={() => { setOrderSection("Labs"); setOrderFilter("All Orders"); setStack([{ page: "My Orders" }]); }} />
          <Button secondary label="Contact support" onPress={() => setStack([{ page: "Customer Support" }])} />
        </View>
      </View>;
    if (page === "Order Confirmed")
      return (
        <View style={s.empty}>
          <View
            style={[s.avatar, { width: 112, height: 112, borderRadius: 56, backgroundColor: "#e7f7ed", borderWidth: 8, borderColor: "#f3fcf6" }]}
          >
            <Icon name="checkmark" color="#18724b" size={60} />
          </View>
          <Text style={[s.title, { fontSize: 26 }]}>
            {state.orders.find(o => o.id === route?.id)?.kind === "labs" ? "Booking created!" : state.orders.find(o => o.id === route?.id)?.paymentMethod === 'cod' ? 'Order created' : 'Payment successful'}
          </Text>
          <Text style={[s.muted, { textAlign: "center" }]}>
            {state.orders.find(o => o.id === route?.id)?.kind === "labs" ? "Your Redcliffe booking is confirmed. Payment will be collected by Redcliffe." : state.orders.find(o => o.id === route?.id)?.isTestOrder ? 'UAT test only. No goods or services will be supplied.' : state.orders.find(o => o.id === route?.id)?.paymentMethod === 'cod' ? 'Your order is confirmed. Pay on delivery.' : "Your payment has been verified and your order is confirmed."}{"\n"}{state.orders.find(o => o.id === route?.id)?.kind === "labs" ? `Booking #${state.orders.find(o => o.id === route?.id)?.providerBookingId || "Pending"}` : `Order #${state.orders.find(o => o.id === route?.id)?.orderNumber || route?.id}`}
          </Text>
          {state.orders.find(o => o.id === route?.id)?.kind === 'products' && <>
            <Text style={s.heading}>Amount: INR {(state.orders.find(o => o.id === route?.id)?.total || 0).toFixed(2)}</Text>
            <PaymentReceipt order={state.orders.find(o => o.id === route?.id)!} />
          </>}
          {state.orders.find((o) => o.id === route?.id)?.recipient && (
            <Card style={{ alignSelf: "stretch" }}>
              <Text style={s.heading}>
                Tests booked for{" "}
                {state.orders.find((o) => o.id === route?.id)?.recipient?.name}
              </Text>
              <Text style={s.muted}>
                {state.orders.find((o) => o.id === route?.id)?.address}
              </Text>
              <Text style={s.heading}>{state.orders.find(o => o.id === route?.id)?.slot}</Text>
              {state.orders.find(o => o.id === route?.id)?.items.map(item => <Text key={item.id} style={s.muted}>{item.snapshot?.name || "Lab test"} · Qty {item.quantity}</Text>)}
            </Card>
          )}
          <View style={{ alignSelf: "stretch", gap: 12, marginTop: 8 }}>
            <Button
              label="View my orders"
              onPress={() => {
                setStack([{ page: "My Orders" }]);
                setOrderFilter("All Orders");
              }}
            />
            <Button
              secondary
              label="Back to home"
              onPress={() => switchTab("Home")}
            />
          </View>
        </View>
      );
    if (page === "Family & Addresses")
      return (
        <>
          <RecipientForm
            value={recipientDraft}
            onChange={changeRecipient}
            saved={state.recipients}
            accountName={state.user?.name || ""}
            error={error}
          />
        </>
      );
    if (page === "Delivery Information")
      return <>
        <Card><Text style={s.heading}>Delivery to your address</Text>
          <Text style={s.text}>Add your address and PIN code in Family & Addresses. Delivery charges are shown at checkout before you place a product order.</Text>
          <Text style={s.text}>View the latest status of your product orders and lab bookings in My Orders. For help with delivery availability or timing, contact our care team.</Text>
          <Button label="My Orders" onPress={() => go("My Orders")} />
        </Card>
        {supportFooter()}
      </>;
    if (page === "Customer Support")
      return (
        <>
          {supportFooter()}
          <Card>
            <View style={s.row}>
              <View style={s.avatar}>
                <Icon name="headset-outline" color={colors.accent} />
              </View>
              <View>
                <Text style={s.heading}>Merabetta care team</Text>
                <Text style={s.muted}>Assistant · Here to help</Text>
              </View>
            </View>
            <Text style={s.text}>
              Hello! How can we help with your order or lab booking?
            </Text>
          </Card>
          {messages.map((m, i) => (
            <View
              key={i}
              style={[
                s.card,
                {
                  backgroundColor: i % 2 === 0 ? "#eee8fa" : "#fff",
                  marginLeft: i % 2 === 0 ? 30 : 0,
                  marginRight: i % 2 ? 30 : 0,
                },
              ]}
            >
              <Text style={s.text}>{m}</Text>
            </View>
          ))}
          <View style={s.row}>
            <TextInput
              accessibilityLabel="Support message"
              value={message}
              onChangeText={setMessage}
              placeholder="Type your message..."
              placeholderTextColor={colors.muted}
              style={[s.field, { flex: 1 }]}
              maxLength={1000}
            />
            <IconButton
              name="send-outline"
              label="Send message"
              onPress={() => {
                if (!message.trim()) return;
                setMessages((p) => [
                  ...p,
                  message.trim(),
                  "Thank you for contacting us! Our executive will call you shortly to assist you with your query.",
                ]);
                setMessage("");
              }}
            />
          </View>
        </>
      );
    if (page === "Notifications")
      return (
        <>
          <Card>
            <View style={s.row}>
              <Icon name="gift-outline" color={colors.orange} />
              <View style={{ flex: 1 }}>
                <Text style={s.heading}>Welcome to Merabetta</Text>
                <Text style={s.muted}>
                  Your healthier everyday starts here. Use MERA20 for a little
                  extra savings.
                </Text>
              </View>
            </View>
            <Button
              secondary
              label="Explore offers"
              onPress={() => go("Offers & Coupons")}
            />
          </Card>
          <Text style={s.tiny}>
            Sample notification · Push notifications are not connected.
          </Text>
        </>
      );

    const policy =
      page === "Privacy Policy"
        ? `
1. INTRODUCTION

Mera Betta, operated by Vision55 Megacare Private Limited, respects your privacy. This Privacy Policy explains how we collect, use, store and protect your personal information when you use our website or mobile application.

2. INFORMATION WE COLLECT

Depending on the services used, we may collect:
• Name, mobile number and email address.
• Delivery and billing address.
• Account profile information.
• Cart, wishlist and order history.
• Payment transaction references and status.
• Prescription and health-related information, where applicable.
• Device information, IP address and app usage data.
• Location information, where permission is granted.

3. HOW WE USE YOUR INFORMATION

We may use your information to:
• Create and manage your account.
• Process and deliver orders.
• Provide order updates and customer support.
• Process payments, cancellations and refunds.
• Improve our website and application.
• Prevent fraud and unauthorized activities.
• Comply with applicable laws.
• Send promotional communications where permitted.

4. DATA SHARING

We do not sell your personal information.

Where necessary, information may be shared with payment gateways, delivery partners, technology providers and authorized service providers to provide our services. Information may also be disclosed when required by law.

5. PAYMENT INFORMATION

Payments, when enabled, may be processed through third-party payment gateways. We do not intend to store complete card numbers, CVV numbers or banking passwords.

6. DATA SECURITY

We use reasonable technical and organizational measures to protect personal information against unauthorized access, loss, misuse or disclosure. However, no electronic storage or transmission method can be guaranteed to be completely secure.

7. DATA RETENTION

We retain personal information only as long as necessary for service delivery, legal compliance, dispute resolution and other legitimate purposes.

8. COOKIES AND TRACKING

Our website may use cookies and similar technologies to improve functionality, understand usage and enhance the user experience. You can manage cookies through your browser settings.

9. YOUR PRIVACY RIGHTS

Subject to applicable laws, you may request access to, correction of or deletion of your personal information. You may also withdraw consent where applicable.

10. CHILDREN'S PRIVACY

Our services are intended primarily for adults and caregivers. We do not knowingly collect children's personal information without appropriate authorization where required by law.

11. THIRD-PARTY SERVICES

Our services may use third-party payment, delivery and technology providers. Their own privacy policies may apply to information they process.

12. CHANGES TO THIS POLICY

We may update this Privacy Policy from time to time. The updated version will be published on our website or application.

13. CONTACT AND GRIEVANCES

For privacy-related questions or complaints, please contact:

Company: Vision55 Megacare Private Limited
Brand: Mera Betta
Website: https://merabetta.com/
Phone: +91 89991 88267`
        : page === "Return & Refund Policy"
          ? `
1. INTRODUCTION

This policy explains the return, refund and cancellation process for purchases made through Mera Betta, operated by Vision55 Megacare Private Limited.

2. ORDER CANCELLATION

Customers may request cancellation before an order is dispatched, subject to order status and applicable conditions.

Once an order has been dispatched, cancellation may not be possible.

Orders may also be cancelled by Mera Betta due to product unavailability, incorrect pricing, payment issues or other valid operational reasons.

3. RETURN ELIGIBILITY

Returns may be accepted for eligible products in cases such as:
• Product received in a damaged condition.
• Incorrect product delivered.
• Product found to be defective.
• Expired product received.

Customers should report such issues promptly and provide relevant order details and photographs, where applicable.

4. NON-RETURNABLE PRODUCTS

For hygiene, safety and regulatory reasons, certain products may not be eligible for return, including:
• Medicines and prescription products.
• Opened healthcare consumables.
• Personal care and hygiene products.
• Products that require special storage or handling.

Exceptions may apply where required by law or where the product is damaged, defective, expired or incorrectly delivered.

5. REFUND PROCESS

Approved refunds will be processed using the original payment method wherever possible.

The time taken for the refund to appear in the customer's account may depend on the payment gateway and banking institution.

Any applicable refund amount and processing timeline will be communicated to the customer.

6. DAMAGED OR INCORRECT ORDERS

Customers should contact customer support with their order number and details of the issue.

Our team may review the request and arrange a replacement or refund, subject to verification and applicable law.

7. REFUND EXCEPTIONS

Refunds may not be available for products that are correctly delivered and are not eligible for return, except where required by applicable law.

8. CONTACT SUPPORT

For cancellation, return or refund assistance, contact:

Mera Betta
Website: https://merabetta.com/
Phone: +91 89991 88267
.`
          : `
1. INTRODUCTION

Welcome to Mera Betta. These Terms & Conditions govern your use of our website, mobile application and services operated by Vision55 Megacare Private Limited.

By accessing or using our services, you agree to these Terms & Conditions.

2. ABOUT MERA BETTA

Mera Betta is a healthcare and wellness platform designed to provide access to healthcare essentials, wellness products, family care and related services.

3. ELIGIBILITY AND ACCOUNT

Users must provide accurate information when creating an account or placing an order.

Users are responsible for maintaining the confidentiality of their account credentials and for activities performed through their accounts.

4. PRODUCTS AND INFORMATION

We make reasonable efforts to display accurate product descriptions, images, prices and availability.

Product images are illustrative and may differ from actual products. Product availability, packaging and specifications may change.

5. ORDERS AND ACCEPTANCE

Placing an order constitutes an offer to purchase the selected products.

Orders are subject to acceptance and availability. We reserve the right to cancel or reject orders due to stock issues, pricing errors, payment failures, suspected fraud or regulatory requirements.

6. PRICING AND PAYMENT

All prices are displayed in Indian Rupees (INR), unless stated otherwise.

Applicable taxes and delivery charges will be shown during checkout, where applicable.

When live payments are enabled, payments may be processed through authorized third-party payment gateways.

7. SHIPPING AND DELIVERY

Delivery timelines are estimates and may vary due to logistics issues, weather, public holidays or other circumstances beyond our reasonable control.

Customers must provide accurate delivery addresses and contact information.

8. RETURN, REFUND AND CANCELLATION

Returns, refunds and cancellations are governed by our Return & Refund Policy.

Certain products, including medicines and healthcare consumables, may have restrictions on returns, subject to applicable laws.

9. HEALTHCARE DISCLAIMER

Information provided through Mera Betta is for general informational purposes only.

Our products and content are not a substitute for professional medical advice, diagnosis or treatment.

Customers should consult a qualified healthcare professional before starting or changing any medication or treatment.

10. MEDICINES AND REGULATED PRODUCTS

The sale and supply of medicines and regulated healthcare products are subject to applicable Indian laws.

Where required, a valid prescription or other relevant documentation may be necessary before an order can be processed.

11. USER RESPONSIBILITIES

Users agree:
• To provide accurate and complete information.
• Not to use the platform for unlawful or fraudulent purposes.
• Not to interfere with the security or operation of the application.
• Not to attempt unauthorized access to our systems.
• To follow applicable product instructions and professional advice.

12. INTELLECTUAL PROPERTY

All website and application content, including logos, text, graphics, images and designs, is owned by or licensed to Vision55 Megacare Private Limited, unless otherwise stated.

Unauthorized copying, reproduction or commercial use is prohibited.

13. THIRD-PARTY SERVICES

Our services may rely on third-party payment gateways, delivery partners and technology providers. Their own terms and policies may also apply.

14. LIMITATION OF LIABILITY

To the extent permitted by applicable law, Mera Betta shall not be liable for indirect or consequential losses arising from the use of our services.

Nothing in these Terms excludes any consumer rights or liability that cannot legally be excluded under applicable law.

15. CHANGES TO TERMS

We may update these Terms & Conditions when necessary. Updated terms will be published on our website or application with a revised effective date.

16. GOVERNING LAW

These Terms & Conditions are governed by the laws of India, subject to applicable consumer protection laws and the jurisdiction of competent courts.

17. CONTACT INFORMATION

Company: Vision55 Megacare Private Limited
Brand: Mera Betta
Website: https://merabetta.com/
Phone: +91 89991 88267
.`;
    return (
      <Card>
        <Icon name="document-text-outline" color={colors.purple} size={34} />
        <Text style={s.heading}>{page}</Text>
        <Text style={s.muted}>{policy}</Text>
        <Text style={s.tiny}>
          Sample policy content · Replace before production launch.
        </Text>
      </Card>
    );
  }
  if (!ready)
    return (
      <View style={[s.root, { justifyContent: "center" }]}>
        <ActivityIndicator color={colors.orange} size="large" />
      </View>
    );
  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top", "left", "right"]} style={s.shell}>
        {!state.user ? (
          <Auth />
        ) : (
          <>
            <View
              style={[
                s.between,
                s.header,
                page === "Home" && { paddingVertical: 4, paddingHorizontal: 12 },
              ]}
            >
              {page === "Home" ? (
                <HomeBrand compact />
              ) : (
                <View style={[s.row, { flex: 1 }]}>
                  {route && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Go back"
                      onPress={back}
                      style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}
                    >
                      <Icon name="arrow-back" size={21} />
                    </Pressable>
                  )}
                  <Text style={[s.heading, { flex: 1 }]}>
                    {page === "Products"
                      ? categories.find((c) => c.id === route?.category)
                          ?.name || "All Products"
                      : page === "Lab Tests"
                        ? (filter === "All" ? (route?.catalogType === 'package' ? "All packages" : "All tests") : filter)
                        : page === "Cart"
                          ? "My Cart"
                          : page}
                  </Text>
                </View>
              )}
              {page !== "Lab Categories" && page !== "Lab Tests" && !(page === "Product Details" && selected?.lab) && <IconButton
                name={
                  page === "Home" ? "notifications-outline" : "heart-outline"
                }
                label={page === "Home" ? "Notifications" : "Wishlist"}
                onPress={() =>
                  go(page === "Home" ? "Notifications" : "Wishlist")
                }
              />}
            </View>
            {storageError.length > 0 && (
              <View style={{ paddingHorizontal: 20, gap: 8 }}>
                <Text style={s.error}>{storageError}</Text>
                <Button label="Retry saved data" onPress={() => { void retrySession(); }} />
              </View>
            )}
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
              {page === "Lab Categories" && selectedLab ? render() : <ScrollView
                ref={checkoutScroll}
                key={`${page}-${route?.id || ""}-${route?.category || ""}-${route?.labId || ""}`}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                onLayout={event => { if (page === "Home") setHomeViewport(event.nativeEvent.layout.height); }}
                contentContainerStyle={[s.content, page === "Home" && { padding: 12, gap: 12 }]}
              >
                {render()}
              </ScrollView>}
            </KeyboardAvoidingView>
            <View
              style={[s.nav, { paddingBottom: Math.max(insets.bottom, 10) }]}
            >
              {(Object.keys(tabIcons) as Tab[]).map((t) => (
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === t && !route }}
                  accessibilityLabel={t === "Cart" ? `Cart, ${count} items` : t}
                  key={t}
                  onPress={() => switchTab(t)}
                  style={[s.navItem, tab === t && s.activeNav]}
                >
                  {t === "Cart" ? (
                    <View style={s.cartNav}>
                      <Icon name="cart-outline" color="#fff" size={24} />
                      {count > 0 && (
                        <View
                          style={{
                            position: "absolute",
                            right: -6,
                            top: -5,
                            backgroundColor: colors.ink,
                            borderRadius: 9,
                            minWidth: 18,
                            padding: 2,
                            alignItems: "center",
                          }}
                        >
                          <Text style={{ color: "#fff", fontSize: 9 }}>
                            {count}
                          </Text>
                        </View>
                      )}
                    </View>
                  ) : (
                    <Icon
                      name={tabIcons[t]}
                      size={22}
                      color={tab === t ? colors.purple : colors.muted}
                    />
                  )}
                  <Text
                    style={[
                      s.navText,
                      tab === t && { color: colors.purple, fontWeight: "600" },
                    ]}
                  >
                    {t}
                  </Text>
                </Pressable>
              ))}
            </View>
            {toast.length > 0 && (
              <View pointerEvents="none" accessibilityLiveRegion="polite" style={s.toast}>
                <Text
                  style={{ color: "#fff", fontSize: 12, textAlign: "center" }}
                >
                  {toast}
                </Text>
              </View>
            )}
            <Modal visible={paymentOpen} transparent animationType="fade" onRequestClose={()=>{if(!placing)setPaymentOpen(false);}}><View style={s.modal}><Card>
              <Text style={s.title}>Choose payment method</Text><Text style={s.heading}>Amount: Rs. {bill.total}</Text>
              {([{value:'cod',title:'Cash on Delivery',description:'Pay when your order is delivered.'},{value:'online',title:'Pay Online',description:'Pay securely with UPI, card or net banking.'}] as const).map(method=><Pressable key={method.value} accessibilityRole="radio" accessibilityState={{checked:paymentMethod===method.value,disabled:placing}} disabled={placing} onPress={()=>setPaymentMethod(method.value)} style={[s.row,{padding:16,borderRadius:14,borderWidth:1,borderColor:paymentMethod===method.value?colors.purple:colors.line,backgroundColor:paymentMethod===method.value?colors.lavenderLight:colors.surface}]}><Icon name={paymentMethod===method.value?'radio-button-on':'radio-button-off'} color={colors.purple}/><View style={{flex:1,gap:4}}><Text style={s.heading}>{method.title}</Text><Text style={s.tiny}>{method.description}</Text></View></Pressable>)}
              <Button loading={placing} label={paymentMethod==='cod'?'Place COD order':'Continue to payment'} onPress={startProductPayment}/><Button secondary disabled={placing} label="Back" onPress={()=>setPaymentOpen(false)}/>
            </Card></View></Modal>
            <Modal
              visible={deleteModal}
              transparent
              animationType="fade"
              onRequestClose={() => setDeleteModal(false)}
            >
              <View style={s.modal}>
                <Card>
                  <Text style={s.title}>Delete your account?</Text>
                  <Text style={s.muted}>
                    Your account, saved people and addresses will be deactivated
                    and all sessions signed out. Local shopping data will be cleared.
                  </Text>
                  <Button
                    loading={accountBusy}
                    label={accountBusy ? "Deleting account..." : "Delete account & data"}
                    onPress={async () => { if (accountBusy) return; setAccountBusy(true); try { await deleteAccount(); setDeleteModal(false); switchTab("Home"); setMessages([]); setRecipientDraft(emptyRecipient()); setLabCoupon(null); setProductCoupon(null); } catch(e) { setDeleteModal(false); notify(e instanceof Error ? e.message : "Could not delete account."); } finally { setAccountBusy(false); } }}
                  />
                  <Button
                    secondary
                    disabled={accountBusy}
                    label="Keep my account"
                    onPress={() => setDeleteModal(false)}
                  />
                </Card>
              </View>
            </Modal>
          </>
        )}
      </SafeAreaView>
    </View>
  );
}
