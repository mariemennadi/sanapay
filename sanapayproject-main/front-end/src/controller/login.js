import { login } from '../services/auth.js';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const message = document.getElementById('loginMessage');
  const submitBtn = form?.querySelector('button[type="submit"]');

  if (!form) {
    console.error('Form #loginForm not found');
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const emailInput = document.getElementById('login-id');
    const passwordInput = document.getElementById('login-password');

    if (!emailInput || !passwordInput) {
      console.error('Input fields not found');
      return;
    }

    const email = emailInput.value.trim();
    const password = passwordInput.value;  // PAS de trim !

    if (!email || !password) {
      showMessage('Veuillez remplir tous les champs.', 'error');
      return;
    }

    if (!isValidEmail(email)) {
      showMessage('Veuillez entrer un email valide.', 'error');
      return;
    }

    try {
      toggleLoading(true);
      
      // login() gere maintenant le stockage du token
      const data = await login(email, password);

      showMessage('Connexion reussie !', 'success');

      setTimeout(() => {
        window.location.href = 'account.html';
      }, 800);

    } catch (error) {
  console.error('Login error:', error);

  let errorMessage = 'Erreur de connexion. Veuillez reessayer.';

  if (error.status === 401) {
    errorMessage = 'Email ou mot de passe incorrect.';
  } else if (error.status === 429) {
    errorMessage = 'Trop de tentatives. Reessayez plus tard.';
  } else if (error.status >= 500) {
    errorMessage = 'Erreur serveur. Veuillez reessayer plus tard.';
  } else if (error.message) {
    errorMessage = error.message;
  }

  showMessage(errorMessage, 'error');
    } finally {
      toggleLoading(false);
    }
  });

  function showMessage(text, type = 'info') {
    if (!message) return;
    message.textContent = text;
    message.className = `message ${type}`;
    const colors = { success: '#10b981', error: '#ef4444', info: '#3b82f6' };
    message.style.color = colors[type] || colors.info;
  }

  function toggleLoading(isLoading) {
    if (submitBtn) {
      submitBtn.disabled = isLoading;
      submitBtn.textContent = isLoading ? 'Connexion...' : 'Se connecter';
    }
    if (isLoading) showMessage('Connexion en cours...', 'info');
  }

  function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  }
});


function printDOM(node, indent = 0) {
  console.log(" ".repeat(indent) + node.nodeName);
  node.childNodes.forEach(child => printDOM(child, indent + 2));
}

printDOM(document.documentElement);
