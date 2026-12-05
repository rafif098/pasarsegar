import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('pasarsegar_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('pasarsegar_cart', JSON.stringify(items));
  }, [items]);

  const addItem = (product, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id_produk === product.id_produk);
      if (idx > -1) {
        const nextQty = Math.min(prev[idx].jumlah_beli + qty, product.stok);
        return prev.map((item, i) =>
          i === idx
            ? { ...item, jumlah_beli: nextQty, harga: product.harga, stok: product.stok }
            : item
        );
      }
      return [
        ...prev,
        {
          id_produk: product.id_produk,
          nama_produk: product.nama_produk,
          harga: Number(product.harga),
          satuan: product.satuan,
          stok: product.stok,
          foto_url: product.foto_url,
          nama_toko_mitra: product.nama_toko_mitra,
          jumlah_beli: Math.min(qty, product.stok),
        },
      ];
    });
  };

  const updateQty = (productId, nextQty) => {
    if (nextQty <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.id_produk === productId
          ? { ...item, jumlah_beli: Math.min(nextQty, item.stok) }
          : item
      )
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((item) => item.id_produk !== productId));
  };

  const clearCart = () => setItems([]);

  const summary = useMemo(() => {
    const totalItems = items.reduce((acc, item) => acc + item.jumlah_beli, 0);
    const totalPrice = items.reduce((acc, item) => acc + Number(item.harga) * item.jumlah_beli, 0);
    return { totalItems, totalPrice };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalItems: summary.totalItems,
        totalPrice: summary.totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
