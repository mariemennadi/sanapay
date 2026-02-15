import { apiGet, apiPost, apiPatch } from "../services/api.js";

const TRANSACTIONS_LIMIT = 8;
let allTransactions = [];
let currentFilter = "all";
let showingAll = false;

document.addEventListener("DOMContentLoaded", async () => {
  document.body.style.display = "block";
  await initDashboard();
});

async function initDashboard() {
  initEventListeners();
  await refreshDashboard();
}

function initEventListeners() {
  initForms();
  initSecurityToggles();
  initTransactionFilters();
  initShowMoreButton();
}

async function refreshDashboard() {
  await Promise.all([
    loadUser(),
    loadWallet(),
    loadTransactions(),
    loadSecuritySettings()
  ]);
}

async function loadUser() {
  try {
    const data = await apiGet("/auth/me");
    
    document.getElementById("userName").textContent = `${data.firstName} ${data.lastName}`;
    
    if (data.createdAt) {
      document.getElementById("memberSince").textContent = 
        "Membre depuis " + new Date(data.createdAt).getFullYear();
    }
    
    if (data.firstName && data.lastName) {
      const initials = `${data.firstName} ${data.lastName}`;
      document.getElementById("userAvatar").src = 
        `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=3b82f6&color=fff&size=128&bold=true`;
    }
  } catch (error) {
    console.error("Erreur chargement utilisateur:", error);
  }
}

async function loadWallet() {
  try {
    const wallet = await apiGet("/ewallet/me");
    
    document.getElementById("walletNumber").textContent = wallet.walletNumber;
    document.getElementById("balance").textContent = 
      Number(wallet.balance).toFixed(2) + " MAD";
  } catch (error) {
    console.error("Erreur chargement portefeuille:", error);
  }
}

async function loadTransactions() {
  try {
    const data = await apiGet("/transactions/history");
    
    if (!data.transactions || !Array.isArray(data.transactions)) {
      allTransactions = [];
    } else {
      allTransactions = data.transactions.sort((a, b) => {
        return a.type.localeCompare(b.type);
      });
    }
    
    updateStats();
    renderTransactions();
  } catch (error) {
    console.error("Erreur chargement transactions:", error);
    allTransactions = [];
    updateStats();
    renderTransactions();
  }
}

function updateStats() {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  
  const monthlyTransactions = allTransactions.filter(tx => {
    const txDate = new Date(tx.createdAt);
    return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
  });
  
  const deposits = monthlyTransactions
    .filter(tx => tx.type === "DEPOSIT")
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  
  const withdrawals = monthlyTransactions
    .filter(tx => tx.type === "WITHDRAW")
    .reduce((sum, tx) => sum + Math.abs(Number(tx.amount)), 0);
  
  const totalTransfers = monthlyTransactions
    .filter(tx => tx.type === "TRANSFER")
    .length;
  
  const paidBills = monthlyTransactions
    .filter(tx => tx.type === "BILL_PAYMENT")
    .length;
  
  document.getElementById("monthlyDeposits").textContent = 
    deposits.toFixed(2) + " MAD";
  
  document.getElementById("monthlyWithdrawals").textContent = 
    withdrawals.toFixed(2) + " MAD";
  
  document.getElementById("totalTransfers").textContent = 
    allTransactions.length;
  
  document.getElementById("paidBills").textContent = paidBills;
}

function renderTransactions() {
  const container = document.getElementById("transactionsList");
  
  if (!container) return;
  
  container.innerHTML = "";
  
  const filtered = getFilteredTransactions();
  
  if (filtered.length === 0) {
    container.innerHTML = '<p class="empty-state">Aucune transaction</p>';
    updateShowMoreButton(0);
    return;
  }
  
  const toDisplay = showingAll ? filtered : filtered.slice(0, TRANSACTIONS_LIMIT);
  
  toDisplay.forEach(tx => {
    const item = document.createElement("div");
    item.className = "transaction-item";
    
    const isDeposit = tx.type === "DEPOSIT";
    const isWithdraw = tx.type === "WITHDRAW";
    const amount = Number(tx.amount);
    
    const sign = isDeposit ? "+" : "-";
    const colorClass = isDeposit ? "success" : "danger";
    
    item.innerHTML = `
      <div class="transaction-info">
        <strong>${formatTransactionType(tx.type)}</strong>
        <small>${formatDate(tx.createdAt)}</small>
      </div>
      <div class="transaction-amount ${colorClass}">
        ${sign} ${Math.abs(amount).toFixed(2)} MAD
      </div>
    `;
    
    container.appendChild(item);
  });
  
  updateShowMoreButton(filtered.length);
}

