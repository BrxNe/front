import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { login, register } from "../lib/apiClient";

interface User {
  id: number;
  nome: string;
  email: string;
  tipo: number; // 1 = Consumidor, 2 = Vendedor
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (nome: string, email: string, senha: string, tipo: number) => Promise<{ error: string | null }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // carregar usuário do localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem("usuario");

    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    setLoading(false);
  }, []);

  // LOGIN
  const signIn = async (email: string, password: string) => {
    try {
      const result = await login(email, password);

      // result contém: { token, usuario }
      localStorage.setItem("token", result.token);
      const usuarioCorrigido = {
        ...result.usuario,
        tipo: result.usuario.tipo === "Vendedor" ? 2 : 1
      };
      
      localStorage.setItem("usuario", JSON.stringify(usuarioCorrigido));
      setUser(usuarioCorrigido);

      navigate("/");
      return { error: null };
    } catch (err: any) {
      return { error: err.response?.data || "Erro ao fazer login" };
    }
  };

  // REGISTRO
  const signUp = async (nome: string, email: string, senha: string, tipo: number) => {
    try {
      await register(nome, email, senha, tipo);

      navigate("/login");
      return { error: null };
    } catch (err: any) {
      return { error: err.response?.data || "Erro ao registrar usuário" };
    }
  };

  // LOGOUT
  const signOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");

    setUser(null);
    navigate("/");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
