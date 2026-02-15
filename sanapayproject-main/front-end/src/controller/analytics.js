const API_BASE = "http://localhost:3000/api";
let monthlyChart = null;
let categoryChart = null;
let yearlyChart = null;

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    await loadAllAnalytics();
});

// ============================================
// MAIN LOAD FUNCTION
// ============================================

async function loadAllAnalytics() {
    try {
        // Load all analytics data in parallel
        await Promise.all([
            loadSummary(),
            loadMonthlyChart(),
            loadCategoryChart(),
            loadYearlyChart()
        ]);
    } catch (error) {
        console.error('Erreur lors du chargement des analytics:', error);
        showError('Erreur lors du chargement des données analytics');
    }
}

// ============================================
// SUMMARY STATISTICS
// ============================================

async function loadSummary() {
    try {
        const response = await fetch(`${API_BASE}/analytics/summary`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            throw new Error('Erreur lors du chargement du résumé');
        }

        const data = await response.json();
        displaySummary(data);
    } catch (error) {
        console.error('Erreur summary:', error);
        throw error;
    }
}

function displaySummary(data) {

    const balanceElement = document.getElementById('currentBalance');
    if (balanceElement) {
        balanceElement.textContent = formatCurrency(data.balance || 0);
    }

    const depositsElement = document.getElementById('totalDeposits');
    if (depositsElement) {
        depositsElement.textContent = formatCurrency(data.totalDeposits || 0);
    }

    const withdrawalsElement = document.getElementById('totalWithdrawals');
    if (withdrawalsElement) {
        withdrawalsElement.textContent = formatCurrency(data.totalWithdrawals || 0);
    }

    const billsElement = document.getElementById('pendingBills');

if (billsElement && data.bills) {
    const totalBills =
        (data.bills.paid || 0) +
        (data.bills.pending || 0) +
        (data.bills.overdue || 0);

    billsElement.textContent = totalBills;
}

}

// ============================================
// MONTHLY CHART (Expenses vs Income)
// ============================================

async function loadMonthlyChart() {
    try {
        const response = await fetch(`${API_BASE}/analytics/monthly`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            throw new Error('Erreur lors du chargement des données mensuelles');
        }

        const data = await response.json();
        const monthlyArray = Array.isArray(data.months)
             ? data.months
             : Array.isArray(data)
              ? data
               : [];
        createMonthlyChart(monthlyArray);

    } catch (error) {
        console.error('Erreur monthly chart:', error);
        throw error;
    }
}

function createMonthlyChart(data) {
    const ctx = document.getElementById('monthlyChart');
    if (!ctx) return;

    // Destroy existing chart
    if (monthlyChart) {
        monthlyChart.destroy();
    }

    // Prepare data
    const labels = data.map(item => item.month || item.label);
    const expenses = data.map(item => Math.abs(item.expenses || item.withdrawals || 0));
    const income = data.map(item => item.income || item.deposits || 0);

    monthlyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Dépenses',
                    data: expenses,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4,
                    fill: true
                },
                {
                    label: 'Revenus',
                    data: income,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-primary').trim(),
                        font: {
                            family: 'Inter',
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-secondary').trim(),
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-secondary').trim()
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });
}

// ============================================
// CATEGORY CHART (Pie Chart)
// ============================================

async function loadCategoryChart() {
    try {
        const response = await fetch(`${API_BASE}/analytics/categories`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            throw new Error('Erreur lors du chargement des catégories');
        }

        const responseData = await response.json();
        


        // Chart
        createCategoryChart(responseData.categories);

        // Top 5 bills
        displayTopBills(responseData.topBills);

    } catch (error) {
        console.error('Erreur category chart:', error);
        throw error;
    }
}

