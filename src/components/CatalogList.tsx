import React, { memo, useCallback, useMemo, useRef } from 'react';
import { FlatList, Platform, View } from 'react-native';
import type { Product } from '../data/types';
import { TestCard } from './TestPresentation';
import { ProductCard } from './ui';
import { s } from '../theme';

type Actions = {
  onOpen: (product: Product) => void;
  onAdd: (product: Product) => void;
  onWish: (product: Product) => void;
  onCart: () => void;
};

// Memoised so that scrolling and app-level updates only redraw cards that changed.
const CatalogCard = memo(function CatalogCard({ product, inCart, wished, actions }: {
  product: Product; inCart: boolean; wished: boolean; actions: Actions;
}) {
  if (product.lab) return <View style={{ paddingBottom: 8 }}>
    <TestCard product={product} inCart={inCart} onOpen={() => actions.onOpen(product)} onAdd={() => actions.onAdd(product)} onCart={actions.onCart} />
  </View>;
  return <ProductCard product={product} wished={wished} onOpen={() => actions.onOpen(product)} onAdd={() => actions.onAdd(product)} onWish={() => actions.onWish(product)} />;
});

/** Virtualised listing: only cards near the screen are mounted, so there is no "load more" step. */
export function CatalogList({ items, lab, cart, wishlist, header, empty, ...callbacks }: Actions & {
  items: Product[];
  lab: boolean;
  cart: Record<string, number>;
  wishlist: string[];
  header: React.ReactElement;
  empty: React.ReactElement;
}) {
  const latest = useRef<Actions>(callbacks);
  latest.current = callbacks;
  const actions = useMemo<Actions>(() => ({
    onOpen: product => latest.current.onOpen(product),
    onAdd: product => latest.current.onAdd(product),
    onWish: product => latest.current.onWish(product),
    onCart: () => latest.current.onCart(),
  }), []);
  const renderItem = useCallback(({ item }: { item: Product }) => (
    <CatalogCard product={item} inCart={!!cart[item.id]} wished={wishlist.includes(item.id)} actions={actions} />
  ), [cart, wishlist, actions]);
  const columns = lab ? 1 : 2;
  // Row spacing is padding/margin rather than `gap`, which would skew FlatList's offset estimates.
  return <FlatList
    style={{ flex: 1 }}
    data={items}
    renderItem={renderItem}
    keyExtractor={item => item.id}
    numColumns={columns}
    columnWrapperStyle={columns > 1 ? { gap: 8, marginBottom: 8 } : undefined}
    ListHeaderComponent={<View style={{ gap: 14, paddingBottom: 14 }}>{header}</View>}
    ListEmptyComponent={empty}
    contentContainerStyle={[s.content, { gap: 0 }]}
    initialNumToRender={8}
    maxToRenderPerBatch={8}
    updateCellsBatchingPeriod={30}
    windowSize={11}
    keyboardShouldPersistTaps="handled"
    keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
    showsVerticalScrollIndicator={false}
  />;
}
