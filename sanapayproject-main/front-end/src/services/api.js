export const API_URL = "http://localhost:3000/api";

export function getToken() {
  return localStorage.getItem("access_token");
}

export function logout() {
  localStorage.removeItem("access_token");
  window.location.replace("login.html");
}

export function authHeaders() {
  const token = getToken();
  
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function handleResponse(response) {
  let data = null;
  
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch (error) {
    if (!response.ok) {
      const err = new Error(`Erreur HTTP ${response.status}`);
      err.status = response.status;
      throw err;
    }
    return null;
  }
  
  if (!response.ok) {
    if (response.status === 401) {
      logout();
      return;
    }
    
    const error = new Error(data?.message || `Erreur HTTP ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  
  return data;
}

async function secureFetch(url, options = {}, timeout = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...authHeaders(),
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
    
    clearTimeout(timer);
    return await handleResponse(response);
  } catch (error) {
    clearTimeout(timer);
    
    if (error.name === "AbortError") {
      throw new Error("Délai de connexion dépassé");
    }
    
    throw error;
  }
}

export function apiGet(endpoint) {
  return secureFetch(`${API_URL}${endpoint}`, {
    method: "GET",
  });
}

export function apiPost(endpoint, body) {
  return secureFetch(`${API_URL}${endpoint}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function apiPut(endpoint, body) {
  return secureFetch(`${API_URL}${endpoint}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function apiPatch(endpoint, body) {
  return secureFetch(`${API_URL}${endpoint}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function apiDelete(endpoint) {
  return secureFetch(`${API_URL}${endpoint}`, {
    method: "DELETE",
  });
}