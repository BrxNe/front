import React, { createContext, useContext, useState, useEffect } from "react";
import { Product, CartItem } from "@/types/product";
import { toast } from "sonner";

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  getCartCount: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    const savedCart = localStorage.getItem("cart");
    return savedCart ? JSON.parse(savedCart) : [];
  });

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product: Product) => {
    // Verificar se tem estoque
    if (product.estoque <= 0) {
      toast.error(`Produto "${product.nome}" sem estoque disponível`);
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.id === product.id);

      if (existing) {
        // Verificar se a nova quantidade não excede o estoque
        const novaQuantidade = existing.quantity + 1;
        if (novaQuantidade > product.estoque) {
          toast.error(`Estoque insuficiente. Disponível: ${product.estoque} unidades`);
          return prevCart;
        }
        toast.success("Quantidade atualizada!");
        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: novaQuantidade }
            : item
        );
      }

      toast.success("Produto adicionado!");
      return [
        ...prevCart,
        {
          id: product.id,
          nome: product.nome,
          preco: product.preco,
          imagemUrl: product.imagemUrl,
          quantity: 1,
          estoque: product.estoque, // Guardar estoque para validação
        },
      ];
    });
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
    toast.success("Produto removido");
  };

  const updateQuantity = async (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    // Buscar estoque atual do produto para validação
    try {
      const { getProduto } = await import("@/lib/apiClient");
      const produto = await getProduto(productId);
      
      if (quantity > produto.estoque) {
        toast.error(`Estoque insuficiente. Disponível: ${produto.estoque} unidades`);
        // Ajustar para o máximo disponível
        setCart((prev) =>
          prev.map((item) =>
            item.id === productId 
              ? { ...item, quantity: produto.estoque, estoque: produto.estoque }
              : item
          )
        );
        return;
      }

      setCart((prev) =>
        prev.map((item) =>
          item.id === productId 
            ? { ...item, quantity, estoque: produto.estoque }
            : item
        )
      );
    } catch (error) {
      // Se não conseguir buscar, verificar estoque salvo no item
      setCart((prev) => {
        const item = prev.find((i) => i.id === productId);
        
        if (item?.estoque !== undefined && quantity > item.estoque) {
          toast.error(`Estoque insuficiente. Disponível: ${item.estoque} unidades`);
          return prev.map((i) =>
            i.id === productId 
              ? { ...i, quantity: item.estoque }
              : i
          );
        }

        return prev.map((i) =>
          i.id === productId ? { ...i, quantity } : i
        );
      });
    }
  };

  const clearCart = () => setCart([]);

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.preco * item.quantity, 0);
  };

  const getCartCount = () => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getCartTotal,
        getCartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
