import { X, Minus, Plus, ShoppingBag, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useCart } from "@/contexts/CartContext";
import { useNavigate } from "react-router-dom";
import { formatCurrency, formatNumber } from "@/lib/utils";

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Cart = ({ isOpen, onClose }: CartProps) => {
  const { cart, removeFromCart, updateQuantity, getCartTotal, getCartCount } = useCart();
  const navigate = useNavigate();

  const total = getCartTotal();
  const count = getCartCount();

  const handleCheckout = () => {
    onClose();
    navigate("/checkout");
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-lg flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            Carrinho de Compras
          </SheetTitle>
          <SheetDescription>
            {count === 0
              ? "Seu carrinho está vazio"
              : `${count} ${count === 1 ? "item" : "itens"} no carrinho`}
          </SheetDescription>
        </SheetHeader>

        {cart.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-muted-foreground">
              Adicione produtos ao carrinho para continuar
            </p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4 p-4 rounded-lg border bg-card">
                  
                  {/* IMAGEM */}
                  <img
                    src={
                      item.imagemUrl ||
                      "https://placehold.co/80x80/e2e8f0/64748b?text=Produto"
                    }
                    alt={item.nome}
                    className="h-20 w-20 rounded-md object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://placehold.co/80x80/e2e8f0/64748b?text=Produto";
                    }}
                  />

                  <div className="flex-1 space-y-2">
                    {/* TÍTULO + BOTÃO REMOVER */}
                    <div className="flex items-start justify-between">
                      <h4 className="font-semibold text-sm line-clamp-1">
                        {item.nome}
                      </h4>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 -mr-2 -mt-1"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* PREÇO */}
                    <p className="text-sm font-bold text-primary">
                      {formatCurrency(item.preco)}
                    </p>

                    {/* QUANTIDADE */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                      >
                        <Minus className="h-3 w-3" />
                      </Button>

                      <span className="w-8 text-center font-medium">
                        {item.quantity}
                      </span>

                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        disabled={item.estoque !== undefined && item.quantity >= item.estoque}
                        title={
                          item.estoque !== undefined && item.quantity >= item.estoque
                            ? `Estoque máximo: ${item.estoque}`
                            : "Aumentar quantidade"
                        }
                      >
                        <Plus className="h-3 w-3" />
                      </Button>

                      <span className="ml-auto text-sm font-semibold">
                        {formatCurrency(item.preco * item.quantity)}
                      </span>
                    </div>
                    {item.estoque !== undefined && item.quantity >= item.estoque && (
                      <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        Estoque máximo atingido ({formatNumber(item.estoque)} unidades)
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* TOTAL + FINALIZAR */}
            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-center justify-between text-lg font-bold">
                <span>Total:</span>
                <span className="text-primary text-2xl">
                  {formatCurrency(total)}
                </span>
              </div>

              <Button size="lg" className="w-full" onClick={handleCheckout}>
                Finalizar Compra
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};
