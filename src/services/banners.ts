import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { request } from './customer-api';

type PageBanner = { banner_key: string; page_name: string; banner_name: string; image_path: string; width_px: number; height_px: number; is_active: boolean };
let cached: PageBanner[] = [];
let fetchedAt = 0;
let pending: Promise<PageBanner[]> | null = null;
function fetchBanners() {
  if (pending) return pending;
  if (Date.now() - fetchedAt < 15000) return Promise.resolve(cached);
  pending = request<{ data: PageBanner[] }>('/banners').then(result => {
    cached = result.data; fetchedAt = Date.now(); return cached;
  }).finally(() => { pending = null; });
  return pending;
}
export function usePageBanner(key: string) {
  const banners = usePageBanners();
  return banners.find(banner => banner.banner_key === key);
}
export function usePageBanners() {
  const [banners, setBanners] = useState(cached);
  useEffect(() => {
    let active = true;
    const refresh = () => { void fetchBanners().then(data => { if (active) setBanners(data); }).catch(() => {}); };
    refresh();
    const timer = setInterval(refresh, 30000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { active = false; clearInterval(timer); listener.remove(); };
  }, []);
  return banners;
}