function getFilteredTransactions() {
  if (currentFilter === "all") {
    return allTransactions;
  }
  
  return allTransactions.filter(tx => {
    if (currentFilter === "deposits") return tx.type === "DEPOSIT";
    if (currentFilter === "withdrawals") return tx.type === "WITHDRAW";
    if (currentFilter === "transfers") return tx.type === "TRANSFER";
    return true;
  });
}

function formatTransactionType(type) {
  const types = {
    "DEPOSIT": "Dépôt",
    "WITHDRAW": "Retrait",
    "TRANSFER": "Transfert",
    "BILL_PAYMENT": "Paiement facture"
  };
  return types[type] || type;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  return date.toLocaleDateString('fr-FR', options);
}

function initTransactionFilters() {
  const filterButtons = document.querySelectorAll(".filter-btn");
  
  filterButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      filterButtons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      
      currentFilter = btn.dataset.filter;
      showingAll = false;
      renderTransactions();
    });
  });
}

function initShowMoreButton() {
  const btn = document.getElementById("showMoreBtn");
  
  if (btn) {
    btn.addEventListener("click", () => {
      showingAll = !showingAll;
      renderTransactions();
    });
  }
}

function updateShowMoreButton(totalCount) {
  const btn = document.getElementById("showMoreBtn");
  
  if (!btn) return;
  
  if (totalCount <= TRANSACTIONS_LIMIT) {
    btn.style.display = "none";
  } else {
    btn.style.display = "block";
    btn.textContent = showingAll ? "Réduire" : "Afficher plus";
  }
}

function initForms() {
  const depositForm = document.querySelector("#depositModal form");
  const transferForm = document.getElementById("transferForm");
  const withdrawForm = document.getElementById("withdrawForm");
  
  if (depositForm) {
    depositForm.addEventListener("submit", makeDeposit);
  }
  
  if (transferForm) {
    transferForm.addEventListener("submit", makeTransfer);
  }
  
  if (withdrawForm) {
    withdrawForm.addEventListener("submit", makeWithdraw);
  }
}

async function makeDeposit(e) {
  e.preventDefault();
  
  const amount = Number(document.getElementById("depositAmount").value);
  const method = document.getElementById("depositMethod").value;
  const description = document.getElementById("depositDescription").value;
  const messageEl = document.getElementById("depositMessage");
  
  if (!amount || amount <= 0) {
    showMessage(messageEl, "Montant invalide", "error");
    return;
  }
  
  try {
    const data = await apiPost("/transactions/deposit", {
      amount,
      method,
      description
    });
    
    updateBalance(data);
    showMessage(messageEl, "Dépôt effectué avec succès!", "success");
    
    setTimeout(() => {
      closeModals();
      resetForm(e.target);
      refreshDashboard();
    }, 1500);
  } catch (error) {
    showMessage(messageEl, error.message || "Erreur lors du dépôt", "error");
  }
}

async function makeTransfer(e) {
  e.preventDefault();
  
  const walletNumber = document.getElementById("transferWallet").value.trim();
  const amount = Number(document.getElementById("transferAmount").value);
  const description = document.getElementById("transferDescription").value;
  const messageEl = document.getElementById("transferMessage");
  
  if (!walletNumber || !amount || amount <= 0) {
    showMessage(messageEl, "Données invalides", "error");
    return;
  }
  
  try {
    const data = await apiPost("/transactions/transfer", {
      walletNumber,
      amount,
      description
    });
    
    updateBalance(data);
    showMessage(messageEl, "Transfert effectué avec succès!", "success");
    
    setTimeout(() => {
      closeModals();
      resetForm(e.target);
      refreshDashboard();
    }, 1500);
  } catch (error) {
    showMessage(messageEl, error.message || "Erreur lors du transfert", "error");
  }
}

