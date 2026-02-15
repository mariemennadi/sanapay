/**
 * ====================================
 * SANAPAY - BILLS MANAGEMENT
 * ====================================
 * Gestion complète des factures avec API
 * @version 3.0.0 - Production Ready
 */

const API_BASE = "http://localhost:3000/api";

// ============================================
// STATE MANAGEMENT
// ============================================
let billsState = {
    bills: [],
    filteredBills: [],
    currentBill: null,
    filters: {
        status: '',
        category: '',
        search: ''
    },
    stats: {
        total: 0,
        pending: 0,
        paid: 0,
        overdue: 0,
        totalAmount: 0,
        pendingAmount: 0
    }
};

// ============================================
// AUTHENTICATION & HEADERS
// ============================================
function getAuthHeaders() {
    const token = localStorage.getItem("access_token");
    if (!token) {
        window.location.href = "login.html";
        return {};
    }
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
    };
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener("DOMContentLoaded", async () => {
    await loadBills();
    
    // Bind form events
    const createForm = document.getElementById('createBillForm');
    if (createForm) {
        createForm.addEventListener('submit', handleCreateBill);
    }
});

// ============================================
// BILLS DATA LOADING
// ============================================
async function loadBills() {
    const container = document.getElementById('billsContainer');
    
    // Show loading state only on first load
    if (!billsState.bills.length) {
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 50px; color: var(--text-tertiary);">
                <i class="fas fa-circle-notch fa-spin" style="font-size: 2rem; margin-bottom: 20px;"></i>
                <p>Chargement de vos factures...</p>
            </div>`;
    }

    try {
        const response = await fetch(`${API_BASE}/bills`, {
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            if (response.status === 401) {
                logout();
                return;
            }
            throw new Error("Erreur lors du chargement des factures");
        }

        const data = await response.json();
        billsState.bills = data.bills || [];
        billsState.filteredBills = [...billsState.bills];
        
        // Calculate stats
        calculateStats();
        
        // Render everything
        renderStats();
        renderBills();

    } catch (error) {
        console.error("Error loading bills:", error);
        showToast("Erreur lors du chargement des factures", "error");
        renderEmptyState("Erreur de chargement");
    }
}

// ============================================
// STATISTICS CALCULATION
// ============================================
function calculateStats() {
    billsState.stats = {
        total: billsState.bills.length,
        pending: 0,
        paid: 0,
        overdue: 0,
        totalAmount: 0,
        pendingAmount: 0
    };

    billsState.bills.forEach(bill => {
        billsState.stats.totalAmount += Number(bill.amount);
        
        if (bill.status === 'PENDING') {
            billsState.stats.pending++;
            billsState.stats.pendingAmount += Number(bill.amount);
        } else if (bill.status === 'PAID') {
            billsState.stats.paid++;
        } else if (bill.status === 'OVERDUE') {
            billsState.stats.overdue++;
            billsState.stats.pendingAmount += Number(bill.amount);
        }
    });
}

function renderStats() {
    const statsContainer = document.getElementById('billsStats');
    if (!statsContainer) return;

    statsContainer.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px;">
            <div class="stat-card">
                <div class="stat-icon" style="background: rgba(59, 130, 246, 0.2);">
                    <i class="fas fa-file-invoice" style="color: var(--primary-blue);"></i>
                </div>
                <div class="stat-info">
                    <p class="stat-label">Total Factures</p>
                    <h3 class="stat-value">${billsState.stats.total}</h3>
                </div>
            </div>

            <div class="stat-card">
                <div class="stat-icon" style="background: rgba(245, 158, 11, 0.2);">
                    <i class="fas fa-clock" style="color: var(--warning-color);"></i>
                </div>
                <div class="stat-info">
                    <p class="stat-label">En attente</p>
                    <h3 class="stat-value">${billsState.stats.pending}</h3>
                </div>
            </div>

            <div class="stat-card">
                <div class="stat-icon" style="background: rgba(16, 185, 129, 0.2);">
                    <i class="fas fa-check-circle" style="color: var(--success-color);"></i>
                </div>
                <div class="stat-info">
                    <p class="stat-label">Payées</p>
                    <h3 class="stat-value">${billsState.stats.paid}</h3>
                </div>
            </div>

            <div class="stat-card">
                <div class="stat-icon" style="background: rgba(239, 68, 68, 0.2);">
                    <i class="fas fa-exclamation-triangle" style="color: var(--danger-color);"></i>
                </div>
                <div class="stat-info">
                    <p class="stat-label">Montant à payer</p>
                    <h3 class="stat-value">${billsState.stats.pendingAmount.toFixed(2)} MAD</h3>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// BILLS RENDERING
// ============================================
function renderBills() {
    const container = document.getElementById('billsContainer');

    if (!billsState.filteredBills || billsState.filteredBills.length === 0) {
        renderEmptyState();
        return;
    }

    container.innerHTML = `
        <div class="bills-list-layout">
            ${billsState.filteredBills.map(bill => createBillCard(bill)).join('')}
        </div>
    `;
}

function createBillCard(bill) {
    const categoryIcon = getCategoryIcon(bill.category);
    const statusClass = bill.status.toLowerCase();
    const statusText = getStatusText(bill.status);
    const formattedDate = bill.dueDate ? formatDate(bill.dueDate) : 'Non définie';
    const daysUntilDue = bill.dueDate ? getDaysUntilDue(bill.dueDate) : null;

    return `
        <div class="bill-grid-item ${statusClass}" data-bill-id="${bill.id}">
            <div class="bill-header-row">
                <div style="display:flex; gap:15px; align-items:center;">
                    <div class="bill-icon">
                        <span>${categoryIcon}</span>
                    </div>
                    <div class="bill-info">
                        <h3>${escapeHtml(bill.title)}</h3>
                        <p>${escapeHtml(bill.category)}${bill.accountNumber ? ' • ' + escapeHtml(bill.accountNumber) : ''}</p>
                    </div>
                </div>
                <div style="text-align:right;">
                    <div class="bill-amount-tag">${Number(bill.amount).toFixed(2)} MAD</div>
                    <div style="margin-top:5px;">
                        <span class="bill-status-badge ${statusClass}">${statusText}</span>
                    </div>
                </div>
            </div>
            
            <div class="bill-details-row" style="display:flex; justify-content:space-between; font-size:0.9rem; color:var(--text-tertiary); margin-bottom: 10px;">
                <div>
                    ${bill.dueDate ? `
                        <i class="fas fa-calendar-alt"></i> Échéance: ${formattedDate}
                        ${daysUntilDue !== null && bill.status === 'PENDING' ? `
                            <span style="font-weight:600; margin-left:5px; color: ${daysUntilDue < 0 ? 'var(--danger-color)' : daysUntilDue <= 7 ? 'var(--warning-color)' : 'var(--success-color)'}">
                                (${daysUntilDue < 0 ? Math.abs(daysUntilDue) + 'j de retard' : daysUntilDue + 'j restants'})
                            </span>
                        ` : ''}
                    ` : '<i class="fas fa-calendar-alt"></i> Échéance: Non définie'}
                </div>
                <div>Créée le ${formatDate(bill.createdAt)}</div>
            </div>
            
            ${bill.notes ? `
                <div style="background:var(--bg-tertiary); padding:10px; border-radius:8px; font-size:0.9rem; color:var(--text-secondary); margin-bottom:10px;">
                    <i class="fas fa-sticky-note"></i> ${escapeHtml(bill.notes)}
                </div>
            ` : ''}

            <div class="bill-actions-row">
                ${bill.status === 'PENDING' || bill.status === 'OVERDUE' ? `
                    <button onclick="openPayBillModal('${bill.id}')" class="btn btn-sm" style="background:var(--success-color); color:white; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; transition: all 0.3s;">
                        <i class="fas fa-credit-card"></i> Payer
                    </button>
                ` : ''}
                
                ${bill.status === 'PAID' ? `
                    <button disabled class="btn btn-sm" style="background:transparent; border:1px solid var(--success-color); color:var(--success-color); padding:8px 16px; border-radius:8px; cursor:not-allowed; opacity: 0.6;">
                        <i class="fas fa-check"></i> Payée
                    </button>
                ` : ''}
                
                <button onclick="deleteBill('${bill.id}')" class="btn btn-sm" style="background:transparent; border:1px solid var(--danger-color); color:var(--danger-color); padding:8px 16px; border-radius:8px; cursor:pointer; transition: all 0.3s;">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

function renderEmptyState(message = null) {
    const container = document.getElementById('billsContainer');
    container.innerHTML = `
        <div class="empty-state" style="text-align: center; padding: 50px; color: var(--text-tertiary); background: var(--bg-secondary); border-radius: var(--radius-lg); border: 1px solid var(--border-color);">
            <i class="fas fa-file-invoice fa-3x" style="margin-bottom: 20px; color: var(--text-tertiary); opacity: 0.5;"></i>
            <h3 style="color: var(--text-primary); margin-bottom: 10px;">${message || 'Aucune facture trouvée'}</h3>
            <p>Utilisez le bouton <strong>+ Nouvelle Facture</strong> pour ajouter une facture.</p>
        </div>
    `;
}

// ============================================
// FILTERS & SEARCH
// ============================================
function filterBills() {
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('statusFilter')?.value || '';
    const categoryFilter = document.getElementById('categoryFilter')?.value || '';

    billsState.filters = {
        search: searchTerm,
        status: statusFilter,
        category: categoryFilter
    };

    billsState.filteredBills = billsState.bills.filter(bill => {
        const matchesSearch = !searchTerm ||
            bill.title.toLowerCase().includes(searchTerm) ||
            bill.notes?.toLowerCase().includes(searchTerm) ||
            bill.accountNumber?.toLowerCase().includes(searchTerm);

        const matchesStatus = !statusFilter || bill.status === statusFilter;
        const matchesCategory = !categoryFilter || bill.category === categoryFilter;

        return matchesSearch && matchesStatus && matchesCategory;
    });

    // Sort by newest first
    billsState.filteredBills.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    renderBills();
}

// ============================================
// MODAL MANAGEMENT
// ============================================
function openCreateBillModal() {
    const form = document.getElementById('createBillForm');
    if (form) {
        form.reset();
    }
    document.getElementById('createBillModal').classList.add('active');
}

function openPayBillModal(billId) {
    const bill = billsState.bills.find(b => b.id === billId);
    if (!bill) {
        showToast("Facture introuvable", "error");
        return;
    }

    billsState.currentBill = bill;
    
    const infoDiv = document.getElementById('payBillInfo');
    infoDiv.innerHTML = `
        <div style="margin-bottom: 15px;">
            <div style="font-size: 1.1rem; font-weight: 600; color: var(--text-secondary); margin-bottom: 8px;">
                ${escapeHtml(bill.title)}
            </div>
            <div style="font-size: 2.5rem; font-weight: 800; color: var(--text-primary); margin-bottom: 8px;">
                ${Number(bill.amount).toFixed(2)} <span style="font-size: 1.2rem; color: var(--text-tertiary);">MAD</span>
            </div>
            <div style="color: var(--text-tertiary); font-size: 0.9rem;">
                <i class="fas fa-tag"></i> ${escapeHtml(bill.category)}
                ${bill.dueDate ? ` • <i class="fas fa-calendar"></i> Échéance: ${formatDate(bill.dueDate)}` : ''}
            </div>
        </div>
        <div style="background: var(--bg-secondary); padding: 15px; border-radius: 10px; border: 1px solid var(--border-color);">
            <p style="color: var(--text-secondary); margin: 0; font-size: 0.95rem;">
                <i class="fas fa-info-circle"></i> Le montant sera déduit de votre solde disponible
            </p>
        </div>
    `;

    document.getElementById('payBillModal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    if (modalId === 'payBillModal') {
        billsState.currentBill = null;
    }
}

// ============================================
// BILL CRUD OPERATIONS
// ============================================
async function handleCreateBill(e) {
    e.preventDefault();

    const billData = {
        title: document.getElementById('billTitle').value.trim(),
        amount: Number(document.getElementById('billAmount').value),
        category: document.getElementById('billCategory').value,
        dueDate: document.getElementById('billDueDate').value || null,
    };

    // Validation
    if (!billData.title || billData.amount <= 0) {
        showToast("Veuillez remplir tous les champs requis", "warning");
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/bills`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(billData),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Erreur lors de la création");
        }

        showToast("✓ Facture créée avec succès", "success");
        closeModal('createBillModal');
        await loadBills();

    } catch (error) {
        console.error("Error creating bill:", error);
        showToast(error.message || "Erreur lors de la création", "error");
    }
}

async function confirmPayBill() {
    if (!billsState.currentBill) {
        showToast("Aucune facture sélectionnée", "error");
        return;
    }

    // Disable button to prevent double clicks
    const payButton = event.target;
    payButton.disabled = true;
    payButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Traitement...';

    try {
        const response = await fetch(`${API_BASE}/bills/${billsState.currentBill.id}/pay`, {
            method: 'POST',
            headers: getAuthHeaders(),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Erreur lors du paiement");
        }

        showToast("✓ Facture payée avec succès!", "success");
        closeModal('payBillModal');
        billsState.currentBill = null;
        await loadBills();

    } catch (error) {
        console.error("Error paying bill:", error);
        showToast(error.message || "Erreur lors du paiement", "error");
        
        // Re-enable button
        payButton.disabled = false;
        payButton.innerHTML = '<i class="fas fa-check-circle"></i> Confirmer le paiement';
    }
}

async function deleteBill(billId) {
    const bill = billsState.bills.find(b => b.id === billId);
    
    if (!confirm(`Êtes-vous sûr de vouloir supprimer la facture "${bill?.title || 'cette facture'}" ?`)) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/bills/${billId}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || "Erreur lors de la suppression");
        }

        showToast("✓ Facture supprimée avec succès", "success");
        await loadBills();

    } catch (error) {
        console.error("Error deleting bill:", error);
        showToast(error.message || "Erreur lors de la suppression", "error");
    }
}

// ============================================
// UI NOTIFICATIONS
// ============================================
function showToast(message, type = 'info') {
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container';
        document.body.appendChild(toastContainer);
    }

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-icon">
            <i class="fas ${icons[type] || icons.info}"></i>
        </div>
        <div class="toast-content">
            <div class="toast-message">${escapeHtml(message)}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;

    toastContainer.appendChild(toast);

    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);

    // Auto remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function getCategoryIcon(category) {
    const icons = {
        ELECTRICITY: '⚡',
        WATER: '💧',
        INTERNET: '🌐',
        PHONE: '📱',
        GAS: '🔥',
        INSURANCE: '🛡️',
        SUBSCRIPTION: '📺',
        RENT: '🏠',
        OTHER: '📋'
    };
    return icons[category] || '📋';
}

function getStatusText(status) {
    const texts = {
        PENDING: 'En attente',
        PAID: 'Payée',
        OVERDUE: 'En retard',
        CANCELLED: 'Annulée'
    };
    return texts[status] || status;
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function getDaysUntilDue(dueDate) {
    if (!dueDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diffTime = due - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function logout() {
    localStorage.removeItem("access_token");
    window.location.href = "login.html";
}

// ============================================
// GLOBAL EXPORTS
// ============================================
window.filterBills = filterBills;
window.logout = logout;
window.openPayBillModal = openPayBillModal;
window.confirmPayBill = confirmPayBill;
window.deleteBill = deleteBill;
window.openCreateBillModal = openCreateBillModal;
window.closeModal = closeModal;