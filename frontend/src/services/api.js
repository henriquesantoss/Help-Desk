const TOKEN_KEY = 'helpdesk_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor da API (porta 3001). Verifique se o back-end está rodando.'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith('/auth/login')) {
      setStoredToken(null);
      window.dispatchEvent(new Event('helpdesk:unauthorized'));
    }
    const message = data?.error || `Erro na requisição (HTTP ${response.status}).`;
    const err = new Error(message);
    err.status = response.status;
    err.details = data?.details;
    throw err;
  }

  return data;
}
