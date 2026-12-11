import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import type { CartItem, Order, PaginationInfo, Product, User } from "./types";

const CART_STORAGE_KEY = "altash_cart";

const loadInitialCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export type SortOption = "featured" | "price-low" | "price-high";

export function useStore() {
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [categories, setCategories] = useState<string[]>(["All"]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearchState] = useState("");
  const [category, setCategoryState] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [inStockOnly, setInStockOnly] = useState(true);
  const [dealsOnly, setDealsOnly] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [user, setUser] = useState<User | null>(null);

  const setCategory = useCallback((nextCategory: string) => {
    setCategoryState(nextCategory);
    setPage(1);
  }, []);

  const setSubmittedSearch = useCallback((nextSearch: string) => {
    setSubmittedSearchState(nextSearch);
    setPage(1);
  }, []);

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError("");
    try {
      const data = await api.productsPage(category, submittedSearch, page, 12);
      setProducts(data.products);
      setSelectedProduct((current) => {
        if (!current) return null;
        return (
          data.products.find((product) => product.id === current.id) ?? current
        );
      });
      setPagination(data.pagination);
    } catch (error) {
      setProductsError(
        error instanceof Error ? error.message : "Unable to load products",
      );
    } finally {
      setProductsLoading(false);
    }
  }, [category, submittedSearch, page]);

  useEffect(() => {
    let cancelled = false;
    api
      .categories()
      .then((items) => {
        if (!cancelled)
          setCategories(["All", ...items.map((item) => item.name)]);
      })
      .catch(() => {
        if (!cancelled) setCategories(["All"]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void refreshProducts();
    }, 15000);

    const handleFocus = () => {
      void refreshProducts();
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshProducts]);

  useEffect(() => {
    let cancelled = false;
    setProductsLoading(true);
    setProductsError("");
    api
      .productsPage(category, submittedSearch, page, 12)
      .then((data) => {
        if (cancelled) return;
        setProducts(data.products);
        setPagination(data.pagination);
      })
      .catch((error) => {
        if (cancelled) return;
        setProductsError(
          error instanceof Error ? error.message : "Unable to load products",
        );
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category, submittedSearch, page]);

  useEffect(() => {
    api
      .session()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    try {
      const list = await api.orders();
      setOrders(list);
    } catch {
      setOrders([]);
    }
  }, [user]);

  useEffect(() => {
    if (!ordersOpen || !user) return;
    let cancelled = false;
    api
      .orders()
      .then((list) => {
        if (!cancelled) setOrders(list);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ordersOpen, user]);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + 1, product.stock);
        return current.map((item) =>
          item.id === product.id
            ? { ...item, stock: product.stock, quantity: nextQty }
            : item,
        );
      }
      return [...current, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (id: number, amount: number) =>
    setCart((current) =>
      current
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = Math.min(item.quantity + amount, item.stock);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0),
    );

  const clearCart = () => setCart([]);

  const cancelOrder = useCallback(
    async (orderId: number) => {
      await api.cancelOrder(orderId);
      await Promise.all([loadOrders(), refreshProducts()]);
    },
    [loadOrders, refreshProducts],
  );

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      if (inStockOnly && product.stock <= 0) return false;
      if (
        dealsOnly &&
        !(product.comparePrice && product.comparePrice > product.price)
      )
        return false;
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === "price-low") sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === "price-high") sorted.sort((a, b) => b.price - a.price);
    else sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    return sorted;
  }, [products, inStockOnly, dealsOnly, sortBy]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const resetStore = () => {
    setCategory("All");
    setSubmittedSearch("");
    setSearch("");
    setDealsOnly(false);
    setSortBy("featured");
    setPage(1);
  };

  return {
    products,
    productsLoading,
    productsError,
    refreshProducts,
    visibleProducts,
    categories,
    page,
    setPage,
    pagination,
    search,
    setSearch,
    submittedSearch,
    setSubmittedSearch,
    category,
    setCategory,
    sortBy,
    setSortBy,
    inStockOnly,
    setInStockOnly,
    dealsOnly,
    setDealsOnly,
    cart,
    setCart,
    clearCart,
    cartOpen,
    setCartOpen,
    accountOpen,
    setAccountOpen,
    ordersOpen,
    setOrdersOpen,
    orders,
    loadOrders,
    selectedProduct,
    setSelectedProduct,
    user,
    setUser,
    addToCart,
    changeQuantity,
    cancelOrder,
    cartCount,
    subtotal,
    resetStore,
  };
}
