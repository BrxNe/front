import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { z } from "zod";
import {
  TrendingUp,
  Package,
  DollarSign,
  ShoppingCart,
  Pencil,
  Trash2,
  LogOut,
  CreditCard,
  Calendar,
  User,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";

import {
  getProdutos,
  criarProduto,
  atualizarProduto,
  deletarProduto,
  getPedidosVendedor,
} from "@/lib/apiClient";
import { formatCurrency, formatNumber } from "@/lib/utils";

const productSchema = z.object({
  nome: z.string().min(3, "Nome deve ter no mínimo 3 caracteres").max(100),
  descricao: z
    .string()
    .min(10, "Descrição deve ter no mínimo 10 caracteres")
    .max(500),
  preco: z.number().positive("Preço deve ser maior que zero"),
  estoque: z.number().min(0, "Estoque não pode ser negativo"),
  categoria: z.string().min(2, "Categoria é obrigatória"),
  imagemUrl: z.string().url("URL da imagem inválida").optional().or(z.literal("")),
});

const Seller = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);

  const [stats, setStats] = useState({
    totalProducts: 0,
    valorEstoque: 0,
    valorVendas: 0,
    totalOrders: 0,
  });

  const [pedidos, setPedidos] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    nome: "",
    descricao: "",
    preco: "",
    estoque: "",
    categoria: "",
    imagemUrl: "",
  });

  // 🔐 Bloqueia acesso para não vendedores
  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== 2)) {
      toast.error("Acesso negado. Apenas vendedores podem acessar esta página.");
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  // ---------------------------
  //   BUSCAR PRODUTOS
  // ---------------------------
  const fetchProducts = useCallback(async () => {
    try {
      const allProdutos = await getProdutos();

      // Filtra apenas produtos do vendedor logado
      const meusProdutos = allProdutos.filter(
        (p: any) => p.usuarioId === user.id
      );

      setProducts(meusProdutos);

      const totalProducts = meusProdutos.length;
      const valorEstoque =
        meusProdutos.reduce(
          (sum: number, p: any) => sum + Number(p.preco) * p.estoque,
          0
        ) || 0;

      // Buscar pedidos do localStorage e da API
      let pedidos: any[] = [];
      
      // Buscar do localStorage
      try {
        const pedidosLocal = JSON.parse(localStorage.getItem("pedidos") || "[]");
        pedidos = [...pedidosLocal];
      } catch (error) {
        console.error("Erro ao ler pedidos do localStorage:", error);
      }

      // Buscar da API (se existir)
      try {
        const pedidosAPI = await getPedidosVendedor(user.id);
        if (Array.isArray(pedidosAPI) && pedidosAPI.length > 0) {
          pedidos = [...pedidos, ...pedidosAPI];
        }
      } catch (error) {
        // API não tem endpoint de pedidos, continuar apenas com localStorage
      }

      // Filtrar pedidos que contêm produtos deste vendedor
      const idsProdutosVendedor = meusProdutos.map((p: any) => p.id);
      
      // Filtrar pedidos que têm itens deste vendedor (por produtoId ou usuarioId)
      const pedidosVendedor = pedidos.filter((pedido: any) => {
        return pedido.itens?.some((item: any) => 
          idsProdutosVendedor.includes(item.produtoId) || 
          item.usuarioId === user.id
        );
      });

      // Calcular valor de vendas
      const valorVendas = pedidosVendedor.reduce((sum: number, pedido: any) => {
        // Somar apenas os itens que são deste vendedor
        const valorItensVendedor = pedido.itens
          .filter((item: any) => 
            idsProdutosVendedor.includes(item.produtoId) || 
            item.usuarioId === user.id
          )
          .reduce((itemSum: number, item: any) => 
            itemSum + (item.preco * item.quantidade), 0
          );
        return sum + valorItensVendedor;
      }, 0);

      setStats({
        totalProducts,
        valorEstoque,
        valorVendas,
        totalOrders: pedidosVendedor.length,
      });

      // Ordenar pedidos por data (mais recentes primeiro)
      const pedidosOrdenados = pedidosVendedor.sort((a: any, b: any) => {
        const dataA = new Date(a.dataPedido || 0).getTime();
        const dataB = new Date(b.dataPedido || 0).getTime();
        return dataB - dataA;
      });
      setPedidos(pedidosOrdenados);
    } catch (error) {
      toast.error("Erro ao carregar produtos");
    }
  }, [user]);

  // 📦 Carrega produtos do vendedor
  useEffect(() => {
    if (user?.id) {
      fetchProducts();
    }
  }, [user, fetchProducts]);

  // 🔄 Listener para atualizar quando pedidos mudarem no localStorage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "pedidos" && user?.id) {
        fetchProducts();
      }
    };

    // Listener para mudanças no localStorage de outras abas
    window.addEventListener("storage", handleStorageChange);

    // Listener customizado para mudanças na mesma aba
    const handleCustomStorageChange = () => {
      if (user?.id) {
        fetchProducts();
      }
    };

    window.addEventListener("pedidoCriado", handleCustomStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("pedidoCriado", handleCustomStorageChange);
    };
  }, [user, fetchProducts]);

  // ---------------------------
  //   CRIAR / EDITAR PRODUTO
  // ---------------------------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const validated = productSchema.parse({
        nome: formData.nome,
        descricao: formData.descricao,
        preco: parseFloat(formData.preco),
        estoque: parseInt(formData.estoque),
        categoria: formData.categoria,
        imagemUrl: formData.imagemUrl,
      });

      const payload = {
        ...validated,
        usuarioId: user!.id,
      };

      if (editingProductId) {
        await atualizarProduto(editingProductId, payload);
        toast.success("Produto atualizado com sucesso!");
      } else {
        await criarProduto(payload);
        toast.success("Produto criado com sucesso!");
      }

      resetForm();
      await fetchProducts();
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        const errorMessage = error?.response?.data?.message || 
                            error?.response?.data || 
                            error?.message || 
                            "Erro ao salvar produto";
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------
  //       EDITAR PRODUTO
  // ---------------------------
  const handleEdit = (product: any) => {
    setEditingProductId(product.id);
    setFormData({
      nome: product.nome,
      descricao: product.descricao,
      preco: product.preco.toString(),
      estoque: product.estoque.toString(),
      categoria: product.categoria,
      imagemUrl: product.imagemUrl || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------------------------
  //       DELETAR PRODUTO
  // ---------------------------
  const handleDelete = async (id: number) => {
    if (!window.confirm("Tem certeza que deseja excluir este produto?")) {
      return;
    }

    setLoading(true);
    
    try {
      // Tentar deletar na API
      const result = await deletarProduto(id);
      
      // Remover produto da lista imediatamente
      setProducts(prevProducts => prevProducts.filter(p => p.id !== id));
      
      toast.success("Produto excluído com sucesso!");
      
      // Recarregar produtos para atualizar estatísticas
      if (user?.id) {
        await fetchProducts();
      }
    } catch (error: any) {
      console.error("Erro ao excluir produto:", error);
      
      // Mensagem de erro mais específica
      let errorMessage = "Erro ao excluir produto";
      
      if (error?.response) {
        // Erro da API
        if (error.response.data) {
          if (typeof error.response.data === 'string') {
            errorMessage = error.response.data;
          } else if (error.response.data.message) {
            errorMessage = error.response.data.message;
          } else if (error.response.data.error) {
            errorMessage = error.response.data.error;
          }
        } else if (error.response.status === 401) {
          errorMessage = "Não autorizado. Faça login novamente.";
        } else if (error.response.status === 403) {
          errorMessage = "Você não tem permissão para excluir este produto.";
        } else if (error.response.status === 404) {
          errorMessage = "Produto não encontrado.";
        } else if (error.response.status === 500) {
          errorMessage = "Erro no servidor. Tente novamente.";
        }
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingProductId(null);
    setFormData({
      nome: "",
      descricao: "",
      preco: "",
      estoque: "",
      categoria: "",
      imagemUrl: "",
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (!user || user.tipo !== 2) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* HEADER */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              Dashboard do Vendedor
            </h1>
            <p className="text-sm text-muted-foreground">
              Olá, {user?.nome}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/")}>
              Ver Loja
            </Button>
            <Button variant="ghost" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* CONTEÚDO */}
      <div className="container mx-auto px-4 py-8 space-y-8">

        {/* STATS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Total de Produtos
              </CardTitle>
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{formatNumber(stats.totalProducts)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Produtos cadastrados
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:shadow-lg transition-shadow border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Valor de Vendas
              </CardTitle>
              <div className="h-10 w-10 rounded-full bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {formatCurrency(stats.valorVendas)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Valor em estoque: {formatCurrency(stats.valorEstoque)}
              </p>
              {stats.valorVendas > 0 && stats.valorEstoque > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  {((stats.valorVendas / stats.valorEstoque) * 100).toFixed(1)}% do estoque vendido
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-2 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pedidos</CardTitle>
              <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <ShoppingCart className="h-5 w-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{formatNumber(stats.totalOrders)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Pedidos recebidos
              </p>
            </CardContent>
          </Card>
        </div>

        {/* FORM */}
        <Card>
          <CardHeader>
            <CardTitle>
              {editingProductId ? "Editar Produto" : "Adicionar Novo Produto"}
            </CardTitle>
            <CardDescription>
              {editingProductId
                ? "Atualize as informações do produto"
                : "Preencha os dados do produto"}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome do Produto</Label>
                  <Input
                    value={formData.nome}
                    onChange={(e) =>
                      setFormData({ ...formData, nome: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>Categoria</Label>
                  <Input
                    value={formData.categoria}
                    onChange={(e) =>
                      setFormData({ ...formData, categoria: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Descrição</Label>
                <Textarea
                  value={formData.descricao}
                  onChange={(e) =>
                    setFormData({ ...formData, descricao: e.target.value })
                  }
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Preço (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.preco}
                    onChange={(e) =>
                      setFormData({ ...formData, preco: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>Estoque</Label>
                  <Input
                    type="number"
                    value={formData.estoque}
                    onChange={(e) =>
                      setFormData({ ...formData, estoque: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>URL da Imagem</Label>
                  <Input
                    type="url"
                    placeholder="https://..."
                    value={formData.imagemUrl}
                    onChange={(e) =>
                      setFormData({ ...formData, imagemUrl: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={loading}>
                  {loading
                    ? "Salvando..."
                    : editingProductId
                    ? "Atualizar"
                    : "Adicionar"}
                </Button>
                {editingProductId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                  >
                    Cancelar
                  </Button>
                )}
              </div>

            </form>
          </CardContent>
        </Card>

        {/* LISTA DE PRODUTOS */}
        <Card>
          <CardHeader>
            <CardTitle>Meus Produtos</CardTitle>
            <CardDescription>Gerencie seus produtos cadastrados</CardDescription>
          </CardHeader>

          <CardContent>
            {products.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhum produto cadastrado ainda
              </p>
            ) : (
              <div className="space-y-4">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-4 p-4 border rounded-lg"
                  >
                    {product.imagemUrl && (
                      <img
                        src={product.imagemUrl}
                        alt={product.nome}
                        className="w-20 h-20 object-cover rounded"
                      />
                    )}

                    <div className="flex-1">
                      <h3 className="font-semibold">{product.nome}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-1">
                        {product.descricao}
                      </p>
                      <div className="flex gap-4 mt-2 text-sm">
                        <span className="font-medium text-primary">
                          {formatCurrency(product.preco)}
                        </span>
                        <span className="text-muted-foreground">
                          Estoque: {formatNumber(product.estoque)}
                        </span>
                        <span className="text-muted-foreground">
                          {product.categoria}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEdit(product)}
                        disabled={loading}
                        title="Editar produto"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => handleDelete(product.id)}
                        disabled={loading}
                        title="Excluir produto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* LISTA DE PEDIDOS */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Pedidos Recebidos
            </CardTitle>
            <CardDescription>
              {pedidos.length === 0
                ? "Nenhum pedido recebido ainda"
                : `${pedidos.length} ${pedidos.length === 1 ? "pedido" : "pedidos"} recebidos`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pedidos.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhum pedido recebido ainda
              </p>
            ) : (
              <div className="space-y-4">
                {pedidos.map((pedido: any, index: number) => {
                  const valorPedido = pedido.itens
                    ?.filter((item: any) => 
                      products.some((p: any) => p.id === item.produtoId) || 
                      item.usuarioId === user.id
                    )
                    .reduce((sum: number, item: any) => 
                      sum + (item.preco * item.quantidade), 0
                    ) || pedido.total || 0;

                  return (
                    <div
                      key={index}
                      className="border rounded-lg p-4 space-y-4 hover:bg-muted/50 transition-colors"
                    >
                      {/* HEADER DO PEDIDO */}
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg">
                              Pedido #{index + 1}
                            </h3>
                            <Badge variant="outline" className="ml-2">
                              {pedido.status || "Pendente"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {pedido.dataPedido
                                ? new Date(pedido.dataPedido).toLocaleDateString("pt-BR", {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "Data não disponível"}
                            </div>
                            <div className="flex items-center gap-1">
                              <CreditCard className="h-4 w-4" />
                              {pedido.formaPagamento
                                ? pedido.formaPagamento
                                    .split("-")
                                    .map((word: string) => 
                                      word.charAt(0).toUpperCase() + word.slice(1)
                                    )
                                    .join(" ")
                                : "Não informado"}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-primary">
                            {formatCurrency(valorPedido)}
                          </p>
                        </div>
                      </div>

                      {/* DADOS DO CLIENTE */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                        <div className="space-y-2">
                          <h4 className="font-semibold text-sm flex items-center gap-2">
                            <User className="h-4 w-4" />
                            Cliente
                          </h4>
                          <div className="space-y-1 text-sm text-muted-foreground">
                            <p className="font-medium text-foreground">
                              {pedido.clienteNome || "Não informado"}
                            </p>
                            <div className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {pedido.clienteEmail || "Não informado"}
                            </div>
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {pedido.clienteTelefone || "Não informado"}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-semibold text-sm flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            Entrega
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {pedido.enderecoEntrega || "Não informado"}
                          </p>
                        </div>
                      </div>

                      {/* ITENS DO PEDIDO */}
                      <div className="pt-2 border-t">
                        <h4 className="font-semibold text-sm mb-2">Itens do Pedido</h4>
                        <div className="space-y-2">
                          {pedido.itens
                            ?.filter((item: any) => 
                              products.some((p: any) => p.id === item.produtoId) || 
                              item.usuarioId === user.id
                            )
                            .map((item: any, itemIndex: number) => {
                              const produto = products.find((p: any) => p.id === item.produtoId);
                              return (
                                <div
                                  key={itemIndex}
                                  className="flex items-center gap-3 p-2 bg-muted/50 rounded"
                                >
                                  {produto?.imagemUrl && (
                                    <img
                                      src={produto.imagemUrl}
                                      alt={produto.nome}
                                      className="w-12 h-12 object-cover rounded"
                                    />
                                  )}
                                  <div className="flex-1">
                                    <p className="font-medium text-sm">
                                      {produto?.nome || `Produto #${item.produtoId}`}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      Quantidade: {item.quantidade} x {formatCurrency(item.preco)}
                                    </p>
                                  </div>
                                  <p className="font-semibold text-sm">
                                    {formatCurrency(item.preco * item.quantidade)}
                                  </p>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Seller;
