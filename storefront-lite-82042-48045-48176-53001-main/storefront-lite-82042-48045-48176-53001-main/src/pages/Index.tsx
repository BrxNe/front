import { useState, useEffect, useMemo, useCallback } from "react";
import { Header } from "@/components/Header";
import { SearchBar } from "@/components/SearchBar";
import { ProductCard } from "@/components/ProductCard";
import { Cart } from "@/components/Cart";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import Autoplay from "embla-carousel-autoplay";
import { LayoutGrid } from "lucide-react";

import carouselPhone from "@/assets/carousel-phone.jpg";
import carouselLaptop from "@/assets/carousel-laptop.jpg";
import carouselPeripherals from "@/assets/carousel-peripherals.jpg";

import { toast } from "sonner";
import { Product } from "@/types/product";
import { getProdutos } from "@/lib/apiClient";

const Index = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [sortBy, setSortBy] = useState<
    "name" | "name-desc" | "price-asc" | "price-desc"
  >("name");

  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 9;

  // Função para carregar produtos
  const loadProducts = useCallback(async (showToast = false) => {
    try {
      setLoading(true);
      const data = await getProdutos();
      setProducts(data);
      // Mostrar toast apenas quando solicitado (primeira carga)
      if (showToast) {
        toast.success(`${data.length} produtos carregados!`);
      }
    } catch (error) {
      toast.error("Erro ao carregar produtos");
    } finally {
      setLoading(false);
    }
  }, []);

  // Carregar produtos da API .NET
  useEffect(() => {
    loadProducts(true); // Mostrar toast na primeira carga
  }, [loadProducts]);

  // Recarregar produtos quando houver atualização (ex: após compra)
  useEffect(() => {
    const handleProdutosAtualizados = () => {
      loadProducts();
    };

    window.addEventListener("produtosAtualizados", handleProdutosAtualizados);
    
    // Recarregar quando a página ganhar foco
    const handleFocus = () => {
      loadProducts();
    };
    
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("produtosAtualizados", handleProdutosAtualizados);
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadProducts]);

  // Extrair categorias únicas dos produtos
  const categories = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(products.map((p) => p.categoria).filter(Boolean))
    ).sort();
    return uniqueCategories;
  }, [products]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortBy, selectedCategory]);

  // FILTROS + ORDENAÇÃO
  const filtered = products
    .filter((p) => {
      // Filtro por categoria
      if (selectedCategory && p.categoria !== selectedCategory) {
        return false;
      }
      // Filtro por busca
      return [p.nome, p.descricao, p.categoria]
        .join(" ")
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.nome.localeCompare(b.nome);
        case "name-desc":
          return b.nome.localeCompare(a.nome);
        case "price-asc":
          return a.preco - b.preco;
        case "price-desc":
          return b.preco - a.preco;
        default:
          return 0;
      }
    });

  // PAGINAÇÃO
  const totalPages = Math.ceil(filtered.length / productsPerPage);
  const start = (currentPage - 1) * productsPerPage;
  const paginated = filtered.slice(start, start + productsPerPage);

  return (
    <div className="min-h-screen flex flex-col">
      <Header onCartOpen={() => setIsCartOpen(true)} />

      {/* Hero */}
      <section className="relative h-[500px] overflow-hidden">
        <Carousel
          opts={{ loop: true }}
          plugins={[
            Autoplay({
              delay: 3000,
            }),
          ]}
          className="w-full h-full"
        >
          <CarouselContent>
            {[carouselPhone, carouselLaptop, carouselPeripherals].map(
              (img, i) => (
                <CarouselItem key={i}>
                  <div className="relative h-[500px] w-full">
                    <img src={img} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-r from-background/95 to-background/40" />
                    <div className="absolute inset-0 container flex flex-col justify-center space-y-4">
                      <h1 className="text-5xl md:text-7xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                        Infinity Tech
                      </h1>
                      <p className="text-xl text-muted-foreground">
                        Tecnologia de ponta para todos
                      </p>
                    </div>
                  </div>
                </CarouselItem>
              )
            )}
          </CarouselContent>
        </Carousel>
      </section>

      {/* Search */}
      <section className="py-12 bg-background">
        <div className="container">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold mb-2">Busque Seus Produtos</h2>
            <p className="text-muted-foreground">
              Encontre exatamente o que você precisa
            </p>
          </div>

          <div className="flex gap-4 items-center max-w-4xl mx-auto">
            <SearchBar value={searchTerm} onChange={setSearchTerm} />

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "name"
                    | "name-desc"
                    | "price-asc"
                    | "price-desc"
                )
              }
              className="px-4 py-3 h-12 rounded-lg border border-input bg-background"
            >
              <option value="name">A-Z</option>
              <option value="name-desc">Z-A</option>
              <option value="price-asc">Preço ↑</option>
              <option value="price-desc">Preço ↓</option>
            </select>
          </div>
        </div>
      </section>

      {/* Products */}
      <main className="flex-1 py-12">
        <div className="container flex gap-8">
          {/* Sidebar de Categorias */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-24">
              <div className="bg-card border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-4">
                  <LayoutGrid className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold">Categorias</h3>
                </div>
                <div className="space-y-2">
                  <Button
                    variant={selectedCategory === null ? "default" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setSelectedCategory(null)}
                  >
                    Todas as Categorias
                  </Button>
                  {categories.map((category) => (
                    <Button
                      key={category}
                      variant={selectedCategory === category ? "default" : "ghost"}
                      className="w-full justify-start"
                      onClick={() => setSelectedCategory(category)}
                    >
                      {category}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Conteúdo Principal */}
          <div className="flex-1 min-w-0">
            <div className="mb-8">
              <h2 className="text-3xl font-bold mb-2">Produtos</h2>
              <p className="text-muted-foreground">
                {loading
                  ? "Carregando..."
                  : `${filtered.length} ${
                      filtered.length === 1 ? "produto" : "produtos"
                    } encontrados`}
              </p>
            </div>

            {/* Sidebar Mobile - Dropdown */}
            <div className="lg:hidden mb-6">
              <div className="bg-card border rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <LayoutGrid className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold">Categorias</h3>
                </div>
                <select
                  value={selectedCategory || ""}
                  onChange={(e) => setSelectedCategory(e.target.value || null)}
                  className="w-full px-4 py-2 rounded-lg border border-input bg-background"
                >
                  <option value="">Todas as Categorias</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-16 text-muted-foreground">
                Carregando produtos...
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                Nenhum produto encontrado
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {paginated.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                {/* PAGINAÇÃO */}
                {totalPages > 1 && (
                  <div className="mt-12 mb-8 flex flex-col items-center gap-4">
                    <div className="text-sm text-muted-foreground">
                      Página {currentPage} de {totalPages} • {filtered.length} {filtered.length === 1 ? "produto" : "produtos"}
                    </div>
                    <div className="flex justify-center gap-2 flex-wrap">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="px-4 py-2 rounded-lg border bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Anterior
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`px-4 py-2 rounded-lg border transition-colors ${
                              currentPage === page
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background hover:bg-muted"
                            }`}
                          >
                            {page}
                          </button>
                        )
                      )}
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="px-4 py-2 rounded-lg border bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Próxima
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <Cart isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />

      {/* Footer */}
      <footer className="border-t py-8 bg-muted/30">
        <div className="container text-center text-muted-foreground">
          <p className="font-semibold text-foreground mb-1">
            Infinity Tech
          </p>
          <p>&copy; 2025 Infinity Tech. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
