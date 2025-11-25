import axios from "axios";

// Base URL da sua API .NET
console.log("API URL =>", import.meta.env.VITE_API_URL);
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor para anexar token automaticamente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// LOGIN
export async function login(email: string, senha: string) {
  const response = await api.post("/auth/login", {
    email,
    senha,
  });

  return response.data;
}

// REGISTRO
export async function register(nome: string, email: string, senha: string, tipo: number) {
  const response = await api.post("/auth/register", {
    nome,
    email,
    senha,
    tipo,
  });

  return response.data;
}

// GET TODOS OS PRODUTOS
export async function getProdutos() {
  const response = await api.get("/produtos");
  return response.data;
}

// GET PRODUTO POR ID
export async function getProduto(id: number) {
  const response = await api.get(`/produtos/${id}`);
  return response.data;
}

// CRIAR PRODUTO (somente vendedor)
export async function criarProduto(produto: any) {
  const response = await api.post("/produtos", produto);
  return response.data;
}

// EDITAR PRODUTO
export async function atualizarProduto(id: number, produto: any) {
  try {
    const response = await api.put(`/produtos/${id}`, produto);
    // Retornar os dados atualizados ou o produto enviado se a API não retornar dados
    return response.data || produto;
  } catch (error: any) {
    console.error(`Erro ao atualizar produto ${id}:`, error);
    throw error;
  }
}

// DELETAR PRODUTO
export async function deletarProduto(id: number) {
  try {
    const response = await api.delete(`/produtos/${id}`);
    // Algumas APIs retornam 204 (No Content) sem body, outras retornam 200 com dados
    // Retornamos um objeto de sucesso em ambos os casos
    return response.data || { success: true };
  } catch (error: any) {
    // Re-throw o erro para que o componente possa tratá-lo
    throw error;
  }
}

// ATUALIZAR ESTOQUE DO PRODUTO
export async function atualizarEstoque(id: number, novoEstoque: number) {
  try {
    // Buscar produto atual
    const produto = await getProduto(id);
    
    if (!produto) {
      throw new Error(`Produto com ID ${id} não encontrado`);
    }
    
    // Criar objeto atualizado mantendo todas as propriedades
    const produtoAtualizado = {
      nome: produto.nome,
      descricao: produto.descricao,
      preco: produto.preco,
      categoria: produto.categoria,
      imagemUrl: produto.imagemUrl || "",
      estoque: novoEstoque,
      usuarioId: produto.usuarioId,
    };
    
    // Atualizar produto na API
    const resultado = await atualizarProduto(id, produtoAtualizado);
    
    // Verificar se a atualização foi bem-sucedida
    if (resultado && resultado.estoque !== undefined) {
      return resultado;
    }
    
    // Se não retornou dados, retornar objeto de sucesso
    return { ...produtoAtualizado, id };
  } catch (error: any) {
    console.error(`Erro ao atualizar estoque do produto ${id}:`, error);
    throw error;
  }
}

// CRIAR PEDIDO (se a API tiver esse endpoint)
export async function criarPedido(pedido: any) {
  try {
    const response = await api.post("/pedidos", pedido);
    return response.data;
  } catch (error: any) {
    // Se a API não tiver o endpoint, retorna null
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

// BUSCAR PEDIDOS DO VENDEDOR (se a API tiver esse endpoint)
export async function getPedidosVendedor(vendedorId: number) {
  try {
    const response = await api.get(`/pedidos/vendedor/${vendedorId}`);
    return response.data;
  } catch (error: any) {
    // Se a API não tiver o endpoint, retorna array vazio
    if (error.response?.status === 404) {
      return [];
    }
    throw error;
  }
}

export default api;
