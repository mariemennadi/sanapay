import { API_URL, handleResponse } from './api.js';

export async function login(email, password) {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await handleResponse(response);

    if (!data?.access_token) {
      throw new Error('Token non recu du serveur');
    }

    // Stockage centralise dans le service
    localStorage.setItem('access_token', data.access_token);
    if (data.user) {
      localStorage.setItem('user_data', JSON.stringify(data.user));
    }

    return data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
}

export function clearSession() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('user_data');
}

export function logout(redirectUrl = '/login.html') {
  clearSession();
  window.location.href = redirectUrl;
}

export function isAuthenticated() {
  const token = localStorage.getItem('access_token');
  if (!token) return false;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const isExpired = payload.exp * 1000 < Date.now();
    
    if (isExpired) {
      clearSession();
      return false;
    }
    return true;
  } catch {
    localStorage.removeItem('access_token');
    return false;
  }
}

export function getToken() {
  return localStorage.getItem('access_token');
}