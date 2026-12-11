import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { extractApiError } from "../services/api";
import { useAuth } from "./AuthContext";

const EMPTY_CART = {
  id: 0,
  items: [],
  item_count: 0,
  subtotal: 0,
  discount_total: 0,
  shipping_fee: 0,
  total_amount: 0,
};

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3200 ? null : prev));
    }, 3400);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get("/api/cart");
      setCart(data);
    } catch {
      // Keep current state
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (productId, variantId, quantity = 1) => {
    try {
      const { data } = await api.post("/api/cart/items", {
        product_id: productId,
        variant_id: variantId,
        quantity,
      });
      setCart(data);
      showToast("Added to your MODAVÉ bag.");
      return data;
    } catch (err) {
      const msg = extractApiError(err, "Unable to add item to bag.");
      showToast(msg, "error");
      throw err;
    }
  };

  const addOutfit = async (outfitId, selections = null, preferredSize = null) => {
    try {
      const { data } = await api.post(`/api/cart/outfits/${outfitId}`, {
        selections,
        preferred_size: preferredSize,
      });
      setCart(data);
      showToast("Complete curated outfit added to your bag.");
      return data;
    } catch (err) {
      const msg = extractApiError(err, "Unable to add outfit to bag.");
      showToast(msg, "error");
      throw err;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const { data } = await api.put(`/api/cart/items/${itemId}`, { quantity });
      setCart(data);
      return data;
    } catch (err) {
      showToast(extractApiError(err, "Unable to update quantity."), "error");
      throw err;
    }
  };

  const removeItem = async (itemId) => {
    try {
      const { data } = await api.delete(`/api/cart/items/${itemId}`);
      setCart(data);
      showToast("Item removed from bag.");
      return data;
    } catch (err) {
      showToast(extractApiError(err, "Unable to remove item."), "error");
      throw err;
    }
  };

  const clearCartLocal = () => setCart(EMPTY_CART);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        toast,
        showToast,
        dismissToast: () => setToast(null),
        refreshCart,
        addItem,
        addOutfit,
        updateQuantity,
        removeItem,
        clearCartLocal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
