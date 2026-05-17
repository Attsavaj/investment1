// ============================================================
// STORE CONTEXT — single source of truth for the React app.
// Holds transactions (from the backend), the API token, theme,
// toasts, and exposes mutation helpers + a memoized summary.
// ============================================================

import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '../lib/api.js';
import { portfolioSummary } from '../lib/portfolio.js';

const THEME_KEY = 'investment1.theme';
const StoreContext = createContext(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

export function StoreProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [theme, setThemeState] = useState(() => localStorage.getItem(THEME_KEY) || 'dark');
  const [toasts, setToasts] = useState([]);
  const [prices, setPrices] = useState({});       // { [ticker]: { price_thb, source, change24h, updated_at, ... } }
  const [pricesLoading, setPricesLoading] = useState(false);

  const tokenRef = useRef('');
  useEffect(() => { tokenRef.current = token; }, [token]);

  // ---------- theme ----------
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  const toggleTheme = useCallback(() => {
    setThemeState((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }, []);

  // ---------- toasts ----------
  const toast = useCallback(({ msg, kind }) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2400);
  }, []);

  // ---------- data loading ----------
  const refresh = useCallback(async () => {
    const list = await api.listTransactions(tokenRef.current);
    setTransactions(list);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const tok = await api.getToken();
        setToken(tok);
        tokenRef.current = tok;
        const [txns, priceMap] = await Promise.all([
          api.listTransactions(tok),
          api.getPrices(tok).catch(() => ({})),
        ]);
        setTransactions(txns);
        setPrices(priceMap || {});
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ---------- mutations (throw on failure so callers can surface errors) ----------
  const addTxn = useCallback(async (payload) => {
    const t = await api.addTransaction(payload, tokenRef.current);
    await refresh();
    return t;
  }, [refresh]);

  const updateTxn = useCallback(async (id, patch) => {
    const t = await api.updateTransaction(id, patch, tokenRef.current);
    await refresh();
    return t;
  }, [refresh]);

  const deleteTxn = useCallback(async (id) => {
    await api.deleteTransaction(id, tokenRef.current);
    await refresh();
  }, [refresh]);

  const reseed = useCallback(async () => {
    await api.reseed(tokenRef.current);
    await refresh();
  }, [refresh]);

  const clearAll = useCallback(async () => {
    await api.clearAll(tokenRef.current);
    await refresh();
  }, [refresh]);

  const regenerateToken = useCallback(async () => {
    const t = await api.regenerateToken();
    setToken(t);
    tokenRef.current = t;
    return t;
  }, []);

  // ---------- market prices ----------
  const refreshPrices = useCallback(async () => {
    setPricesLoading(true);
    try {
      const d = await api.refreshPrices(tokenRef.current);
      if (d.prices) setPrices(d.prices);
      return d;
    } finally {
      setPricesLoading(false);
    }
  }, []);

  const setManualPrice = useCallback(async (ticker, asset_type, price_thb) => {
    const updated = await api.setManualPrice(ticker, asset_type, price_thb, tokenRef.current);
    if (updated) setPrices(updated);
  }, []);

  // ---------- derived ----------
  const summary = useMemo(() => portfolioSummary(transactions, prices), [transactions, prices]);

  const value = {
    transactions,
    summary,
    loading,
    error,
    theme,
    toggleTheme,
    token,
    regenerateToken,
    toast,
    toasts,
    refresh,
    addTxn,
    updateTxn,
    deleteTxn,
    reseed,
    clearAll,
    prices,
    pricesLoading,
    refreshPrices,
    setManualPrice,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
