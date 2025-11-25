import { ShoppingCart, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Product } from "@/types/product";
import { useCart } from "@/contexts/CartContext";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
  const { addToCart } = useCart();

  return (
    <Card className="overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      
      {/* IMAGEM */}
      <div className="aspect-square overflow-hidden bg-muted">
        <img
          src={product.imagemUrl || "https://placehold.co/400x400/e2e8f0/64748b?text=Sem+Imagem"}
          alt={product.nome}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
          onError={(e) => {
            e.currentTarget.src = "https://placehold.co/400x400/e2e8f0/64748b?text=Sem+Imagem";
          }}
        />
      </div>

      {/* TÍTULO E CATEGORIA */}
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg line-clamp-1">{product.nome}</CardTitle>

          {product.categoria && (
            <Badge variant="secondary" className="shrink-0">
              {product.categoria}
            </Badge>
          )}
        </div>
        <p className="text-muted-foreground text-sm line-clamp-2">
          {product.descricao}
        </p>
      </CardHeader>

      {/* PREÇO E ESTOQUE */}
      <CardContent className="pb-3 space-y-2">
        <span className="text-2xl font-bold text-primary">
          {formatCurrency(product.preco)}
        </span>
        {product.estoque !== undefined && (
          <div className="flex items-center gap-2">
            {product.estoque > 0 ? (
              <Badge variant="outline" className="text-xs">
                Estoque: {formatNumber(product.estoque)}
              </Badge>
            ) : (
              <Badge variant="destructive" className="text-xs flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Sem estoque
              </Badge>
            )}
          </div>
        )}
      </CardContent>

      {/* BOTÃO */}
      <CardFooter>
        {product.estoque !== undefined && product.estoque <= 0 ? (
          <Button
            size="lg"
            className="w-full flex items-center justify-center gap-2"
            disabled
            variant="outline"
          >
            <AlertCircle className="h-5 w-5" />
            Produto Indisponível
          </Button>
        ) : (
          <Button
            size="lg"
            className="w-full flex items-center justify-center gap-2"
            onClick={() => addToCart(product)}
          >
            <ShoppingCart className="h-5 w-5" />
            Adicionar ao Carrinho
          </Button>
        )}
      </CardFooter>

    </Card>
  );
};
