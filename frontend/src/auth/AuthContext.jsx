import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { api } from "../lib/api.js"

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(true)

  const carregar = useCallback(async () => {
    try {
      setUsuario((await api("/auth/me")).usuario)
    } catch {
      setUsuario(null)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
    const sair = () => setUsuario(null)
    window.addEventListener("sessao-expirada", sair)
    return () => window.removeEventListener("sessao-expirada", sair)
  }, [carregar])

  const login = async (email, senha) => {
    await api("/auth/login", { method: "POST", body: { email, senha } })
    await carregar()
  }
  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {})
    setUsuario(null)
  }

  return (
    <Ctx.Provider value={{ usuario, carregando, login, logout, ehAdmin: usuario?.perfil === "admin" }}>
      {children}
    </Ctx.Provider>
  )
}
