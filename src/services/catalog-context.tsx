import type { PricingSettings } from './commerce';
import { AppState } from 'react-native';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";
import type { CatalogData, Lab, Product } from "../data/types";
import { request } from "./customer-api";
import { useStore } from "./store";
import { buildCatalog } from "./catalog-model";
import { loadCatalog } from "./catalog-service";
const empty: CatalogData = {
  categories: [],
  products: [],
  labs: [],
  tests: [],
  offerings: [],
};
type Value = ReturnType<typeof buildCatalog> & {
  pricingSettings: PricingSettings | undefined;
  labSync: { status: string; pages_done?: number; processed?: number; total?: number; error?: string };
  loading: boolean;
  error: string;
  retry: () => void;
  labLoading: boolean;
  labError: string;
  reloadLabs: () => void;
};
const Context = createContext<Value>(null!);
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { state } = useStore();
  const [remoteTests, setRemoteTests] = useState<Product[]>([]);
  const [directory, setDirectory] = useState<Lab[]>([]);
  const [labLoading, setLabLoading] = useState(false);
  const [labError, setLabError] = useState("");
  const [labSync, setLabSync] = useState<Value["labSync"]>({ status: "idle" });
  const generation = useRef(0);
  const reloadLabs = useCallback(() => {
    const current = ++generation.current;
    if (!state.user?.id) { setRemoteTests([]); setDirectory([]); setLabError(""); setLabLoading(false); return; }
    setLabLoading(true); setLabError("");
    (async () => {
      try {
        const labs = await request<{ data: Lab[] }>("/labs/lablisting?limit=100");
        if (current !== generation.current) return;
        setDirectory(labs.data.map(lab => lab.id === "redcliffe" ? { ...lab, name: "Merabetta", description: "Trusted tests and health packages" } : lab));
        const tests = await request<{ data: Product[]; sync?: Value["labSync"] }>("/redcliffe/catalog");
        if (current === generation.current) { setRemoteTests(tests.data.map(test => ({ ...test, labName: "Merabetta" }))); setLabSync(tests.sync || { status: "complete" }); }
      } catch (e) { if (current === generation.current) { setLabError(e instanceof Error ? e.message : "Could not load lab tests."); } }
      finally { if (current === generation.current) setLabLoading(false); }
    })();
  }, [state.user?.id]);
  useEffect(() => { reloadLabs(); return () => { generation.current++; }; }, [reloadLabs]);
  useEffect(() => {
    if (!state.user?.id || labLoading) return;
    const timer = setTimeout(reloadLabs, labSync.status === "complete" && !labError ? 60000 : 5000);
    return () => clearTimeout(timer);
  }, [state.user?.id, labLoading, labSync, labError, reloadLabs]);
  const [pricingSettings, setPricingSettings] = useState<PricingSettings>();
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    Promise.all([loadCatalog(controller.signal), request<{data: PricingSettings}>("/pricing-settings")])
      .then(([d, settings]) => {
        if (!controller.signal.aborted) { setData(d); setPricingSettings(settings.data); }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "We could not load the catalogue. Check your connection and try again.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [version]);
  useEffect(() => { const listener = AppState.addEventListener('change', state => { if (state === 'active') setVersion(value => value + 1); }); return () => listener.remove(); }, []);
  const catalog = useMemo(() => buildCatalog(data), [data]);
  return (
    <Context.Provider
      value={{
        ...catalog,
        pricingSettings,
        tests: remoteTests,
        catalog: [...catalog.products, ...remoteTests],
        labs: directory.filter(lab => lab.active && lab.id === "redcliffe"),
        labDirectory: directory,
        labLoading, labError, labSync, reloadLabs,
        loading,
        error,
        retry: () => setVersion((v) => v + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useCatalog = () => useContext(Context);
