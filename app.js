/* =============================================
   FreshPress — Application Logic
   Dry Cleaning Management System
   ============================================= */

'use strict';

// =============================================
//  DATA STORE  (localStorage persistent)
// =============================================
const STORE_KEY = 'freshpress_orders';

const ITEM_CATALOG = [
  { name: 'Shirt',           basePrice: 80  },
  { name: 'Trousers / Pants',basePrice: 100 },
  { name: 'Suit (Jacket)',   basePrice: 250 },
  { name: 'Suit (Full)',     basePrice: 450 },
  { name: 'Saree',           basePrice: 200 },
  { name: 'Kurta',           basePrice: 90  },
  { name: 'Lehenga',         basePrice: 400 },
  { name: 'Dress / Gown',    basePrice: 300 },
  { name: 'Jeans',           basePrice: 120 },
  { name: 'Jacket / Coat',   basePrice: 280 },
  { name: 'Blanket',         basePrice: 350 },
  { name: 'Curtains (pair)', basePrice: 400 },
  { name: 'T-Shirt',         basePrice: 70  },
  { name: 'Sweater',         basePrice: 180 },
  { name: 'Tie',             basePrice: 60  },
  { name: 'Other',           basePrice: 100 },
];

const SERVICE_MULTIPLIERS = {
  'Dry Clean':     1.0,
  'Wash & Press':  0.7,
  'Press Only':    0.4,
  'Stain Removal': 1.5,
};

const GST_RATE = 0.18;
let ordersData = [];
let nextOrderNum = 1;
let currentModalOrderId = null;

// =============================================
//  INIT
// =============================================
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setCurrentDate();
  initNewOrderForm();
  renderDashboard();
  renderOrdersTable(ordersData);
});

function loadData() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      ordersData = parsed.orders || [];
      nextOrderNum = parsed.nextOrderNum || 1;
    }
  } catch(e) {
    ordersData = [];
    nextOrderNum = 1;
  }
}

function saveData() {
  localStorage.setItem(STORE_KEY, JSON.stringify({
    orders: ordersData,
    nextOrderNum
  }));
}

