import type { Product } from '../data/types';

export type ProductDetail = { label: string; value: string };
const labels: Record<string, string> = {
  source_attributes: 'Measurements', pack_of: 'Pack of', pack_size: 'Pack size',
  pack_quantity: 'Pack quantity', country_of_origin: 'Country of origin', sku: 'SKU',
  color: 'Color', colour: 'Color', dimensions: 'Dimensions',
  product_weight: 'Product weight', productweight: 'Product weight', weight: 'Product weight',
  ideal_for: 'Ideal for', idealfor: 'Ideal for', 'ideal for': 'Ideal for',
  warranty_description: 'Warranty',
};
function hiddenDetail(key: string) {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  return normalized.startsWith('amazon') || ['sku', 'targetaudience', 'sourceworkbook', 'merchantshippinggroup', 'recommendedbrowsenodes', 'externalproductinformation', 'conditiontype', 'supplierdeclareddghzregulation'].includes(normalized);
}
function labelFor(key: string) {
  return labels[key.toLowerCase()] || key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
export function productDetails(product: Pick<Product, 'attributes' | 'sku'>): ProductDetail[] {
  const details: ProductDetail[] = [];
  const add = (label: string, value: unknown) => {
    if (value === null || value === undefined) return;
    if (typeof value === 'string') {
      const text = value.trim();
      if (!text) return;
      if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
        try { add(label, JSON.parse(text)); return; } catch { /* Display plain text. */ }
      }
      details.push({ label, value: text });
    } else if (typeof value === 'number' && Number.isFinite(value)) details.push({ label, value: String(value) });
    else if (typeof value === 'boolean') details.push({ label, value: value ? 'Yes' : 'No' });
    else if (Array.isArray(value)) {
      if (value.every(item => ['string', 'number', 'boolean'].includes(typeof item))) {
        const text = value.map(String).filter(Boolean).join(', ');
        if (text) details.push({ label, value: text });
      } else value.forEach((item, index) => add(`${label} ${index + 1}`, item));
    } else if (typeof value === 'object') {
      for (const [key, nested] of Object.entries(value)) if (!hiddenDetail(key)) add(label ? `${label} · ${labelFor(key)}` : labelFor(key), nested);
    }
  };
  const attrs = product.attributes;
  if (attrs && typeof attrs === 'object' && !Array.isArray(attrs)) {
    for (const [key, value] of Object.entries(attrs)) {
      if (hiddenDetail(key)) continue;
      // Source attributes are a container for named specifications when structured.
      const container = key === 'source_attributes' && value && typeof value === 'object';
      add(container ? '' : labelFor(key), value);
    }
  }
  const priority: Record<string, number> = { 'size': 0, 'color': 1, 'material': 2, 'product weight': 3, 'ideal for': 4 };
  const seen = new Set<string>();
  const unique = details.filter(item => {
    const leaf = item.label.split(' \u00b7 ').pop()!.toLowerCase();
    const key = leaf + '\u0000' + item.value.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.map((item, index) => ({ item, index })).sort((a, b) => {
    const rank = (label: string) => priority[label.split(' \u00b7 ').pop()!.toLowerCase()] ?? 99;
    return rank(a.item.label) - rank(b.item.label) || a.index - b.index;
  }).map(({ item }) => item);
}
