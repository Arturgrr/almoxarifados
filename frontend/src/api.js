// src/api.js: único ponto de contato com o backend (Go/Fiber).
// A sessão é um cookie HttpOnly: o navegador envia sozinho, o JavaScript não o enxerga.

export class ApiError extends Error {
  constructor(mensagem, status, campos) {
    super(mensagem)
    this.status = status
    this.campos = campos || {} // em 422: { campo: 'mensagem' }
  }
}

export async function api(caminho, { method = 'GET', body } = {}) {
  let r
  try {
    r = await fetch('/api' + caminho, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor.', 0)
  }
  const dados = r.status === 204 ? null : await r.json().catch(() => null)

  // 401 fora do login = sessão expirada (8 h sem uso). O store escuta este evento e volta ao login.
  if (r.status === 401 && !caminho.startsWith('/auth/login')) window.dispatchEvent(new Event('sessao-expirada'))

  if (!r.ok) throw new ApiError(dados?.erro || 'Erro inesperado.', r.status, dados?.campos)
  return dados
}

// A API manda quantidades como string ("18.5") por causa do NUMERIC. Para mostrar, converta:
export const comoNumero = (s) => Number(s)