function createCategoryChart(data) {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;

    if (categoryChart) {
        categoryChart.destroy();
    }

    const categories = data.map(item => item.category);
    const amounts = data.map(item => Math.abs(item.total));

    const totalAmount = amounts.reduce((a, b) => a + b, 0);

    // Palette moderne
    const colors = [
        '#4F46E5', // Indigo
        '#06B6D4', // Cyan
        '#F59E0B', // Amber
        '#EC4899', // Pink
        '#10B981', // Emerald
        '#8B5CF6', // Violet
    ];

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: amounts,
                backgroundColor: colors.slice(0, categories.length),
                borderWidth: 3,
                borderColor: '#0f172a',
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            cutout: '70%', // 👈 rend le donut plus fin
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#cbd5e1',
                        padding: 20,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: '#334155',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            const value = formatCurrency(context.parsed);
                            const percentage = ((context.parsed / totalAmount) * 100).toFixed(1);
                            return `${context.label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            },
            animation: {
                animateRotate: true,
                duration: 1000
            }
        },
        
    });
}
function displayTopBills(bills) {
    const container = document.getElementById('topBillsContainer');
    if (!container) return;

    if (!bills || bills.length === 0) {
        container.innerHTML = `<div class="empty-state">Aucune facture disponible</div>`;
        return;
    }

    container.innerHTML = bills.map((bill, index) => `
        <div class="bill-row">
            <div class="bill-left">
                <div class="bill-rank">#${index + 1}</div>
                <div class="bill-title">${bill.title}</div>
            </div>
            <div class="bill-amount">
                ${formatCurrency(Math.abs(bill.amount))}
            </div>
        </div>
    `).join('');
}





// ============================================
// YEARLY CHART
// ============================================

async function loadYearlyChart() {
    try {
        const response = await fetch(`${API_BASE}/analytics/yearly`, {
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            throw new Error('Erreur lors du chargement des données annuelles');
        }

        const data = await response.json();
        const yearlyData = Array.isArray(data.years) ? data.years : [];
        createYearlyChart(yearlyData);

    } catch (error) {
        console.error('Erreur yearly chart:', error);
        throw error;
    }
}

function createYearlyChart(data) {
    const ctx = document.getElementById('yearlyChart');
    if (!ctx) return;

    if (yearlyChart) {
        yearlyChart.destroy();
    }

    const labels = data.map(item => item.year?.toString() || item.label);
    const expenses = data.map(item => Math.abs(item.expenses || item.withdrawals || 0));
    const income = data.map(item => item.income || item.deposits || 0);
    const net = income.map((inc, idx) => inc - expenses[idx]);

    yearlyChart = new Chart(ctx, {
        data: {
            labels: labels,
            datasets: [
                {
                    type: 'bar',
                    label: 'Dépenses',
                    data: expenses,
                    backgroundColor: 'rgba(239, 68, 68, 0.75)',
                    borderRadius: 8,
                    barThickness: 40
                },
                {
                    type: 'bar',
                    label: 'Revenus',
                    data: income,
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    borderRadius: 8,
                    barThickness: 40
                },
                {
                    type: 'line',
                    label: 'Net',
                    data: net,
                    borderColor: '#3b82f6',
                    backgroundColor: '#3b82f6',
                    borderWidth: 3,
                    tension: 0.4,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-primary').trim(),
                        font: {
                            family: 'Inter',
                            size: 13,
                            weight: '500'
                        },
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    borderColor: '#334155',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-secondary').trim(),
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    },
                    grid: {
                        color: 'rgba(255,255,255,0.05)',
                        drawBorder: false
                    }
                },
                x: {
                    ticks: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-secondary').trim()
                    },
                    grid: {
                        display: false
                    }
                }
            },
            animation: {
                duration: 1200,
                easing: 'easeOutQuart'
            }
        }
    });
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function formatCurrency(amount) {
    return new Intl.NumberFormat('fr-MA', {
        style: 'currency',
        currency: 'MAD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount);
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(date);
}

function getCategoryIcon(category) {
    const icons = {
        'Electricity': 'fa-bolt',
        'Water': 'fa-tint',
        'Internet': 'fa-wifi',
        'Phone': 'fa-phone',
        'Rent': 'fa-home',
        'Insurance': 'fa-shield-alt',
        'Subscription': 'fa-repeat',
        'Other': 'fa-file-invoice'
    };
    return icons[category] || 'fa-file-invoice';
}

function getCategoryClass(category) {
    const classes = {
        'Electricity': 'warning',
        'Water': 'info',
        'Internet': 'purple',
        'Phone': 'success',
        'Rent': 'danger',
        'Insurance': 'primary',
        'Subscription': 'secondary',
        'Other': 'neutral'
    };
    return classes[category] || 'neutral';
}


function showError(message) {
    // Simple error display - you can enhance this
    console.error(message);
    
    // You could add a toast notification here
    const toast = document.createElement('div');
    toast.className = 'toast error';
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ef4444;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 9999;
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

// ============================================
// REFRESH FUNCTION
// ============================================

function refreshAnalytics() {
    loadAllAnalytics();
}

// Auto-refresh every 5 minutes
setInterval(refreshAnalytics, 5 * 60 * 1000);
function getAuthHeaders() {
    const token = localStorage.getItem('access_token');

    if (!token) {
        window.location.href = 'login.html';
        return {};
    }

    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}
