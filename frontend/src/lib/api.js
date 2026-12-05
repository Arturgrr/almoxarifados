const BASE = import.meta.env.VITE_API_URL || "/api"

// Erros da API vêm como { erro } e, em validação (422), { erro, campos }.
export class ApiError extends Error {
  constructor(status, data) {
    super(data?.erro || "Não foi possível concluir a operação. Tente novamente.")
    this.status = status
    this.campos = data?.campos || {}
  }
}

export async function api(path, { method = "GET", body, params } = {}) {
  const qs = params
    ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null))
    : ""
  const res = await fetch(BASE + path + qs, {
    method,
    credentials: "include", // cookie de sessão HttpOnly
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && path !== "/auth/login") window.dispatchEvent(new Event("sessao-expirada"))
    throw new ApiError(res.status, data)
  }
  return data
}

// Listas podem vir como array puro ou paginadas ({ dados, pagina, por_pagina, total }).
export const lista = (r) => (Array.isArray(r) ? r : r?.dados ?? [])