// =============================================
//  NAVIGATION
// =============================================
function navigate(view, el) {
  // Update sidebar active
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');

  // Update page title
  const titles = {
    'dashboard': 'Dashboard',
    'orders': 'All Orders',
    'new-order': 'New Order',
    'billing': 'Billing'
  };
  document.getElementById('page-title').textContent = titles[view] || '';

  // Switch view
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById('view-' + view);
  if (target) target.classList.add('active');

  // Refresh content
  if (view === 'dashboard') renderDashboard();
  if (view === 'orders')    renderOrdersTable(ordersData);
  if (view === 'billing')   { searchBilling(); }

  // Close sidebar on mobile
  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// =============================================
//  DATE
// =============================================
function setCurrentDate() {
  const now = new Date();
  const opts = { weekday:'short', month:'short', day:'numeric', year:'numeric' };
  document.getElementById('current-date').textContent = now.toLocaleDateString('en-IN', opts);

  // Set default dates in new order form
  const today = toDateInputValue(now);
  const nextThreeDays = toDateInputValue(new Date(now.getTime() + 3 * 86400000));
  const dropEl = document.getElementById('drop-date');
  const pickEl = document.getElementById('pickup-date');
  if (dropEl && !dropEl.value) dropEl.value = today;
  if (pickEl && !pickEl.value) pickEl.value = nextThreeDays;
}

function toDateInputValue(d) {
  return d.toISOString().split('T')[0];
}

function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

// =============================================
//  NEW ORDER FORM
// =============================================
function initNewOrderForm() {
  addItemRow();
  setCurrentDate();
}

function addItemRow() {
  const container = document.getElementById('items-list');
  const rowId = 'item-' + Date.now();

  const row = document.createElement('div');
  row.className = 'item-row';
  row.id = rowId;

  const itemOptions = ITEM_CATALOG.map(i =>
    `<option value="${i.name}" data-price="${i.basePrice}">${i.name}</option>`
  ).join('');

  const serviceOptions = Object.keys(SERVICE_MULTIPLIERS).map(s =>
    `<option value="${s}">${s}</option>`
  ).join('');

  row.innerHTML = `
    <select class="form-input item-select" onchange="recalcRow('${rowId}')">
      ${itemOptions}
    </select>
    <select class="form-input service-select" onchange="recalcRow('${rowId}')">
      ${serviceOptions}
    </select>
    <input type="number" class="form-input qty-input" value="1" min="1" max="99"
           oninput="recalcRow('${rowId}')" placeholder="Qty" />
    <div class="item-price-display" id="price-${rowId}">₹80</div>
    <button class="remove-item-btn" onclick="removeItemRow('${rowId}')" title="Remove">×</button>
  `;

  container.appendChild(row);
  recalcRow(rowId);
  recalcOrderTotal();
}

function removeItemRow(rowId) {
  const row = document.getElementById(rowId);
  if (document.querySelectorAll('.item-row').length === 1) {
    showToast('At least one item is required.', 'error');
    return;
  }
  if (row) {
    row.style.opacity = '0';
    row.style.transform = 'translateX(-10px)';
    row.style.transition = 'all 0.2s ease';
    setTimeout(() => { row.remove(); recalcOrderTotal(); }, 200);
  }
}

function recalcRow(rowId) {
  const row = document.getElementById(rowId);
  if (!row) return;
  const itemSel = row.querySelector('.item-select');
  const svcSel  = row.querySelector('.service-select');
  const qtyInp  = row.querySelector('.qty-input');
  const priceEl = document.getElementById('price-' + rowId);

  const selectedOption = itemSel.options[itemSel.selectedIndex];
  const basePrice = parseFloat(selectedOption.dataset.price) || 100;
  const multiplier = SERVICE_MULTIPLIERS[svcSel.value] || 1;
  const qty = parseInt(qtyInp.value) || 1;
  const total = basePrice * multiplier * qty;

  priceEl.textContent = '₹' + total.toFixed(0);
  recalcOrderTotal();
}

function recalcOrderTotal() {
  const priceEls = document.querySelectorAll('[id^="price-item-"]');
  // get all price display elements
  let subtotal = 0;
  document.querySelectorAll('.item-row').forEach(row => {
    const priceEl = row.querySelector('.item-price-display');
    if (priceEl) {
      const val = parseFloat(priceEl.textContent.replace('₹', '')) || 0;
      subtotal += val;
    }
  });

  const gst = subtotal * GST_RATE;
  const total = subtotal + gst;

  document.getElementById('form-subtotal').textContent = '₹' + subtotal.toFixed(2);
  document.getElementById('form-gst').textContent = '₹' + gst.toFixed(2);
  document.getElementById('form-total').textContent = '₹' + total.toFixed(2);
}

function resetNewOrderForm() {
  document.getElementById('cust-name').value = '';
  document.getElementById('cust-phone').value = '';
  document.getElementById('cust-email').value = '';
  document.getElementById('special-notes').value = '';
  document.getElementById('items-list').innerHTML = '';
  setCurrentDate();
  addItemRow();
}

// =============================================
//  SUBMIT ORDER
// =============================================
function submitOrder() {
  const name  = document.getElementById('cust-name').value.trim();
  const phone = document.getElementById('cust-phone').value.trim();
  const drop  = document.getElementById('drop-date').value;
  const pickup= document.getElementById('pickup-date').value;

  if (!name)  { showToast('Please enter customer name.', 'error'); return; }
  if (!phone || phone.length < 10) { showToast('Enter a valid 10-digit phone number.', 'error'); return; }
  if (!drop)  { showToast('Please select drop-off date.', 'error'); return; }
  if (!pickup){ showToast('Please select pickup date.', 'error'); return; }
  if (new Date(pickup) < new Date(drop)) { showToast('Pickup date must be after drop-off date.', 'error'); return; }

  // Collect items
  const items = [];
  document.querySelectorAll('.item-row').forEach(row => {
    const itemSel = row.querySelector('.item-select');
    const svcSel  = row.querySelector('.service-select');
    const qtyInp  = row.querySelector('.qty-input');
    const priceEl = row.querySelector('.item-price-display');

    const selectedOption = itemSel.options[itemSel.selectedIndex];
    const basePrice = parseFloat(selectedOption.dataset.price) || 100;
    const multiplier = SERVICE_MULTIPLIERS[svcSel.value] || 1;
    const qty = parseInt(qtyInp.value) || 1;
    const unitPrice = basePrice * multiplier;
    const lineTotal = unitPrice * qty;

    items.push({
      name:       itemSel.value,
      service:    svcSel.value,
      qty,
      unitPrice,
      lineTotal
    });
  });

  if (items.length === 0) { showToast('Please add at least one item.', 'error'); return; }

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const gst      = subtotal * GST_RATE;
  const total    = subtotal + gst;

  const orderId = 'FP' + String(nextOrderNum).padStart(4, '0');
  nextOrderNum++;

  const order = {
    id:        orderId,
    createdAt: new Date().toISOString(),
    status:    'Received',
    paid:      false,
    customer: {
      name:  name,
      phone: phone,
      email: document.getElementById('cust-email').value.trim()
    },
    dropDate:  drop,
    pickupDate: pickup,
    notes:     document.getElementById('special-notes').value.trim(),
    items,
    subtotal,
    gst,
    total
  };

  ordersData.unshift(order);
  saveData();

  showToast(`Order ${orderId} created!`, 'success');
  resetNewOrderForm();

  // Navigate to orders list
  setTimeout(() => navigate('orders', document.getElementById('nav-orders')), 600);
}

// =============================================
//  ORDERS TABLE
// =============================================
function renderOrdersTable(orders) {
  const tbody = document.getElementById('orders-tbody');
  if (!orders || orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="empty-row">
      <div class="empty-state small">
        <div class="empty-icon">📦</div>
        <p>No orders found. <a href="#" onclick="navigate('new-order', document.getElementById('nav-new-order'))">Create one →</a></p>
      </div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(o => `
    <tr onclick="openOrderModal('${o.id}')">
      <td><span class="order-id-cell">${o.id}</span></td>
      <td>
        <div class="customer-cell">
          <div class="cust-name">${escHtml(o.customer.name)}</div>
          <div class="cust-phone">${escHtml(o.customer.phone)}</div>
        </div>
      </td>
      <td>${escHtml(o.customer.phone)}</td>
      <td>${o.items.length} item${o.items.length !== 1 ? 's' : ''}</td>
      <td>${formatDate(o.dropDate)}</td>
      <td>${formatDate(o.pickupDate)}</td>
      <td><span class="badge badge-${o.status.toLowerCase()}">${o.status}</span></td>
      <td class="amount-cell">₹${o.total.toFixed(0)}</td>
      <td onclick="event.stopPropagation()">
        <button class="btn-icon" onclick="openOrderModal('${o.id}')" title="View Details">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        </button>
      </td>
    </tr>
  `).join('');
}

function filterOrders() {
  const q      = document.getElementById('order-search').value.toLowerCase();
  const status = document.getElementById('status-filter').value;

  const filtered = ordersData.filter(o => {
    const matchSearch = !q ||
      o.id.toLowerCase().includes(q) ||
      o.customer.name.toLowerCase().includes(q) ||
      o.customer.phone.includes(q);
    const matchStatus = !status || o.status === status;
    return matchSearch && matchStatus;
  });

  renderOrdersTable(filtered);
}

// =============================================
//  DASHBOARD
// =============================================
function renderDashboard() {
  const total     = ordersData.length;
  const pending   = ordersData.filter(o => o.status === 'Received' || o.status === 'Processing').length;
  const ready     = ordersData.filter(o => o.status === 'Ready').length;
  const revenue   = ordersData.filter(o => o.paid).reduce((s, o) => s + o.total, 0);
  const outstanding = ordersData.filter(o => !o.paid && o.status !== 'Delivered').reduce((s, o) => s + o.total, 0);

  document.getElementById('stat-total').textContent   = total;
  document.getElementById('stat-pending').textContent  = pending;
  document.getElementById('stat-ready').textContent    = ready;
  document.getElementById('stat-revenue').textContent  = '₹' + revenue.toFixed(0);
  document.getElementById('outstanding-amount').textContent = '₹' + outstanding.toFixed(2);

  // Status breakdown
  const counts = { Received: 0, Processing: 0, Ready: 0, Delivered: 0 };
  ordersData.forEach(o => { if (counts[o.status] !== undefined) counts[o.status]++; });

  const max = Math.max(...Object.values(counts), 1);
  ['received', 'processing', 'ready', 'delivered'].forEach(s => {
    const key = s.charAt(0).toUpperCase() + s.slice(1);
    const cnt = counts[key];
    document.getElementById('bar-' + s + '-count').textContent = cnt;
    setTimeout(() => {
      document.getElementById('bar-' + s).style.width = (cnt / max * 100) + '%';
    }, 100);
  });

  // Recent orders
  renderRecentOrders();
}

function renderRecentOrders() {
  const container = document.getElementById('recent-orders-list');
  const recent = ordersData.slice(0, 6);

  if (recent.length === 0) {
    container.innerHTML = `<div class="empty-state small">
      <div class="empty-icon">📋</div>
      <p>No orders yet. <a href="#" onclick="navigate('new-order', document.getElementById('nav-new-order'))">Create one →</a></p>
    </div>`;
    return;
  }

  container.innerHTML = recent.map(o => `
    <div class="recent-order-row" onclick="openOrderModal('${o.id}')">
      <div class="ror-left">
        <div class="ror-id">${o.id}</div>
        <div class="ror-name">${escHtml(o.customer.name)}</div>
        <div class="ror-items">${o.items.length} items · ${o.items.map(i => i.name).join(', ').slice(0,40)}${o.items.map(i => i.name).join(', ').length > 40 ? '…' : ''}</div>
      </div>
      <div class="ror-right">
        <span class="badge badge-${o.status.toLowerCase()}">${o.status}</span>
        <div class="ror-amount">₹${o.total.toFixed(0)}</div>
      </div>
    </div>
  `).join('');
}

// =============================================
//  ORDER MODAL
// =============================================
function openOrderModal(orderId) {
  const order = ordersData.find(o => o.id === orderId);
  if (!order) return;
  currentModalOrderId = orderId;

  document.getElementById('modal-title').textContent = `Order ${order.id}`;

  const statuses = ['Received', 'Processing', 'Ready', 'Delivered'];
  const statusBtns = statuses.map(s => `
    <button
      class="status-btn status-btn-${s.toLowerCase()} ${order.status === s ? 'selected' : ''}"
      onclick="updateOrderStatus('${orderId}', '${s}')"
    >${s}</button>
  `).join('');

  const itemsHtml = order.items.map(item => `
    <div class="modal-item-row">
      <div>
        <div class="modal-item-name">${escHtml(item.name)}</div>
        <div class="modal-item-detail">${item.service} × ${item.qty}</div>
      </div>
      <div class="modal-item-price">₹${item.lineTotal.toFixed(0)}</div>
    </div>
  `).join('');

  document.getElementById('modal-body').innerHTML = `
    <div class="modal-detail-grid">
      <div class="md-item">
        <div class="md-label">Customer</div>
        <div class="md-value">${escHtml(order.customer.name)}</div>
      </div>
      <div class="md-item">
        <div class="md-label">Phone</div>
        <div class="md-value">${escHtml(order.customer.phone)}</div>
      </div>
      ${order.customer.email ? `
      <div class="md-item">
        <div class="md-label">Email</div>
        <div class="md-value">${escHtml(order.customer.email)}</div>
      </div>` : ''}
      <div class="md-item">
        <div class="md-label">Drop-off</div>
        <div class="md-value">${formatDate(order.dropDate)}</div>
      </div>
      <div class="md-item">
        <div class="md-label">Pickup</div>
        <div class="md-value">${formatDate(order.pickupDate)}</div>
      </div>
      <div class="md-item">
        <div class="md-label">Created</div>
        <div class="md-value">${new Date(order.createdAt).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</div>
      </div>
      <div class="md-item">
        <div class="md-label">Payment</div>
        <div class="md-value" id="modal-payment-status">${order.paid ? '✅ Paid' : '⏳ Pending'}</div>
      </div>
    </div>

    <div class="modal-section-title">Update Status</div>
    <div class="status-selector-group">${statusBtns}</div>

    <div class="modal-section-title">Items</div>
    <div class="modal-items-list">${itemsHtml}</div>

    ${order.notes ? `
    <div class="modal-section-title">Special Instructions</div>
    <div class="modal-notes">${escHtml(order.notes)}</div>` : ''}

    <div class="modal-footer">
      <div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:2px;">Total Amount</div>
        <div class="modal-total">₹${order.total.toFixed(2)}</div>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn-danger" onclick="deleteOrder('${orderId}')">Delete</button>
        <button class="mark-paid-btn" id="modal-mark-paid-btn"
          onclick="markOrderPaid('${orderId}')"
          ${order.paid ? 'disabled' : ''}>
          ${order.paid ? '✓ Paid' : 'Mark as Paid'}
        </button>
      </div>
    </div>
  `;

  document.getElementById('modal-backdrop').classList.add('open');
  document.getElementById('order-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
  document.getElementById('order-modal').classList.remove('open');
  currentModalOrderId = null;
}

function updateOrderStatus(orderId, newStatus) {
  const order = ordersData.find(o => o.id === orderId);
  if (!order) return;
  order.status = newStatus;
  saveData();
  showToast(`Status updated to ${newStatus}`, 'success');

  // Update buttons in modal
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.classList.remove('selected');
    if (btn.textContent === newStatus) btn.classList.add('selected');
  });

  // Auto-mark paid on delivery
  if (newStatus === 'Delivered' && !order.paid) {
    // Don't auto-mark, just notify
    showToast(`Order delivered! Remember to mark as paid.`, 'info');
  }

  renderDashboard();
  renderOrdersTable(ordersData);
}

function markOrderPaid(orderId) {
  const order = ordersData.find(o => o.id === orderId);
  if (!order || order.paid) return;
  order.paid = true;
  saveData();
  showToast(`Payment recorded for ${orderId}`, 'success');

  const statusEl = document.getElementById('modal-payment-status');
  if (statusEl) statusEl.textContent = '✅ Paid';
  const btn = document.getElementById('modal-mark-paid-btn');
  if (btn) { btn.disabled = true; btn.textContent = '✓ Paid'; }

  renderDashboard();
  renderOrdersTable(ordersData);
}

function deleteOrder(orderId) {
  if (!confirm(`Delete order ${orderId}? This cannot be undone.`)) return;
  ordersData = ordersData.filter(o => o.id !== orderId);
  saveData();
  closeModal();
  showToast(`Order ${orderId} deleted.`, 'info');
  renderDashboard();
  renderOrdersTable(ordersData);
}

// =============================================
//  BILLING
// =============================================
function searchBilling() {
  const q = (document.getElementById('billing-search')?.value || '').toLowerCase().trim();
  const list = document.getElementById('billing-results-list');

  let results = ordersData;
  if (q) {
    results = ordersData.filter(o =>
      o.id.toLowerCase().includes(q) ||
      o.customer.name.toLowerCase().includes(q) ||
      o.customer.phone.includes(q)
    );
  } else {
    results = ordersData.slice(0, 10);
  }

  if (results.length === 0) {
    list.innerHTML = `<div class="empty-state small"><div class="empty-icon">🔍</div><p>No orders found.</p></div>`;
    return;
  }

  list.innerHTML = results.map(o => `
    <div class="billing-result-item" id="bri-${o.id}" onclick="showInvoice('${o.id}')">
      <div class="billing-result-name">${escHtml(o.customer.name)}</div>
      <div class="billing-result-meta">
        <span class="badge badge-${o.status.toLowerCase()}" style="margin-right:6px">${o.status}</span>
        ${o.id} · ₹${o.total.toFixed(0)} · ${o.paid ? '✅ Paid' : '⏳ Pending'}
      </div>
    </div>
  `).join('');
}

function showInvoice(orderId) {
  const order = ordersData.find(o => o.id === orderId);
  if (!order) return;

  // Highlight selected
  document.querySelectorAll('.billing-result-item').forEach(el => el.classList.remove('selected'));
  const selEl = document.getElementById('bri-' + orderId);
  if (selEl) selEl.classList.add('selected');

  const itemsRows = order.items.map(item => `
    <tr>
      <td>${escHtml(item.name)}</td>
      <td>${item.service}</td>
      <td>${item.qty}</td>
      <td>₹${item.unitPrice.toFixed(2)}</td>
      <td style="text-align:right;color:var(--text-primary);font-weight:600">₹${item.lineTotal.toFixed(2)}</td>
    </tr>
  `).join('');

  const createdDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day:'2-digit', month:'long', year:'numeric'
  });

  document.getElementById('invoice-placeholder').style.display = 'none';
  const content = document.getElementById('invoice-content');
  content.style.display = 'block';

  content.innerHTML = `
    <div class="invoice-header">
      <div class="invoice-brand">
        <div class="brand-name">FreshPress</div>
        <div class="brand-sub">Dry Cleaning Co. · GST Registered</div>
      </div>
      <div class="invoice-meta">
        <div class="invoice-id">${order.id}</div>
        <div class="invoice-date">Invoice Date: ${createdDate}</div>
      </div>
    </div>

    <div class="invoice-section-title">Customer Details</div>
    <div class="invoice-customer-grid">
      <div><div class="ic-label">Name</div><div class="ic-value">${escHtml(order.customer.name)}</div></div>
      <div><div class="ic-label">Phone</div><div class="ic-value">${escHtml(order.customer.phone)}</div></div>
      <div><div class="ic-label">Drop-off</div><div class="ic-value">${formatDate(order.dropDate)}</div></div>
      <div><div class="ic-label">Pickup</div><div class="ic-value">${formatDate(order.pickupDate)}</div></div>
      ${order.customer.email ? `<div style="grid-column:1/-1"><div class="ic-label">Email</div><div class="ic-value">${escHtml(order.customer.email)}</div></div>` : ''}
    </div>

    <div class="invoice-section-title">Services</div>
    <table class="invoice-items-table">
      <thead>
        <tr>
          <th>Item</th>
          <th>Service</th>
          <th>Qty</th>
          <th>Unit Price</th>
          <th style="text-align:right">Amount</th>
        </tr>
      </thead>
      <tbody>${itemsRows}</tbody>
    </table>

    <div class="invoice-totals">
      <div class="inv-total-row">
        <span>Subtotal</span>
        <span>₹${order.subtotal.toFixed(2)}</span>
      </div>
      <div class="inv-total-row">
        <span>GST (18%)</span>
        <span>₹${order.gst.toFixed(2)}</span>
      </div>
      <div class="inv-total-row grand">
        <span>Total</span>
        <span>₹${order.total.toFixed(2)}</span>
      </div>
    </div>

    ${order.notes ? `<div style="margin-top:16px;padding:12px;background:var(--bg-input);border-radius:var(--radius-sm);font-size:13px;color:var(--text-secondary)">
      <strong style="color:var(--text-primary)">Note:</strong> ${escHtml(order.notes)}
    </div>` : ''}

    <div class="invoice-footer">
      <div class="invoice-status-wrap">
        <span class="invoice-status-label">Status:</span>
        <span class="badge badge-${order.status.toLowerCase()}">${order.status}</span>
        <span style="margin-left:8px;font-size:13px;color:${order.paid ? 'var(--accent-green)' : 'var(--accent-amber)'}">
          ${order.paid ? '✅ Paid' : '⏳ Payment Pending'}
        </span>
      </div>
      <button class="mark-paid-btn" id="invoice-paid-btn"
        onclick="markOrderPaid('${order.id}'); showInvoice('${order.id}')"
        ${order.paid ? 'disabled' : ''}>
        ${order.paid ? '✓ Paid' : 'Mark as Paid'}
      </button>
    </div>
  `;
}

// =============================================
//  UTILS
// =============================================
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let toastTimer = null;
function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast ' + type;
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

// Close modal with Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});