async function makeWithdraw(e) {
  e.preventDefault();
  
  const amount = Number(document.getElementById("withdrawAmount").value);
  const method = document.getElementById("withdrawMethod").value;
  const description = document.getElementById("withdrawDescription").value;
  const messageEl = document.getElementById("withdrawMessage");
  
  if (!amount || amount <= 0) {
    showMessage(messageEl, "Montant invalide", "error");
    return;
  }
  
  if (!method) {
    showMessage(messageEl, "Sélectionnez une méthode", "error");
    return;
  }
  
  try {
    const data = await apiPost("/transactions/withdraw", {
      amount,
      method,
      description
    });
    
    updateBalance(data);
    showMessage(messageEl, "Retrait effectué avec succès!", "success");
    
    setTimeout(() => {
      closeModals();
      resetForm(e.target);
      refreshDashboard();
    }, 1500);
  } catch (error) {
    showMessage(messageEl, error.message || "Erreur lors du retrait", "error");
  }
}

async function loadSecuritySettings() {
  try {
    const data = await apiGet("/users/profile");
    
    document.getElementById("toggle2FA").checked = !!data.twoFactorEnabled;
    document.getElementById("toggleNotifications").checked = !!data.notificationsEnabled;
  } catch (error) {
    console.error("Erreur chargement sécurité:", error);
  }
}

function initSecurityToggles() {
  const toggle2FA = document.getElementById("toggle2FA");
  const toggleNotifications = document.getElementById("toggleNotifications");
  
  if (toggle2FA) {
    toggle2FA.addEventListener("change", async (e) => {
      await safeToggle(e.target, { twoFactorEnabled: e.target.checked });
    });
  }
  
  if (toggleNotifications) {
    toggleNotifications.addEventListener("change", async (e) => {
      await safeToggle(e.target, { notificationsEnabled: e.target.checked });
    });
  }
}

async function safeToggle(element, payload) {
  const previousState = !element.checked;
  
  try {
    await apiPatch("/users/security", payload);
  } catch (error) {
    element.checked = previousState;
    console.error("Erreur mise à jour sécurité:", error);
  }
}

function updateBalance(data) {
  const balance = data.balance ?? data.balanceAfter ?? data.newBalance;
  
  if (balance !== undefined) {
    document.getElementById("balance").textContent = 
      Number(balance).toFixed(2) + " MAD";
  }
}

function showMessage(element, message, type) {
  if (!element) return;
  
  element.textContent = message;
  element.style.color = type === "success" ? "#10b981" : "#ef4444";
  element.style.fontWeight = "500";
}

function resetForm(form) {
  form.reset();
  const messages = form.querySelectorAll("[id$='Message']");
  messages.forEach(msg => msg.textContent = "");
}

function closeModals() {
  document.querySelectorAll(".modal").forEach(m => m.classList.remove("active"));
}

function logout() {
  localStorage.removeItem("access_token");
  window.location.replace("login.html");
}

function copyWalletNumber() {
  const walletNumber = document.getElementById("walletNumber").textContent;
  
  navigator.clipboard.writeText(walletNumber).then(() => {
    const btn = document.querySelector(".btn-copy");
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i>';
    
    setTimeout(() => {
      btn.innerHTML = originalHTML;
    }, 2000);
  }).catch(err => {
    console.error("Erreur copie:", err);
  });
}

window.openModal = function(type) {
  closeModals();
  document.getElementById(type + "Modal")?.classList.add("active");
};

window.closeModals = closeModals;
window.logout = logout;
window.makeDeposit = makeDeposit;
window.copyWalletNumber = copyWalletNumber;
