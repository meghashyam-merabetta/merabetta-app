import { HomeHeader, PageHeader } from './src/components/AppHeader';
import { StartupSplash } from './src/components/StartupSplash';
import { PaymentResult } from './src/components/PaymentResult';
import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './src/components/ResponsiveText';
import { HomeAddressPicker } from './src/components/HomeAddressPicker';
import { PaymentScreen } from './src/components/PaymentScreen';
import { labBookingMessage, newestOrdersFirst } from './src/services/order-presentation';
import { OrderDocument } from './src/components/OrderDocument';
import { ProductFilters, type ProductSort } from './src/components/ProductFilters';
import { HomeSearch } from './src/components/HomeSearch';
import { ActiveCoupons } from './src/components/ActiveCoupons';
import { Profile } from "./src/components/Profile";
import { LabProviderBanner } from "./src/components/LabProviderBanner";
import { sectionItems, removePurchased } from "./src/services/cart";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, AppState, BackHandler, FlatList, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { WebView } from 'react-native-webview';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}
import { NotificationsScreen } from "./src/components/NotificationsScreen";
import { BlogDetailScreen, BlogListScreen } from "./src/components/BlogScreens";
import { CommunityScreen } from "./src/components/CommunityScreen";
import {
  type CustomerNotification,
  NOTIFICATIONS_UI_ENABLED,
  notificationsApi,
} from "./src/services/notifications-api";
import { getNativePushStatus, syncPushDevice } from "./src/services/push-device";
import { LinearGradient } from 'expo-linear-gradient';
import { ProductDetails } from "./src/components/ProductDetails";
import { openPayment } from './src/services/payment-browser';
import { openRazorpayPayment, requireRazorpayNativeModule, type RazorpayLaunch } from './src/services/razorpay-payment';
import { PriceSummary } from "./src/components/PriceSummary";
import { CouponPicker } from "./src/components/CouponPicker";
import type { Coupon } from "./src/services/commerce";
import { LabCheckout, CollectionSelection } from "./src/components/LabCheckout";
import {
  SeniorLivingDirectory,
  SeniorLivingPartnerBand,
  SeniorLivingSavedHomes,
} from "./src/components/SeniorLivingDirectory";
import { SeniorLivingHomeDetail } from "./src/components/SeniorLivingHomeDetail";
import { SeniorLivingSubscriptionScreen } from "./src/components/SeniorLivingSubscriptionScreen";
import {
  SeniorLivingEnquiriesList,
  SeniorLivingEnquiryForm,
} from "./src/components/SeniorLivingEnquiries";
import {
  OldAgeHome,
  SeniorLivingSubscription,
  SeniorLivingSubscriptionPurchase,
  seniorLivingApi,
} from "./src/services/senior-living-api";
import { SeniorLivingSubscriptionCard } from "./src/components/SeniorLivingSubscriptionCard";
import { RedcliffeParameters } from "./src/components/RedcliffeParameters";
import { SupportContact } from "./src/components/SupportContact";
import { categoryLabel } from "./src/services/category-name";
import { CatalogList } from "./src/components/CatalogList";
import { TestCard, TestDetails } from "./src/components/TestPresentation";
import { ApiError, request } from "./src/services/customer-api";
import type { Order } from "./src/services/store";
import { OrderCard } from "./src/components/OrderCard";
import { OrderFilters } from "./src/components/OrderFilters";
import { ProductLabTabs } from "./src/components/ProductLabTabs";
import { Auth } from "./src/components/Auth";
import { ShopCategoryGrid, HomeBrand, HomeExplore, HomeHelp, ProductCategoryTiles } from "./src/components/HomeDesign";
import { CampaignBanner } from './src/components/CampaignBanner';
import { HomeBannerSlider } from './src/components/HomeBanners';
import { ThemeHero } from './src/components/ThemeHero';
import { AppBackdrop, HomeHeaderArtwork } from './src/components/AppBackdrop';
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
import { colors, s, typography } from "./src/theme";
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
  | "Homes"
  | "Home Details"
  | "Senior Subscription"
  | "Home Enquiry"
  | "My Enquiries"
  | "Blog"
  | "Blog Detail"
  | "Caring"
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
type Route = { page: Page; id?: string; slug?: string; category?: string; labId?: string; catalogType?: 'test' | 'package' };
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
  const [remotePolicy, setRemotePolicy] = useState<{ title: string; content: string } | null>(null);
  const [policyHeight, setPolicyHeight] = useState(720);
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
  const [toast, setToast] = useState("");
  const [cartSection, setCartSection] = useState("Products");
  const [wishlistSection, setWishlistSection] = useState<"Products" | "Homes">("Products");
  const [labCart, setLabCart] = useState<"healthians" | "redcliffe">("healthians");
  const [unavailableModal, setUnavailableModal] = useState(false);
  const [orderSection, setOrderSection] = useState("Products");
  const [labStep, setLabStep] = useState(0);
  const [homeViewport, setHomeViewport] = useState(0);
  const homeCategoryHeight = 52;
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "cod">("online");
  const paymentProvider = 'razorpay' as const;
  const [accountBusy, setAccountBusy] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const paymentDismissResolver = useRef<(() => void) | null>(null);
  const placingRef = useRef(false);
  const checkoutScroll = useRef<ScrollView>(null);
  const scrollOffset = useRef(0);
  (checkoutScroll as any).currentOffset = () => scrollOffset.current;
  useEffect(() => { checkoutScroll.current?.scrollTo({ y: 0, animated: false }); }, [labStep]);
  const bookingKey = useRef("");
  const bookingFingerprint = useRef("");
  const cartAppliedOrders = useRef(new Set<string>());
  const [productCoupon, setProductCoupon] = useState<Coupon | null>(null);
  const [labCoupon, setLabCoupon] = useState<Coupon | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [cartActionExpanded, setCartActionExpanded] = useState(false);
  const [expanded, setExpanded] = useState<number[]>([]);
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
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [pushPromptOpen, setPushPromptOpen] = useState(false);
  const [pushPromptBusy, setPushPromptBusy] = useState(false);
  const [pushPromoOptIn, setPushPromoOptIn] = useState(false);
  const [seniorLivingPurchases, setSeniorLivingPurchases] = useState<SeniorLivingSubscriptionPurchase[]>([]);
  const [seniorLivingOrdersLoading, setSeniorLivingOrdersLoading] = useState(false);
  const [seniorLivingOrdersError, setSeniorLivingOrdersError] = useState("");
  const loadSeniorLivingPurchases = async () => {
    if (!state.user?.id) {
      setSeniorLivingPurchases([]);
      setSeniorLivingOrdersError("");
      setSeniorLivingOrdersLoading(false);
      return;
    }
    setSeniorLivingOrdersLoading(true);
    setSeniorLivingOrdersError("");
    try {
      const res = await seniorLivingApi.getSubscriptions();
      setSeniorLivingPurchases(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setSeniorLivingOrdersError(
        e instanceof Error ? e.message : "Could not load Senior Living subscriptions."
      );
    } finally {
      setSeniorLivingOrdersLoading(false);
    }
  };
  useEffect(() => {
    if (!NOTIFICATIONS_UI_ENABLED || !state.user?.id) {
      setUnreadNotifications(0);
      setPushPromptOpen(false);
      return;
    }
    let active = true;
    const refreshUnread = () => {
      notificationsApi
        .unreadCount()
        .then((res) => {
          if (active && typeof res.unreadCount === "number") {
            setUnreadNotifications(res.unreadCount);
          }
        })
        .catch(() => {});
    };
    refreshUnread();

    (async () => {
      try {
        const status = await getNativePushStatus();
        if (!active) return;
        if (status === "granted") {
          await syncPushDevice({ signedIn: true, askPermission: false });
        } else if (status === "undetermined") {
          const prompted =
            Platform.OS === "web"
              ? "1"
              : await SecureStore.getItemAsync("merabetta-push-prompted-v1");
          if (active && prompted !== "1") {
            setPushPromptOpen(true);
          }
        }
      } catch {
        // Ignore push status errors so app startup is never blocked.
      }
    })();

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") refreshUnread();
    });

    const handleNotificationTap = (data: Record<string, unknown> | undefined) => {
      const entityType = typeof data?.entityType === "string" ? data.entityType : "";
      const entityId = typeof data?.entityId === "string" ? data.entityId : "";
      const url = typeof data?.clickUrl === "string"
        ? data.clickUrl
        : typeof data?.actionUrl === "string"
          ? data.actionUrl
          : "";

      if (entityType === "order" || url.includes("/orders")) {
        setOrderSection("Products");
        go("My Orders");
      } else if (entityType === "lab_booking" || url.includes("/lab")) {
        setOrderSection("Labs");
        go("My Orders");
      } else if (entityType === "senior_living" || url.includes("/senior-living")) {
        if (entityId) go("Home Details", { id: entityId });
        else go("Homes");
      } else if (entityType === "product" || url.includes("/products")) {
        if (entityId) go("Product Details", { id: entityId });
        else go("Products");
      } else if (entityType === "offer") {
        go("Offers & Coupons");
      } else if (entityType === "blog" || url.includes("/blog")) {
        go("Blog");
      } else {
        go("Notifications");
      }
    };

    const receivedSub =
      Platform.OS !== "web"
        ? Notifications.addNotificationReceivedListener(() => {
            refreshUnread();
          })
        : null;

    const responseSub =
      Platform.OS !== "web"
        ? Notifications.addNotificationResponseReceivedListener((response) => {
            refreshUnread();
            handleNotificationTap(
              response.notification.request.content.data as Record<string, unknown> | undefined,
            );
          })
        : null;

    if (Platform.OS !== "web") {
      void Notifications.getLastNotificationResponseAsync()
        .then((last) => {
          if (active && last) {
            handleNotificationTap(
              last.notification.request.content.data as Record<string, unknown> | undefined,
            );
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      sub.remove();
      receivedSub?.remove();
      responseSub?.remove();
    };
  }, [state.user?.id]);
  const [seniorSub, setSeniorSub] = useState<SeniorLivingSubscription | null>(null);
  const [selectedHome, setSelectedHome] = useState<OldAgeHome | null>(null);
  const homeWishlist = useMemo(
    () =>
      state.wishlist
        .filter((id) => id.startsWith("home:"))
        .map((id) => id.slice(5)),
    [state.wishlist]
  );
  useEffect(() => {
    if (!state.user?.id) {
      setSeniorSub(null);
      return;
    }
    let active = true;
    seniorLivingApi
      .getSubscription()
      .then((res) => { if (active) setSeniorSub(res.data); })
      .catch(() => {});
    return () => { active = false; };
  }, [state.user?.id]);
  const toggleHomeWish = (homeId: string) => {
    if (!state.user?.id) {
      notify("Sign in to save homes to your wishlist");
      return;
    }
    const exists = homeWishlist.includes(homeId);
    wish(`home:${homeId}`);
    notify(exists ? "Removed from saved homes" : "Home saved to wishlist");
  };
  const route = stack.length ? stack[stack.length - 1] : undefined;
  const page = route?.page || tab;
  useEffect(() => {
    if (!state.user?.id) {
      setSeniorLivingPurchases([]);
      setSeniorLivingOrdersError("");
      return;
    }
    if (page === "My Orders" && orderSection === "Senior Living") {
      void loadSeniorLivingPurchases();
    }
  }, [page, orderSection, state.user?.id]);
  useEffect(() => { setBrandFilter('All brands'); }, [page, route?.category]);
  useEffect(() => {
    const slug = page === 'Privacy Policy' ? 'privacy-policy' : page === 'Return & Refund Policy' ? 'refund-policy' : page === 'Terms & Conditions' ? 'terms-of-use' : null;
    if (!slug) { setRemotePolicy(null); setPolicyHeight(720); return; }
    let active = true;
    request<{ data: { title: string; content: string } }>(`/legal-documents/${slug}`)
      .then(result => { if (active) { setRemotePolicy(result.data); setPolicyHeight(720); } })
      .catch(() => { if (active) setRemotePolicy(null); });
    return () => { active = false; };
  }, [page]);
  useEffect(() => {
    setLabCoupon(null);
    setProductCoupon(null);
  }, [page, labStep, cartSection, state.user?.id]);
  useEffect(() => {
    if (page === "Lab Tests") setFilter(route?.category || "All");
  }, [page, route?.category, route?.labId]);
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
  const labsPending = unavailableIds.some((id) => id.startsWith("redcliffe:") || id.startsWith("healthians:")) &&
    (labLoading || labSync.status === "idle" || !!labError);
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
  const cartItems = sectionItems(allCartItems, cartSection).filter(item => cartSection !== "Labs" || item.labId === labCart);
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
          return {...p,orders:[...data,...p.orders.filter(o=>!data.some(d=>d.id===o.id))]};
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
  
        return true;
      }
      return false;
    });
    return () => listener.remove();
  }, [stack, tab, deleteModal, labStep, cartSection]);
  const addItem = (p: Product, n = 1) => {
    if (p.lab && p.priceAvailable === false) { notify('Price is not available for this test yet.'); return; }
    if (!p.lab && (p.available === false || (p.stock !== undefined && (state.cart[p.id] || 0) + n > p.stock))) { notify('This quantity is not available in stock'); return; }
    if (p.lab) {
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
  const rootCategories = categories.filter(category => category.parentId == null);
  const categoryGrid = (full = false) => <ProductCategoryTiles
    home
    columns={full ? 3 : 4}
    imageHeight={full ? undefined : homeCategoryHeight}
    categories={full ? rootCategories : rootCategories.slice(0, 7)}
    onSelect={category => go("Products", { category: category.allProducts ? undefined : category.id })}
    onViewAll={full ? undefined : () => switchTab("Categories")}
  />;
  const supportFooter = () => <HomeHelp onError={notify} showPolicies={page !== 'Home'} showContact={page !== 'Customer Support'}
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
      if (new Set(cartItems.map(item => item.labId || "redcliffe")).size > 1) return "Book Redcliffe and Healthians tests in separate checkouts. Remove tests from one lab before continuing.";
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
      const payload = {labId: cartItems[0]?.labId || "redcliffe", couponCode: labCoupon?.code, memberId:recipientDraft.id, address:recipientSnapshot(recipientDraft).address, notes:recipientDraft.notes, ...collection, items:cartItems.map(p=>({id:p.id,quantity:p.quantity}))};
      const fingerprint=JSON.stringify(payload);
      if(bookingFingerprint.current!==fingerprint){bookingKey.current="booking-"+Date.now()+"-"+Math.random().toString(36).slice(2);bookingFingerprint.current=fingerprint;}
      const order = await request<Order>("/lab-bookings", "POST", {...payload,requestKey:bookingKey.current});
      update(p=>p.user?.id !== state.user?.id ? p : ({...p,defaultRecipientId:recipientDraft.id,cart:removePurchased(p.cart,cartItems),orders:[order,...p.orders.filter(o=>o.id!==order.id)]}));
      setOrderSection("Labs");setStack([{page:"Order Confirmed",id:order.id}]);
    } catch(e) {setError(e instanceof Error?e.message:"Could not create booking. Please try again.");}
    finally {placingRef.current=false;setPlacing(false);}
  };
  const startProductPayment = async () => {
    if (placingRef.current) return;
    const problem=checkoutProblem(); if(problem){setError(problem);return;}
    if (paymentMethod === 'online' && paymentProvider === 'razorpay' && Platform.OS !== 'web') {
      try { requireRazorpayNativeModule(); }
      catch (e) { setPaymentOpen(false); setError(e instanceof Error ? e.message : 'Razorpay is unavailable in this app build.'); return; }
    }
    placingRef.current=true;setPlacing(true);setError("");
    const modalDismissed = Platform.OS === "ios" && paymentOpen ? new Promise<void>(resolve => { paymentDismissResolver.current = resolve; }) : Promise.resolve();
    setPaymentOpen(false);
    try {
      await modalDismissed;
      const body={paymentMethod,...(paymentMethod === 'online' && Platform.OS !== 'web' ? { paymentProvider } : {}),items:cartItems.map(p=>({id:p.id,quantity:p.quantity})),address:recipientSnapshot(recipientDraft).address,notes:recipientDraft.notes,couponCode:productCoupon?.code};
      const fingerprint=JSON.stringify(body);
      if(bookingFingerprint.current!==fingerprint){bookingFingerprint.current=fingerprint;bookingKey.current="product-"+Date.now()+"-"+Math.random().toString(36).slice(2);}
      const orderRequest={...body,requestKey:bookingKey.current};
      let order=await request<Order & { paymentProvider?: 'hdfc' | 'razorpay'; razorpay?: RazorpayLaunch }>("/orders","POST",orderRequest);
      // The API can return 202 while another idempotent request is still creating the gateway session.
      // Retry that same order request briefly before treating a missing launch payload as pending.
      if(paymentMethod==='online' && order.status!=='Cancelled' && order.paymentStatus!=='Paid' && !order.razorpay && !order.paymentUrl) {
        for(let attempt=0;attempt<8 && !order.razorpay && !order.paymentUrl;attempt++) {
          await new Promise(resolve=>setTimeout(resolve,1000));
          order=await request<Order & { paymentProvider?: 'hdfc' | 'razorpay'; razorpay?: RazorpayLaunch }>("/orders","POST",orderRequest);
          if(order.status==='Cancelled' || order.paymentStatus==='Failed' || order.paymentStatus==='Paid') break;
        }
        if(order.status!=='Cancelled' && order.paymentStatus!=='Failed' && order.paymentStatus!=='Paid' && !order.razorpay && !order.paymentUrl) {
          throw new Error('Payment gateway did not return a checkout. Check this order before retrying.');
        }
      }
      if (order.status === 'Cancelled') {
        bookingFingerprint.current=''; bookingKey.current='';
        setError('This checkout was cancelled. Please start a new payment. If money was debited, contact support before paying again.');
        return;
      }
      // Do not empty the cart merely because the gateway session was created.
      const markPending = (pending: Order) => {
        const clearCart = pending.status !== 'Cancelled' && pending.paymentStatus !== 'Failed' && !cartAppliedOrders.current.has(pending.id);
        if (clearCart) cartAppliedOrders.current.add(pending.id);
        update(p=>p.user?.id !== state.user?.id ? p : ({...p,
          cart: clearCart ? removePurchased(p.cart, pending.items) : p.cart,
          orders:[pending,...p.orders.filter(o=>o.id!==pending.id)]}));
      };
      const finish = (confirmed: Order) => {
        const clearCart = !confirmed.fulfillmentBlocked && !cartAppliedOrders.current.has(confirmed.id);
        if (clearCart) cartAppliedOrders.current.add(confirmed.id);
        update(p=>p.user?.id !== state.user?.id ? p : ({...p,cart:clearCart ? removePurchased(p.cart,confirmed.items) : p.cart,orders:[confirmed,...p.orders.filter(o=>o.id!==confirmed.id)]}));
        setProductCoupon(null); bookingFingerprint.current=''; bookingKey.current='';
        setOrderSection("Products");setStack([{page:"Order Confirmed",id:confirmed.id}]);
      };
      if(order.paymentMethod === 'cod' || order.paymentStatus === 'Paid') { finish(order); return; }

      if(order.paymentProvider === 'razorpay' && !order.razorpay) { throw new Error("Payment checkout is not ready. Please try again."); }
      if(order.paymentProvider !== 'razorpay' && !order.paymentUrl) { throw new Error("Payment checkout is not ready. Please try again."); }

      try {
        if (order.paymentProvider === 'razorpay' && order.razorpay) {
          const confirmed = await openRazorpayPayment(order.id, order.razorpay, () => setVerifyingPayment(true));
          if (confirmed.paymentStatus === 'Paid') { finish(confirmed); return; }
        } else if (order.paymentUrl) await openPayment(order.paymentUrl, order.paymentReturnUrl, order.id);
        setVerifyingPayment(true);
        let refreshed: Order | undefined;
        for (let attempt = 0; attempt < 4; attempt++) {
          if (attempt) await new Promise(resolve => setTimeout(resolve, 3000));
          try { refreshed = await request<Order>('/orders/' + order.id); }
          catch { continue; }
          if (refreshed.paymentStatus === 'Paid' || refreshed.paymentStatus === 'Failed') break;
        }
        if (!refreshed) {
          markPending({ ...order, paymentStatus: 'Awaiting confirmation', status: 'Payment pending' });
          setOrderSection("Products");  setStack([{page:"Order Confirmed",id:order.id}]);
          return;
        }
        if(refreshed.paymentStatus === 'Paid') { finish(refreshed); return; }
        markPending(refreshed);
        if(refreshed.paymentStatus === 'Failed') {
          bookingFingerprint.current=''; bookingKey.current='';
          notify("Payment failed and the order was cancelled.");
        } else notify("Payment confirmation is pending. Your order will update automatically.");
        setOrderSection("Products");  setStack([{page:"Order Confirmed",id:order.id}]);
        return;
      } catch { markPending({ ...order, paymentStatus: 'Awaiting confirmation', status: 'Payment pending' }); notify("Payment was not completed or could not be confirmed. Check this order before retrying."); setOrderSection("Products");  setStack([{page:"Order Confirmed",id:order.id}]); return; }

    } catch(e){
      if (e instanceof ApiError && e.code === 'checkout_provider_conflict' && e.checkoutId) {
        try {
          const existing = await request<Order>('/orders/' + e.checkoutId);
          update(p => p.user?.id !== state.user?.id ? p : ({ ...p, orders: [existing, ...p.orders.filter(o => o.id !== existing.id)] }));
          setOrderSection('Products');  setStack([{ page: 'Order Confirmed', id: existing.id }]);
          notify('A previous payment is being checked. Please check its status before paying again.');
          return;
        } catch { /* Leave the API error visible if the earlier checkout cannot be loaded. */ }
      }
      setError(e instanceof Error?e.message:"Could not start payment. Your cart is unchanged.");setPaymentOpen(false);
    }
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
          <LinearGradient colors={['#6C2089', '#63157D', '#8F32A1', '#F6E9FB']} locations={[0, 0.65, 0.87, 1]} style={{ marginHorizontal: -12, marginTop: -12, paddingBottom: 8, gap: 8 }}>
            <HomeHeaderArtwork />
            <HomeHeader onNotifications={() => go('Notifications')} onWishlist={() => go('Wishlist')} unreadNotifications={unreadNotifications} />
            <View style={{ paddingHorizontal: 12 }}>
              <HomeAddressPicker onManage={() => go("Family & Addresses")} />
            </View>
            <View style={{ paddingHorizontal: 12 }}><HomeSearch compact products={products} tests={tests} loadingTests={labLoading} onSelect={item => go("Product Details", { id: item.id })} /></View>
          </LinearGradient>
          <HomeBannerSlider group="home-essentials" variant="essentials" action="Shop everyday essentials" onPress={() => go("Products")} />
          <Section title="Shop by Category" action="View all" onPress={() => switchTab("Categories")} />
          {categoryGrid()}
        </View>
        <HomeExplore onSeniorLiving={() => go("Homes")} onSubscribe={() => go("Senior Subscription")} onBlog={() => go("Blog")} onCommunity={() => go("Caring")} onComingSoon={title => notify(title + " is coming soon.")} />
        <HomeBannerSlider group="home-labs" variant="labs" action="Explore home lab testing" onPress={() => switchTab("Labs")} />
        {supportFooter()}
        <SeniorLivingPartnerBand />
      </>;
    }
    if (page === "Homes")
      return (
        <SeniorLivingDirectory
          isSignedIn={Boolean(state.user?.id)}
          subscription={seniorSub}
          wishedIds={homeWishlist}
          onToggleWish={toggleHomeWish}
          onOpenHome={(homeId) => go("Home Details", { id: homeId })}
          onOpenSubscribe={() => go("Senior Subscription")}
          onOpenEnquiries={() => go("My Enquiries")}
        />
      );
    if (page === "Home Details" && route?.id)
      return (
        <SeniorLivingHomeDetail
          homeId={route.id}
          hasSubscription={Boolean(seniorSub)}
          wished={homeWishlist.includes(route.id)}
          onToggleWish={toggleHomeWish}
          onBack={back}
          onNeedSubscription={() => go("Senior Subscription")}
          onOpenEnquiry={(home) => {
            setSelectedHome(home);
            go("Home Enquiry");
          }}
        />
      );
    if (page === "Senior Subscription")
      return (
        <SeniorLivingSubscriptionScreen
          isSignedIn={Boolean(state.user?.id)}
          userPhone={state.user?.phone}
          userEmail={state.user?.email}
          subscription={seniorSub}
          onSubscriptionUpdated={setSeniorSub}
          onBack={back}
          onOpenTerms={() => go("Terms & Conditions")}
        />
      );
    if (page === "Home Enquiry" && selectedHome)
      return (
        <SeniorLivingEnquiryForm
          home={selectedHome}
          defaultName={state.user?.name || ""}
          defaultPhone={state.user?.phone || ""}
          defaultEmail={state.user?.email || ""}
          onBack={back}
          onNeedSubscription={() => go("Senior Subscription")}
          onSubmitted={() => {
            notify("Enquiry submitted");
            back();
          }}
        />
      );
    if (page === "My Enquiries")
      return <SeniorLivingEnquiriesList onBack={back} />;
    if (page === "Blog")
      return <BlogListScreen onOpenPost={(slug) => go("Blog Detail", { slug })} />;
    if (page === "Blog Detail" && route?.slug)
      return (
        <BlogDetailScreen
          slug={route.slug}
          onOpenPost={(slug) => go("Blog Detail", { slug })}
          onOpenProduct={(id) => go("Product Details", { id })}
        />
      );
    if (page === "Caring")
      return (
        <CommunityScreen
          defaultName={state.user?.name || ""}
          defaultPhone={state.user?.phone || ""}
          defaultEmail={state.user?.email || ""}
        />
      );
    if (page === "Categories")
      return (
        <>
          <HomeSearch products={products} tests={tests} loadingTests={labLoading} allowMore onSelect={item => go("Product Details", { id: item.id })} />

          <HomeBannerSlider group="home-essentials" variant="essentials" action="Shop everyday essentials" onPress={() => go("Products")} />
          <View style={{ gap: 5 }}><Section title="Shop by Category" action="Shop all" onPress={() => { setSearch(''); setFilter('All'); setBrandFilter('All brands'); go('Products'); }} /><Text style={s.muted}>Everyday essentials for comfort and care.</Text></View>
          <ShopCategoryGrid categories={rootCategories} products={products} onSelect={category => go('Products', { category: category.id })} />

        </>
      );
    if (page === "Lab Categories") {
      if (!selectedLab) return <Empty title="Lab unavailable" description="Please choose another lab." action="Choose a lab" onPress={() => switchTab("Labs")} />;
      if (selectedLab.id === "healthians" && !selectedLabTests.length) {
        if (labLoading) return <View style={s.empty}><ActivityIndicator color={colors.purple} /><Text style={s.muted}>Loading Healthians tests...</Text></View>;
        if (labError) return <Empty title="Healthians tests could not load" description={labError} action="Retry" onPress={reloadLabs} />;
        return <Empty title="Healthians catalogue is being updated" description="Please refresh the test list shortly." action="Refresh tests" onPress={reloadLabs} />;
      }
      return <LabCategories name={selectedLab.name} tests={selectedLabTests} onSelect={(category, catalogType) => go("Lab Tests", {labId:selectedLab.id,category,catalogType})} onSelectTest={test => go("Product Details", { id: test.id })} />;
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
        <CatalogList
          key={`${page}-${route?.category || ""}-${route?.labId || ""}-${route?.catalogType || ""}`}
          items={list}
          lab={lab}
          cart={state.cart}
          wishlist={state.wishlist}
          onOpen={(p) => go("Product Details", { id: p.id })}
          onAdd={(p) => addItem(p)}
          onWish={(p) => wish(p.id)}
          onCart={() => { setCartSection("Labs"); switchTab("Cart"); }}
          header={<>
            <Search
              value={search}
              onChange={setSearch}
              placeholder={
                lab ? "Search tests and health packages..." : "Search products..."
              }
            />
            {!lab && <ProductFilters
              categories={Array.from(new Set(source.flatMap(p => p.categories?.length ? p.categories : [p.category])))}
              brands={Array.from(new Set(source.map(p => p.brandName).filter((name): name is string => !!name)))}
              category={filter} brand={brandFilter} sort={productSort}
              onApply={(category, brand) => {setFilter(category);setBrandFilter(brand);}} onSort={setProductSort}
            />}
            {lab && <Banner bannerKey="lab-tests-list" variant="labs" action="Explore lab tests" onPress={() => go('Lab Categories', { labId: selectedLab?.id })} />}
            {!lab && <Banner bannerKey="products-list" small action="View offers and coupons" onPress={() => go("Offers & Coupons")} />}
            <Section title={lab ? (route?.catalogType === 'package' ? "Health packages" : "Tests") : "Our products"} />
          </>}
          empty={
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
          }
        />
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
    if (page === "Product Details") {
      const categoryIds = new Set([selected.categoryId, ...(selected.categoryIds || [])].filter(Boolean));
      const candidates = products.filter(p => p.id !== selected.id && (!selected.productId || p.productId !== selected.productId));
      const related = candidates.filter(p => [p.categoryId, ...(p.categoryIds || [])].some(id => id && categoryIds.has(id)));
      const relatedIds = new Set(related.map(p => p.id));
      const suggestions = [...related, ...candidates.filter(p => !relatedIds.has(p.id))].slice(0, 7);
      return <ProductDetails scrollRef={checkoutScroll} product={selected}
        variants={selected.productId ? products.filter(p => p.productId === selected.productId) : [selected]}
        wished={state.wishlist.includes(selected.id)} onWish={() => wish(selected.id)}
        suggestions={suggestions.length ? <View style={{ gap: 12 }}><Section title="You may also like" /><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {suggestions.map(product => <ProductCard key={product.id} product={product} style={{ width: 170, flexBasis: 170, flexGrow: 0, maxWidth: undefined }} onOpen={() => go("Product Details", { id: product.id })} onAdd={() => addItem(product)} onWish={() => wish(product.id)} wished={state.wishlist.includes(product.id)} />)}
          <Pressable accessibilityRole="button" accessibilityLabel="Explore more products" onPress={() => go("Products")} style={({ pressed }) => ({ width: 150, minHeight: 200, borderWidth: 1, borderColor: colors.line, borderRadius: 20, backgroundColor: colors.lavenderLight, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16, opacity: pressed ? 0.75 : 1 })}>
            <Icon name="arrow-forward-circle-outline" size={32} color={colors.purple} />
            <Text style={[s.link, { textAlign: 'center' }]}>Explore more</Text>
          </Pressable>
        </ScrollView></View> : null}
        quantityControl={quantityControl(quantity, n => setQuantity(q => Math.max(1, Math.min(selected.stock ?? 99, 99, q + n))))}
        onSelectVariant={id => { setQuantity(1); setStack(previous => [...previous.slice(0, -1), { page: 'Product Details', id }]); }}
        onAdd={() => addItem(selected, quantity)}
        onOffers={() => go("Offers & Coupons")} onReturns={() => go("Return & Refund Policy")} />;
    }
    if (page === "Cart")
      return <>
        <ProductLabTabs value={cartSection} onChange={setCartSection} />
        {cartSection === "Labs" && <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingBottom: 8 }}>
          {([['healthians', 'Healthians'], ['redcliffe', 'Merabetta']] as const).map(([id, label]) => {
            const count = allCartItems.filter(item => item.labId === id).length;
            return <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: labCart === id }} onPress={() => setLabCart(id)} style={{ flex: 1, minHeight: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: labCart === id ? colors.purple : colors.lavenderLight }}>
              <Text style={{ color: labCart === id ? colors.surface : colors.purple, fontWeight: "700", fontSize: 13 }}>{label} ({count})</Text>
            </Pressable>;
          })}
        </View>}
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
                  <Text numberOfLines={2} style={[s.text, { fontWeight: "700" }]}>{p.name}</Text>
                  <Text numberOfLines={1} style={s.tiny}>{p.lab ? p.labName : p.subtitle}</Text>
                  <View style={s.between}>
                    <Text style={[s.heading, typography.price]}>₹{p.price * p.quantity}</Text>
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
    if (page === "Wishlist") {
      const savedProducts = products.filter((p) => !p.lab && state.wishlist.includes(p.id));
      return (
        <View style={{ gap: 16 }}>
          <View
            style={{
              flexDirection: "row",
              padding: 5,
              gap: 5,
              backgroundColor: colors.lavenderLight,
              borderRadius: 18,
            }}
          >
            {(
              [
                { key: "Products", label: "Products", icon: "bag-handle-outline" },
                { key: "Homes", label: "Senior Living", icon: "business-outline" },
              ] as const
            ).map((item) => {
              const selected = wishlistSection === item.key;
              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setWishlistSection(item.key)}
                  style={{
                    flex: 1,
                    minHeight: 46,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    borderRadius: 14,
                    backgroundColor: selected ? colors.purple : "transparent",
                  }}
                >
                  <Icon
                    name={item.icon}
                    size={18}
                    color={selected ? "#fff" : colors.muted}
                  />
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "700",
                      color: selected ? "#fff" : colors.muted,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {wishlistSection === "Products" ? (
            cards(savedProducts)
          ) : homeWishlist.length ? (
            <SeniorLivingSavedHomes
              wishedIds={homeWishlist}
              onToggleWish={toggleHomeWish}
              onOpenHome={(homeId) => go("Home Details", { id: homeId })}
            />
          ) : (
            <Empty
              title="No saved homes"
              description="Tap the heart on any senior living home to save it here."
              action="Explore Homes"
              onPress={() => go("Homes")}
            />
          )}
        </View>
      );
    }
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
      if (selected?.packageCode) return <RedcliffeParameters code={selected.packageCode} name={selected.name} labId={selected.labId} />;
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
    if (page === "My Orders") {
      if (orderSection === "Senior Living") {
        return (
          <>
            <OrderFilters section={orderSection} onSectionChange={setOrderSection} />
            <Section
              title="Senior Living subscriptions"
              action={`${seniorLivingPurchases.length} subscription${seniorLivingPurchases.length === 1 ? "" : "s"}`}
            />
            {seniorLivingOrdersLoading ? (
              <View style={s.empty}>
                <ActivityIndicator color={colors.purple} />
                <Text style={s.muted}>Loading subscriptions…</Text>
              </View>
            ) : seniorLivingOrdersError ? (
              <Card>
                <Text style={s.error}>{seniorLivingOrdersError}</Text>
                <Button secondary label="Retry" onPress={() => void loadSeniorLivingPurchases()} />
              </Card>
            ) : seniorLivingPurchases.length ? (
              seniorLivingPurchases.map((purchase) => (
                <SeniorLivingSubscriptionCard
                  key={`${purchase.checkoutId || purchase.subscriptionId}-${purchase.purchaseDate}`}
                  purchase={purchase}
                />
              ))
            ) : (
              <Empty
                title="No Senior Living subscriptions yet"
                description="Your Senior Living plan purchases and invoices will appear here."
                action="Explore Senior Living"
                onPress={() => go("Homes")}
              />
            )}
          </>
        );
      }
      const matchingOrders = sectionOrders;
      return (
        <>
          <OrderFilters section={orderSection} onSectionChange={setOrderSection} />
          <Section title={orderSection === 'Labs' ? 'Your bookings' : 'Your orders'} action={`${matchingOrders.length} ${orderSection === 'Labs' ? 'booking' : 'order'}${matchingOrders.length === 1 ? '' : 's'}`} />
          {matchingOrders.length ? (
            matchingOrders
              .map((o) => (
                <OrderCard key={o.id} order={o} catalog={catalog} onBookingChanged={order => update(p => ({...p, orders:p.orders.map(x => x.id === order.id ? order : x)}))} onCancel={() => {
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
    }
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

          <Card><Text style={s.heading}>{cartSection === "Labs" ? "Payment after booking" : "Secure payment"}</Text><Text style={s.muted}>{cartSection === "Labs" ? "You will receive payment information shortly after your booking is created." : "Choose online payment or Cash on Delivery. Online orders are confirmed only after successful payment."}</Text></Card>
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
    if (page === "Order Confirmed" && state.orders.find(o => o.id === route?.id)?.kind === "labs" && /pending/i.test(state.orders.find(o => o.id === route?.id)?.status || ""))
      return <View style={{ gap: 20, paddingVertical: 28, alignItems: "center" }}>
        <Icon name="time-outline" color={colors.purple} size={64} />
        <Text style={s.title}>Booking confirmation pending</Text>
        <Text style={[s.muted, { textAlign: "center" }]}>Your request has been saved, but the lab has not confirmed your booking yet. You do not need to submit it again.</Text>
        <Card style={{ alignSelf: "stretch" }}><Text style={s.heading}>Booking ID: {state.orders.find(o => o.id === route?.id)?.providerBookingId || "Awaiting confirmation"}</Text><Text style={s.muted}>You can check the status in My Orders. If it remains pending, contact support with this reference.</Text></Card>
        <View style={{ alignSelf: "stretch", gap: 12 }}>
          <Button label="View booking status" onPress={() => { setOrderSection("Labs");  setStack([{ page: "My Orders" }]); }} />
          <Button secondary label="Contact support" onPress={() => setStack([{ page: "Customer Support" }])} />
        </View>
      </View>;
    if (page === "Order Confirmed" && state.orders.find(o => o.id === route?.id)?.kind === 'products') {
      const result = state.orders.find(o => o.id === route?.id)!;
      return <PaymentResult order={result} onOrders={() => { setOrderSection('Products');  setStack([{page:'My Orders'}]); }} onChanged={order => update(p => ({...p,
        orders: p.orders.map(o => o.id === order.id ? order : o),
      }))} />;
    }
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
            {state.orders.find(o => o.id === route?.id)?.kind === "labs" ? labBookingMessage(state.orders.find(o => o.id === route?.id)!) : state.orders.find(o => o.id === route?.id)?.isTestOrder ? 'UAT test only. No goods or services will be supplied.' : state.orders.find(o => o.id === route?.id)?.paymentMethod === 'cod' ? 'Your order is confirmed. Pay on delivery.' : "Your payment has been verified and your order is confirmed."}{"\n"}{state.orders.find(o => o.id === route?.id)?.kind === "labs" ? `Booking #${state.orders.find(o => o.id === route?.id)?.providerBookingId || "Pending"}` : `Order #${state.orders.find(o => o.id === route?.id)?.orderNumber || route?.id}`}
          </Text>
          {state.orders.find(o => o.id === route?.id)?.kind === 'products' && <>
            <Text style={s.heading}>Amount: INR {(state.orders.find(o => o.id === route?.id)?.total || 0).toFixed(2)}</Text>
            <OrderDocument order={state.orders.find(o => o.id === route?.id)!} />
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
          <SupportContact onError={notify} />
          {supportFooter()}
          {/* Dummy support chat: disabled until a real chat backend is available.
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
          */}
        </>
      );
    if (page === "Notifications")
      return (
        <NotificationsScreen
          isSignedIn={Boolean(state.user?.id)}
          onUnreadCountChange={setUnreadNotifications}
          onExploreOffers={() => go("Offers & Coupons")}
          onOpenNotification={(item: CustomerNotification) => {
            if (item.entityType === "order") {
              setOrderSection("Products");
              go("My Orders");
            } else if (item.entityType === "lab_booking") {
              setOrderSection("Labs");
              go("My Orders");
            } else if (item.entityType === "senior_living" && item.entityId) {
              go("Home Details", { id: item.entityId });
            } else if (item.entityType === "product" && item.entityId) {
              go("Product Details", { id: item.entityId });
            } else if (item.entityType === "offer") {
              go("Offers & Coupons");
            }
          }}
        />
      );

    const policy =
      page === "Privacy Policy"
        ? `
This Privacy Policy governs the manner in which merabetta.com ("we", "us", "our", or "the Platform") collects, uses, maintains, and discloses information from users ("User", "you", or "your") of the website located at https://www.merabetta.com and its associated mobile applications (collectively referred to as the "Site" or "Platform"). merabetta.com is dedicated to providing compassionate elderly care services, and we treat the privacy of our users, caregivers, and their families with the utmost respect and diligence.

 

BY ACCESSING OR USING OUR WEBSITE, MOBILE APPLICATION, OR BY PROVIDING YOUR INFORMATION, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREED TO BE BOUND BY ALL TERMS OF THIS PRIVACY POLICY AND OUR TERMS OF USE. IF YOU DO NOT AGREE, PLEASE EXIT THIS PAGE AND DO NOT USE OUR PLATFORM.

 

Changes to This Privacy Policy

We periodically review and update our Privacy Policy to reflect changes in our services, legal obligations, or industry standards. The revised policy will take effect immediately upon posting on the Platform. We encourage you to review this page periodically to stay informed. Your continued use of the Platform after any revision constitutes your acceptance of the updated policy.

 

Types of Information we collect

 

We collect two broad categories of information: Personally Identifiable Information (PII) and Non-Personally Identifiable Information.

 

a) Personal Identifiable Information 
When you register an account, book a care service, contact our support team, or otherwise interact with the Platform, we may collect:

• Full name of the user, caregiver, or elderly beneficiary
• Date of birth, age, and gender
• Contact details: email address, phone number, and residential address (including PIN code)
• Medical history, health conditions, special care requirements, and emergency contact information
• Photographs or identity documents (for caregiver verification)
• Payment information including credit/debit card numbers, UPI IDs, or net banking credentials (processed via secured payment gateways)
• Feedback, reviews, survey responses, and support correspondence
 

b) Non-personal Identifiable Information 
We may also collect information that does not directly identify you, including:

• Browser type, operating system, device identifiers
• IP address, geographic location data (at city/region level)
• Pages visited, time spent, click patterns, and referral URLs
• Cookies and similar tracking technologies (see Section 9)
 

How do we use your information?

 

The information we collect is used to deliver, improve, and personalize our services. Specifically, we may use your information to:

• Process service bookings, care requests, and payments
• Match suitable caregivers to elderly users based on care needs and preferences
• Communicate service updates, care schedules, reminders, and emergency alerts
• Send promotional offers, newsletters, and health-related information (with your consent)
• Improve the quality of care, conduct research, and analyze usage trends
• Comply with applicable laws, regulations, and legal processes
• Detect, investigate, and prevent fraudulent transactions or misuse of the Platform
• Respond to customer queries and provide after-sales support
 

Sharing and Disclosure of Information

 

We do not sell, trade, or rent your PII to third parties. However, we may share your information in the following circumstances:

a) With Service Providers and Caregivers
To fulfil care bookings and service requests, relevant user information (such as name, address, health conditions, and care preferences) will be shared with verified caregivers, nurses, or partner care facilities. All caregivers on our platform are bound by confidentiality agreements.

b) With trusted third party partners
We may share non-identifiable, aggregated information with analytics providers, marketing partners, and technology vendors who assist us in operating the Platform. These parties are contractually obligated to maintain the confidentiality of your data.

c) Legal and Compliance
We may disclose your information when required by law, court order, or governmental authority, or when we believe disclosure is necessary to protect the safety of any person, prevent fraud, or protect our legal rights.

d) Business Transfers
In the event of a merger, acquisition, or sale of assets, your information may be transferred to the acquiring entity. We will notify you via email or prominent notice on the Platform before your data is transferred and subject to a different privacy policy.

 

Sensitive Health Information

 

Given the nature of elderly care services, we collect and process sensitive health and medical information. We treat all such data with heightened security measures and strict access controls. Health information is used exclusively for the purpose of delivering appropriate care services and is never shared without explicit consent except where required by law or in life-threatening emergencies.

 

Data Retention

 

We retain your personal information for as long as your account is active, as long as needed to provide services, or as required by applicable law. If you wish to delete your account or request removal of your data, we will honour such requests to the extent permitted by legal obligations (e.g., payment records, tax documentation). Certain anonymized, aggregated data may be retained for analytical purposes.

 

Security of your Information

 

We implement a combination of administrative, technical, and physical safeguards to protect your information from unauthorized access, misuse, disclosure, alteration, or destruction. These measures include:

• SSL/TLS encryption for all data transmissions
• Secured and access-controlled servers
• Regular vulnerability assessments and penetration testing
• Role-based access control for internal staff
However, no method of transmission over the Internet or electronic storage is 100% secure. While we strive to use commercially acceptable means to protect your data, we cannot guarantee absolute security.

 

 

Your Rights and Choices

 

You have the following rights with respect to your personal information:

• Access: Request a copy of the personal data we hold about you
• Correction: Request corrections to any inaccurate or incomplete information
• Deletion: Request the deletion of your personal data (subject to legal obligations)
• Portability: Request that your data be transferred to another service provider
• Opt-Out: Unsubscribe from promotional communications at any time
• Consent Withdrawal: Withdraw consent for processing where consent is the legal basis
To exercise any of these rights, please contact us at privacy@merabetta.com. We will respond to verified requests within 30 days.

 

Cookies and Tracking Technology

 

We use cookies, web beacons, and similar tracking technologies to enhance your browsing experience, analysePlatform performance, and personalize content. Types of cookies we use:

• Essential Cookies: Required for the Platform to function correctly
• Analytics Cookies: Help us understand how users interact with the Platform
• Preference Cookies: Remember your settings and preferences
• Marketing Cookies: Used to deliver relevant advertisements (with your consent)
You can control cookie preferences through your browser settings. Disabling cookies may affect certain functionalities of the Platform.

 

Third Party Links and Services 

 

Merabetta.com Platform (aggregated product and Services provider) may contain links to third-party websites, applications, or services, including but not limited to payment gateways, logistics partners, and healthcare or service portals (“Third-Party Services”). These Third-Party Services are operated independently and are not controlled by us.

 

We do not assume any responsibility or liability for the privacy practices, policies, or content of such Third-Party Services. Any personal data you provide to these Third-Party Services shall be governed by their respective privacy policies and terms of use.

 

We recommend that you carefully review the privacy policies of any Third-Party Services before sharing your personal information or engaging in any transactions through such platforms.

 

By accessing or using such Third-Party Services through our Platform, you acknowledge that we shall not be held responsible for any loss, misuse of data, or damages arising from your interaction with such Third-Party Services.

 

Children’s Policy

 

Our services are intended for adult users (family members) seeking care for elderly individuals. We do not knowingly collect personal information from persons under the age of 18. If you believe a minor has submitted personal information to us, please contact us immediately at privacy@merabetta.com and we will promptly delete such information.

 

Grievance Officer

 

In accordance with the Information Technology Act, 2000, and the rules made thereunder, we have appointed a Grievance Officer. If you have any concerns about this Privacy Policy or the handling of your data, please contact:

 

 

 

 

Grievance Officer

Privacy & Compliance Team, MeraBetta.com

Email

privacy@merabetta.com

Website

https://www.merabetta.com

Response Time

Within 30 days of receiving your query

 

 

 

 

Applicable Laws and Jurisdiction

 

This Privacy Policy shall be governed by and construed in accordance with the laws of India, including the Information Technology Act, 2000, the IT (Amendment) Act, 2008, and applicable rules and regulations. Any disputes arising in relation to this Privacy Policy shall be subject to the exclusive jurisdiction of the courts in Pune (Maharashtra )

 

Updates to Policy

 

We reserve the right to update this Privacy Policy at any time. Users will be notified of significant changes via email or a prominent notice on the Platform. The date of the most recent revision will always be displayed at the top of this page.
`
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
1. TERMS OF USE

Welcome to Merabetta.com ("Merabetta", "we", "our", "us"). By accessing, browsing or using this platform, you agree to these Terms of Use ("Terms"). If you do not agree, please do not use the platform.

2. ABOUT MERABETTA

Merabetta is an integrated elderly care platform offering:
- Healthcare products.
- Expert guidance and consultations.
- Community engagement and support.
- Wellness programmes and educational content.
- Travel-related services and information, where available.

Our mission is to create a trusted ecosystem for ageing with dignity, independence and care.

3. ELIGIBILITY

You must be at least 18 years old and capable of forming a legally binding contract to use this platform. A caregiver may use the platform on behalf of an elderly individual and is responsible for having the authority and consent needed to do so.

4. USER ACCOUNT AND REGISTRATION

Some features require registration. You agree to provide accurate and complete information, protect the confidentiality of your account credentials and accept responsibility for activity under your account. We may suspend or terminate access for misuse, fraud, security concerns or other lawful reasons.

5. SERVICES AND PLATFORM NATURE

Merabetta may provide informational content, including videos, articles, expert sessions and educational material; access to healthcare services and providers; community interaction and support spaces; travel-related offerings; and healthcare products. Information on the platform is general in nature and is not a substitute for advice, diagnosis or treatment from a qualified healthcare professional. Consult a qualified professional about your health needs.

6. PRODUCTS, ORDERS AND AVAILABILITY

Product listings are invitations to make an offer to purchase and do not by themselves create a binding sale contract. An order is subject to our acceptance and product availability; confirmation is communicated through the platform. We make reasonable efforts to display accurate descriptions, prices and availability, but errors may occur. We may correct pricing or listing errors and cancel or reject an order where permitted by law, including for pricing errors, unavailability, suspected fraud or payment issues. Product availability is not guaranteed until the order is accepted.

Some products or services may be fulfilled or provided by third-party vendors or service providers. Their terms may also apply. We will address issues in accordance with applicable law and our published policies; nothing in these Terms excludes obligations that cannot legally be excluded.

7. NON-RETURNABLE AND NON-REFUNDABLE PRODUCTS

For hygiene, safety and regulatory reasons, certain product categories may not be eligible for return or refund, including:
- Incontinence and personal hygiene products once opened or used.
- Adult diapers once delivered, subject to remedies required by applicable law.
- Medical consumables and single-use items.
- Nutritional supplements and ingestible products.
- Medical devices that have been opened, installed or used.
- Customized or made-to-order products.

For other products in these categories, a return may be considered only if the product is unused, unopened and in its original sealed packaging, subject to verification. These restrictions do not limit any remedy required by applicable law, including for a damaged, defective, incorrect or materially misdescribed product. Please also refer to our Return and Refund Policy.

8. PAYMENTS AND TRANSACTIONS

Payments are processed through secure third-party payment gateways. You must use valid payment details and be authorized to use the chosen payment method. Order or payment confirmation is based on the payment status verified and recorded by our systems. Suspected fraudulent transactions may be declined or investigated and may result in appropriate action in accordance with applicable law.

9. USER CONDUCT

You agree not to post false, harmful, abusive or misleading content; publicly share another person's sensitive personal or medical information; use the platform for fraudulent or illegal activities; or interfere with platform security or operations. Violations may result in content removal, account restriction or other action permitted by law.

10. COMMUNITY AND USER-GENERATED CONTENT

The platform may include discussion forums, support groups and story-sharing spaces. You retain ownership of content you post. By posting content, you grant Merabetta a non-exclusive, royalty-free licence to host, use, reproduce and display that content as needed to operate and present the platform. You are responsible for the content you share and must have the rights and permissions required to share it. User-generated content is not verified or endorsed by Merabetta, and we do not guarantee its accuracy.

11. THIRD-PARTY SERVICES

The platform may link to or rely on third-party payment gateways, healthcare providers, delivery partners, travel providers and technology services. These services may be governed by their own terms and privacy policies. We do not control third-party systems and cannot guarantee their uninterrupted availability or performance. This does not limit any responsibility that applicable law places on Merabetta.

12. SERVICE AVAILABILITY AND LIABILITY

We do not warrant that the platform will always be uninterrupted, timely, secure or error-free. To the extent permitted by applicable law, Merabetta is not liable for indirect or consequential loss arising from use of the platform. Nothing in these Terms excludes or limits liability, consumer rights or remedies that cannot legally be excluded or limited.

13. CHANGES TO THESE TERMS

We may update these Terms from time to time. The updated version will be published on the platform with a revised effective date. Continued use after the update takes effect means you accept the updated Terms, to the extent permitted by law.

14. GOVERNING LAW AND CONTACT

These Terms are governed by the laws of India, subject to applicable consumer protection laws and the jurisdiction of competent courts.

Company: Vision55 Megacare Private Limited
Brand: Merabetta
Website: https://merabetta.com/
Phone: +91 89991 88267
`;
    const policyContent = remotePolicy?.content ?? policy;
    const policyHtml = /<\/?[a-z][^>]*>/i.test(policyContent)
      ? policyContent
      : policyContent.split(/\r?\n+/).filter(Boolean).map(line => `<p>${line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`).join('');
    const policyBlocks = policyContent
      .split(/\r?\n\s*\r?\n+/)
      .map((block) => block.trim())
      .filter(Boolean);
    return (
      <Card>
        <Icon name="document-text-outline" color={colors.purple} size={34} />
        <Text style={s.heading}>{page}</Text>
        {remotePolicy ? <WebView
          originWhitelist={['*']}
          scrollEnabled={false}
          onMessage={event => { const height = Number(event.nativeEvent.data); if (Number.isFinite(height) && height > 0) setPolicyHeight(current => Math.max(current, Math.min(height + 24, 20000))); }}
          injectedJavaScript="(function(){function report(){window.ReactNativeWebView.postMessage(String(Math.max(document.body.scrollHeight,document.documentElement.scrollHeight)));} report(); setTimeout(report,300); setTimeout(report,1000); if(window.ResizeObserver){new ResizeObserver(report).observe(document.body);}})(); true;"
          style={{ height: policyHeight, width: '100%', backgroundColor: 'transparent' }}
          source={{ html: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"/><style>body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;color:#63576E;font-size:16px;line-height:1.6;margin:0;padding:0 2px 24px}h1,h2,h3{color:#3D294C;margin:18px 0 8px}p{margin:0 0 14px}ul,ol{padding-left:24px;margin-top:0}li{margin-bottom:7px}strong{color:#3D294C}</style></head><body>${policyHtml}</body></html>` }}
        /> : null}
        {!remotePolicy && <View style={{ gap: 14, alignSelf: "stretch" }}>
          {policyBlocks.map((block, index) => {
            const lines = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
            const isList = lines.every((line) => /^(?:[•â€¢*-]|\d+[.)])\s*/.test(line));
            const isHeading = !isList && block.length < 100 &&
              (/^\d+\.\s+[A-Z]/.test(block) ||
                /^[A-Z][A-Z0-9 &'’()/-]{2,}$/.test(block) ||
                /^[A-Z][^.!?\n]{1,75}$/.test(block));

            if (isHeading) {
              return <Text key={index} style={[s.heading, { fontSize: 16, marginTop: 4 }]}>{block}</Text>;
            }
            if (isList) {
              return (
                <View key={index} style={{ gap: 8, paddingLeft: 8 }}>
                  {lines.map((line, lineIndex) => (
                    <Text key={lineIndex} style={s.muted}>
                      •  {line.replace(/^(?:[•â€¢*-]|\d+[.)])\s*/, "")}
                    </Text>
                  ))}
                </View>
              );
            }
            return <Text key={index} style={s.muted}>{block}</Text>;
          })}
        </View>}
      </Card>
    );
  }
  if (!ready) return <StartupSplash />;
  const body = state.user ? render() : null;
  // These screens scroll themselves; nesting them in a ScrollView would disable virtualisation.
  const scrollsItself = (page === "Lab Categories" && !!selectedLab) || (React.isValidElement(body) && body.type === CatalogList);
  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top", "left", "right"]} style={s.shell}>
        <AppBackdrop home={page === 'Home'} />
        {!state.user ? (
          <Auth />
        ) : (
          <>
            {page !== 'Home' && <PageHeader
              title={page === 'Products' ? categoryLabel(categories.find(c => c.id === route?.category)?.name || 'All Products') : page === 'Lab Tests' ? (filter === 'All' ? (route?.catalogType === 'package' ? 'All Packages' : 'All Tests') : categoryLabel(filter)) : page === 'Cart' ? 'My Cart' : page}
              onBack={() => route ? back() : switchTab('Home')}
              onNotifications={() => go('Notifications')} onWishlist={() => go('Wishlist')}
              unreadNotifications={unreadNotifications}
            />}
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
              {scrollsItself ? body : <>
              <ScrollView
                ref={checkoutScroll}
                key={`${page}-${route?.id || ""}-${route?.category || ""}-${route?.labId || ""}`}
                onScroll={event => { scrollOffset.current = event.nativeEvent.contentOffset.y; }}
                scrollEventThrottle={16}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                onLayout={event => { if (page === "Home") setHomeViewport(event.nativeEvent.layout.height); }}
                contentContainerStyle={[s.content, page === "Home" && { padding: 12, gap: 8 }, page === "Product Details" && !selected?.lab && { paddingTop: 6 }]}
              >
                {body}
              </ScrollView></>}
            </KeyboardAvoidingView>
            {page === "Homes" && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chat on WhatsApp"
                onPress={() => {
                  const msg = encodeURIComponent(
                    "Hi Merabetta, I'm exploring senior living homes and need help."
                  );
                  void Linking.openURL(`https://wa.me/918999188267?text=${msg}`).catch(
                    () => {}
                  );
                }}
                style={{
                  position: "absolute",
                  right: 16,
                  bottom: Math.max(insets.bottom, 10) + 84,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  backgroundColor: "#e9f7f0",
                  borderWidth: 1,
                  borderColor: "#c8ebd9",
                  borderRadius: 999,
                  paddingHorizontal: 13,
                  paddingVertical: 9,
                  shadowColor: "#1f2937",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.1,
                  shadowRadius: 10,
                  elevation: 4,
                }}
              >
                <Icon name="logo-whatsapp" size={17} color="#117a52" />
                <Text style={{ fontSize: 12.5, fontWeight: "700", color: "#117a52" }}>
                  Chat
                </Text>
              </Pressable>
            )}
            <View
              style={[s.nav, { paddingBottom: Math.max(insets.bottom, page === 'Home' ? 5 : 10) }, page === 'Home' && { paddingTop: 4 }]}
            >
              {(Object.keys(tabIcons) as Tab[]).map((t) => (
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === t && !route }}
                  accessibilityLabel={t === "Cart" ? `Cart, ${count} items` : t}
                  key={t}
                  onPress={() => switchTab(t)}
                  style={[s.navItem, page === 'Home' && { minHeight: 42 }, tab === t && t !== 'Cart' && s.activeNav, tab === t && (t === 'Home' || t === 'Categories') && { backgroundColor: colors.purple }]}
                >
                  {t === "Cart" ? (
                    <View style={s.cartNav}>
                      <Icon name="cart-outline" color="#FFFFFF" size={23} />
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
                      color={tab === t && (t === 'Home' || t === 'Categories') ? '#FFFFFF' : tab === t ? colors.purple : colors.muted}
                    />
                  )}
                  <Text
                    style={[
                      s.navText,
                      tab === t && { color: t === 'Home' || t === 'Categories' ? '#FFFFFF' : colors.purple, fontWeight: "700" },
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
            <Modal visible={paymentOpen} onDismiss={() => { paymentDismissResolver.current?.(); paymentDismissResolver.current = null; }} transparent animationType="fade" onRequestClose={()=>{if(!placing)setPaymentOpen(false);}}><View style={s.modal}><Card>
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
            <Modal
              visible={NOTIFICATIONS_UI_ENABLED && pushPromptOpen}
              transparent
              animationType="fade"
              onRequestClose={() => {
                if (!pushPromptBusy) setPushPromptOpen(false);
              }}
            >
              <View style={s.modal}>
                <Card>
                  <View style={{ alignItems: "center", gap: 10 }}>
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 16,
                        backgroundColor: colors.lavenderLight,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name="notifications-outline" size={26} color={colors.purple} />
                    </View>
                    <Text style={[s.title, { textAlign: "center" }]}>
                      Stay updated on your orders &amp; care
                    </Text>
                    <Text style={[s.muted, { textAlign: "center" }]}>
                      Allow notifications to receive instant updates on order delivery, lab
                      reports, and senior living enquiries.
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: pushPromoOptIn, disabled: pushPromptBusy }}
                    disabled={pushPromptBusy}
                    onPress={() => setPushPromoOptIn((value) => !value)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      padding: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: pushPromoOptIn ? colors.purple : colors.line,
                      backgroundColor: pushPromoOptIn ? colors.lavenderLight : colors.surface,
                    }}
                  >
                    <Icon
                      name={pushPromoOptIn ? "checkbox" : "square-outline"}
                      size={22}
                      color={pushPromoOptIn ? colors.purple : colors.muted}
                    />
                    <Text style={[s.muted, { flex: 1, color: colors.ink }]}>
                      Also send me promotional offers, discounts &amp; new care services
                    </Text>
                  </Pressable>
                  <Button
                    loading={pushPromptBusy}
                    label="Allow Notifications"
                    onPress={async () => {
                      if (pushPromptBusy) return;
                      setPushPromptBusy(true);
                      try {
                        if (Platform.OS !== "web") {
                          await SecureStore.setItemAsync("merabetta-push-prompted-v1", "1");
                        }
                        await syncPushDevice({
                          signedIn: true,
                          askPermission: true,
                          marketingOptIn: pushPromoOptIn,
                        });
                      } catch {
                        // Permission errors are surfaced in Notifications settings if needed.
                      } finally {
                        setPushPromptBusy(false);
                        setPushPromptOpen(false);
                      }
                    }}
                  />
                  <Button
                    secondary
                    disabled={pushPromptBusy}
                    label="Not now"
                    onPress={async () => {
                      if (Platform.OS !== "web") {
                        await SecureStore.setItemAsync("merabetta-push-prompted-v1", "1").catch(
                          () => {},
                        );
                      }
                      setPushPromptOpen(false);
                    }}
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
