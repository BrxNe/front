export interface Product {
  id: number;
  nome: string;
  descricao: string;
  preco: number;
  categoria: string;
  imagemUrl: string;
  estoque: number;
  usuarioId: number;
}

export interface CartItem {
  id: number;
  nome: string;
  preco: number;
  imagemUrl: string;
  quantity: number;
  estoque?: number; // Estoque disponível no momento da adição
}