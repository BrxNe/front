import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, CheckCircle, CreditCard, Wallet, Smartphone, QrCode, ShoppingCart, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import { getProduto, atualizarEstoque, criarPedido } from "@/lib/apiClient";
import { formatCurrency } from "@/lib/utils";

const checkoutSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres").max(100, "Nome muito longo"),
  email: z.string().email("E-mail inválido").max(255, "E-mail muito longo"),
  address: z.string().min(10, "Endereço deve ter pelo menos 10 caracteres").max(500, "Endereço muito longo"),
  phone: z.string().min(10, "Telefone inválido").max(15, "Telefone inválido"),
  paymentMethod: z.string().min(1, "Selecione uma forma de pagamento"),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

const Checkout = () => {
  const navigate = useNavigate();
  const { cart, getCartTotal, clearCart } = useCart();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const total = getCartTotal();

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: "",
      email: "",
      address: "",
      phone: "",
      paymentMethod: "",
    },
  });

  const onSubmit = async (data: CheckoutFormData) => {
    try {
      // Buscar produtos completos para ter acesso ao estoque e usuarioId
      const produtosCompletos = await Promise.all(
        cart.map((item) => getProduto(item.id))
      );

      // Verificar estoque e diminuir
      for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        const produto = produtosCompletos[i];
        
        if (!produto) {
          toast.error(`Produto não encontrado: ${item.nome}`);
          return;
        }
        
        if (produto.estoque < item.quantity) {
          toast.error(`Estoque insuficiente para ${produto.nome}. Disponível: ${produto.estoque}`);
          return;
        }

        // Diminuir estoque
        const novoEstoque = produto.estoque - item.quantity;
        
        try {
          const resultado = await atualizarEstoque(produto.id, novoEstoque);
          console.log(`Estoque atualizado para produto ${produto.id}: ${novoEstoque}`, resultado);
        } catch (error: any) {
          console.error(`Erro ao atualizar estoque do produto ${produto.id}:`, error);
          const errorMessage = error?.response?.data?.message || 
                              error?.response?.data || 
                              error?.message || 
                              `Erro ao atualizar estoque de ${produto.nome}`;
          toast.error(errorMessage);
          return; // Parar o processo se houver erro
        }
      }

      // Criar pedido com usuarioId de cada produto
      const pedido = {
        clienteNome: data.name,
        clienteEmail: data.email,
        clienteTelefone: data.phone,
        enderecoEntrega: data.address,
        formaPagamento: data.paymentMethod,
        itens: cart.map((item, index) => {
          const produto = produtosCompletos[index];
          return {
            produtoId: item.id,
            quantidade: item.quantity,
            preco: item.preco,
            usuarioId: produto.usuarioId, // Adicionar usuarioId do vendedor
          };
        }),
        total: total,
        dataPedido: new Date().toISOString(),
        status: "pendente",
      };

      // Tentar criar pedido na API, se não existir, salvar no localStorage
      let pedidoCriado = false;
      try {
        await criarPedido(pedido);
        pedidoCriado = true;
      } catch (error) {
        // Se a API não tiver endpoint de pedidos, salvar no localStorage
        const pedidos = JSON.parse(localStorage.getItem("pedidos") || "[]");
        pedidos.push(pedido);
        localStorage.setItem("pedidos", JSON.stringify(pedidos));
        pedidoCriado = true;
      }
      
      // Disparar eventos customizados para atualizar dashboard e produtos
      if (pedidoCriado) {
        window.dispatchEvent(new Event("pedidoCriado"));
        window.dispatchEvent(new Event("produtosAtualizados"));
      }

      setIsSubmitted(true);
      clearCart();
      toast.success("Pedido realizado com sucesso! Estoque atualizado.");

      setTimeout(() => {
        navigate("/");
      }, 3000);
    } catch (error: any) {
      toast.error(error.response?.data || "Erro ao processar pedido");
    }
  };

  if (cart.length === 0 && !isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Carrinho Vazio</CardTitle>
            <CardDescription>Adicione produtos ao carrinho para finalizar a compra</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="default" className="w-full" onClick={() => navigate("/")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar à Loja
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Pedido Confirmado!</CardTitle>
            <CardDescription className="text-base">
              Obrigado pela sua compra. Em breve entraremos em contato para confirmar o pagamento e entrega.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-center text-muted-foreground">Você será redirecionado em instantes...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-subtle py-12">
      <div className="container max-w-6xl">
        <Button variant="ghost" className="mb-6" onClick={() => navigate("/")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar à Loja
        </Button>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* FORMULÁRIO */}
          <Card className="shadow-lg border-2">
            <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5 border-b">
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Dados para Entrega
              </CardTitle>
              <CardDescription>Preencha seus dados para finalizar a compra</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome Completo</FormLabel>
                        <FormControl>
                          <Input placeholder="João Silva" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-mail</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="joao@example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone</FormLabel>
                        <FormControl>
                          <Input placeholder="(11) 99999-9999" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Endereço Completo</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Rua, número, complemento, bairro, cidade - UF" className="resize-none" rows={3} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4" />
                          Forma de Pagamento
                        </FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione a forma de pagamento" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="cartao-credito">
                              Cartão de Crédito
                            </SelectItem>
                            <SelectItem value="cartao-debito">
                              Cartão de Débito
                            </SelectItem>
                            <SelectItem value="pix">
                              PIX
                            </SelectItem>
                            <SelectItem value="boleto">
                              Boleto Bancário
                            </SelectItem>
                            <SelectItem value="dinheiro">
                              Dinheiro (Entrega)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" variant="default" size="lg" className="w-full">
                    <CheckCircle className="mr-2 h-5 w-5" />
                    Confirmar Pedido
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* RESUMO DO PEDIDO */}
          <div className="space-y-6">
            <Card className="shadow-lg border-2">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5 border-b">
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-primary" />
                  Resumo do Pedido
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <img
                      src={item.imagemUrl || "https://placehold.co/64x64/e2e8f0/64748b?text=Produto"}
                      alt={item.nome}
                      className="h-16 w-16 rounded-md object-cover"
                      onError={(e) => {
                        e.currentTarget.src =
                          "https://placehold.co/64x64/e2e8f0/64748b?text=Produto";
                      }}
                    />
                    <div className="flex-1 space-y-1">
                      <h4 className="font-semibold text-sm line-clamp-1">{item.nome}</h4>
                      <p className="text-sm text-muted-foreground">Quantidade: {item.quantity}</p>
                      <p className="text-sm font-semibold text-primary">
                        {formatCurrency(item.preco * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span>{formatCurrency(total)}</span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Frete:</span>
                    <span className="text-green-600 font-semibold">Grátis</span>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    {form.watch("paymentMethod") && (
                      <div className="flex items-center justify-between text-sm p-3 bg-primary/5 border border-primary/20 rounded-lg">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-primary" />
                          <span className="text-muted-foreground">Forma de Pagamento:</span>
                        </div>
                        <span className="font-semibold text-primary capitalize">
                          {(() => {
                            const method = form.watch("paymentMethod");
                            const methods: Record<string, string> = {
                              "cartao-credito": "Cartão de Crédito",
                              "cartao-debito": "Cartão de Débito",
                              "pix": "PIX",
                              "boleto": "Boleto Bancário",
                              "dinheiro": "Dinheiro (Entrega)",
                            };
                            return methods[method] || method;
                          })()}
                        </span>
                      </div>
                    )}
                  </div>

                  <Separator />

                  <div className="flex justify-between text-lg font-bold">
                    <span>Total:</span>
                    <span className="text-primary text-2xl">{formatCurrency(total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-md bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="pt-6">
                <div className="space-y-2 text-center">
                  <div className="flex items-center justify-center gap-2 text-primary mb-2">
                    <CheckCircle className="h-5 w-5" />
                    <p className="font-semibold">Compra Segura</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Após confirmar o pedido, nossa equipe entrará em contato para finalizar o pagamento e agendar a entrega.
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Você receberá um e-mail de confirmação em breve.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
