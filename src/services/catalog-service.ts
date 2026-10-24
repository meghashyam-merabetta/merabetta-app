import { request } from './customer-api';
import { validateCatalog } from './catalog-model';
import type { CatalogData } from '../data/types';
export async function loadCatalog(signal?: AbortSignal): Promise<CatalogData> {
  if (signal?.aborted) throw new Error('Catalogue request cancelled');
  const result = await request<{data: CatalogData}>('/products/catalog');
  if (signal?.aborted) throw new Error('Catalogue request cancelled');
  return validateCatalog(result.data);
}
