/* ═══════════════════════════════════════════════════════════════
   AgroSupply — Script Tableau de Bord & Espace de Gestion ERP
   ═══════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', async () => {
    'use strict';

    function formatMoney(amount) {
        return new Intl.NumberFormat('fr-FR').format(amount || 0) + ' FCFA';
    }

    function formatDate(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    // ─── 1. Navigation & Vues ───
    const navItems = document.querySelectorAll('.dash-nav .nav-item');
    const views = document.querySelectorAll('.dash-view');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');

    const VIEW_META = {
        overview: { title: 'Vue d\'ensemble', subtitle: 'Suivi en temps réel de votre activité commerciale et facturation' },
        invoices: { title: 'Factures & Ventes', subtitle: 'Consultez, modifiez, imprimez et téléchargez vos factures par panier' },
        orders: { title: 'Commandes en ligne', subtitle: 'Paniers validés par les agriculteurs et clients' },
        clients: { title: 'Répertoire Clients', subtitle: 'Gestion des coordonnées, fermes et historiques de commande' },
        products: { title: 'Produits & Gestion des Stocks', subtitle: 'Catalogue d\'intrants, prix et niveaux de réapprovisionnement' },
        deliveries: { title: 'Expéditions & Livraisons', subtitle: 'Suivi logistique et assignation des transporteurs' },
        payments: { title: 'Encaissements & Règlements', subtitle: 'Historique des paiements Mobile Money, espèces et virements' },
        purchases: { title: 'Achats & Fournisseurs', subtitle: 'Entrées de stocks et facturation des fournisseurs' },
        settings: { title: 'Configuration Supabase', subtitle: 'Paramétrage et statut de synchronisation PostgreSQL' }
    };

    function switchView(viewName) {
        navItems.forEach(n => n.classList.toggle('active', n.dataset.view === viewName));
        views.forEach(v => v.classList.toggle('active', v.id === `view-${viewName}`));
        
        const meta = VIEW_META[viewName] || { title: 'Tableau de bord', subtitle: '' };
        pageTitle.textContent = meta.title;
        pageSubtitle.textContent = meta.subtitle;

        loadViewData(viewName);
    }

    navItems.forEach(item => {
        item.addEventListener('click', () => switchView(item.dataset.view));
    });

    document.querySelectorAll('.view-all-btn').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.target));
    });

    // Check hash on load
    if (window.location.hash) {
        const hashView = window.location.hash.replace('#', '');
        if (VIEW_META[hashView]) switchView(hashView);
    }

    // ─── 2. Profil & Déconnexion ───
    function updateSidebarUser() {
        const user = window.AgroDB.auth.getCurrentUser();
        const nameEl = document.getElementById('current-user-name');
        const roleEl = document.getElementById('current-user-role');
        if (user) {
            nameEl.textContent = user.full_name || user.email;
            roleEl.textContent = user.role.toUpperCase();
        } else {
            nameEl.textContent = 'Mode Démo / Admin';
            roleEl.textContent = 'Accès Direct';
        }
    }
    updateSidebarUser();

    document.getElementById('btn-logout').addEventListener('click', () => {
        window.AgroDB.auth.signOut();
        window.location.href = 'index.html';
    });

    // ─── 3. Chargement des données par Vue ───
    async function loadViewData(viewName) {
        try {
            switch (viewName) {
                case 'overview':
                    await renderOverview();
                    break;
                case 'invoices':
                    await renderInvoices();
                    break;
                case 'orders':
                    await renderOrders();
                    break;
                case 'clients':
                    await renderClients();
                    break;
                case 'products':
                    await renderProducts();
                    break;
                case 'deliveries':
                    await renderDeliveries();
                    break;
                case 'payments':
                    await renderPayments();
                    break;
                case 'purchases':
                    await renderPurchases();
                    break;
                case 'settings':
                    renderSettings();
                    break;
            }
        } catch (err) {
            console.error('Erreur chargement vue', viewName, err);
        }
    }

    // ─── VUE 1 : VUE D'ENSEMBLE ───
    async function renderOverview() {
        const stats = await window.AgroDB.dashboard.getStats();
        document.getElementById('kpi-revenue').textContent = formatMoney(stats.totalRevenue);
        document.getElementById('kpi-invoiced').textContent = formatMoney(stats.totalInvoiced);
        document.getElementById('kpi-due').textContent = formatMoney(stats.totalDue);
        document.getElementById('kpi-stock-alerts').textContent = stats.stockAlertsCount;
        document.getElementById('kpi-invoices-count').textContent = `${stats.totalInvoices} factures émises`;

        // Factures récentes
        const invoices = await window.AgroDB.invoices.getAll();
        const recentTbody = document.querySelector('#table-recent-invoices tbody');
        recentTbody.innerHTML = '';

        if (!invoices.length) {
            recentTbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Aucune facture enregistrée pour le moment.</td></tr>`;
        } else {
            invoices.slice(0, 5).forEach(inv => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${inv.invoice_number}</strong></td>
                    <td>${inv.client_name || (inv.clients && inv.clients.name) || 'Client'}</td>
                    <td>${formatDate(inv.invoice_date || inv.created_at)}</td>
                    <td><strong>${formatMoney(inv.total_amount)}</strong></td>
                    <td><span class="badge-status ${inv.status}">${inv.status === 'paid' ? 'Payée' : (inv.status === 'partially_paid' ? 'Partiel' : 'En attente')}</span></td>
                    <td><button class="btn-icon-action btn-view-inv" data-id="${inv.id}">📄 Facture</button></td>
                `;
                recentTbody.appendChild(tr);
            });
        }

        // Alertes stocks
        const alertsTbody = document.querySelector('#table-recent-stock-alerts tbody');
        alertsTbody.innerHTML = '';
        if (!stats.stockAlerts.length) {
            alertsTbody.innerHTML = `<tr><td colspan="4" class="text-center text-success">✅ Tous les stocks sont à des niveaux optimaux.</td></tr>`;
        } else {
            stats.stockAlerts.slice(0, 5).forEach(prod => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${prod.name}</strong></td>
                    <td><span class="text-danger font-weight-bold">${prod.stock_quantity} ${prod.unit || ''}</span></td>
                    <td>${prod.min_stock_alert} ${prod.unit || ''}</td>
                    <td><button class="btn-icon-action btn-restock" data-id="${prod.id}">+ Réapprovisionner</button></td>
                `;
                alertsTbody.appendChild(tr);
            });
        }
    }

    // ─── VUE 2 : FACTURES & VENTES ───
    async function renderInvoices() {
        const invoices = await window.AgroDB.invoices.getAll();
        const tbody = document.querySelector('#table-all-invoices tbody');
        const filterStatus = document.getElementById('filter-invoice-status').value;
        const searchQuery = document.getElementById('search-invoices').value.toLowerCase().trim();

        tbody.innerHTML = '';

        const filtered = invoices.filter(inv => {
            const matchStatus = !filterStatus || inv.status === filterStatus;
            const matchQuery = !searchQuery ||
                inv.invoice_number.toLowerCase().includes(searchQuery) ||
                (inv.client_name && inv.client_name.toLowerCase().includes(searchQuery)) ||
                (inv.client_phone && inv.client_phone.includes(searchQuery));
            return matchStatus && matchQuery;
        });

        if (!filtered.length) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">Aucune facture ne correspond aux critères.</td></tr>`;
            return;
        }

        filtered.forEach(inv => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${inv.invoice_number}</strong></td>
                <td><strong>${inv.client_name || (inv.clients && inv.clients.name) || 'Client'}</strong><br><small class="text-muted">${inv.client_phone || ''}</small></td>
                <td>${inv.client_city || '-'}</td>
                <td>${formatDate(inv.invoice_date || inv.created_at)}</td>
                <td><strong class="text-success">${formatMoney(inv.total_amount)}</strong></td>
                <td>${formatMoney(inv.paid_amount || 0)}</td>
                <td><span class="badge-status ${inv.status}">${inv.status === 'paid' ? 'Payée' : (inv.status === 'partially_paid' ? 'Partiel' : 'En attente')}</span></td>
                <td class="text-right">
                    <button class="btn-icon-action btn-view-inv" data-id="${inv.id}" title="Afficher et Imprimer">📄 Voir / Imprimer</button>
                    <button class="btn-icon-action btn-edit-inv" data-id="${inv.id}" title="Modifier la facture">✏️ Modifier</button>
                    <button class="btn-icon-action btn-pay-inv" data-id="${inv.id}" title="Enregistrer règlement">💳 Payer</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ─── VUE 3 : COMMANDES ───
    async function renderOrders() {
        const orders = await window.AgroDB.orders.getAll();
        const tbody = document.querySelector('#table-all-orders tbody');
        tbody.innerHTML = '';

        if (!orders.length) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">Aucune commande enregistrée.</td></tr>`;
            return;
        }

        orders.forEach(ord => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${ord.order_number}</strong></td>
                <td>${ord.shipping_name || 'Client'}</td>
                <td>${ord.shipping_phone || '-'}</td>
                <td>${ord.shipping_city || '-'}</td>
                <td><strong>${formatMoney(ord.total_amount)}</strong></td>
                <td><span class="badge-status ${ord.payment_status}">${ord.payment_status}</span></td>
                <td><span class="badge-status ${ord.order_status}">${ord.order_status}</span></td>
                <td>${formatDate(ord.created_at)}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ─── VUE 4 : CLIENTS ───
    async function renderClients() {
        const clients = await window.AgroDB.clients.getAll();
        const tbody = document.querySelector('#table-all-clients tbody');
        tbody.innerHTML = '';

        if (!clients.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Aucun client enregistré.</td></tr>`;
            return;
        }

        clients.forEach(c => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${c.name}</strong></td>
                <td>${c.phone || '-'}</td>
                <td>${c.email || '-'}</td>
                <td>${c.city || '-'}</td>
                <td>${c.address || '-'}</td>
                <td>${formatDate(c.created_at)}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ─── VUE 5 : PRODUITS & STOCKS ───
    async function renderProducts() {
        const products = await window.AgroDB.products.getAll();
        const tbody = document.querySelector('#table-all-products tbody');
        tbody.innerHTML = '';

        products.forEach(p => {
            const isLowStock = (p.stock_quantity || 0) <= (p.min_stock_alert || 10);
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><img src="${p.image_url || 'product-npk-fertilizer.jpg'}" alt="${p.name}" class="table-product-thumb"></td>
                <td><strong>${p.name}</strong><br><small class="text-muted">${p.description ? p.description.substring(0, 50) + '...' : ''}</small></td>
                <td><span class="dash-tag">${(p.categories && p.categories.name) || 'Intrant'}</span></td>
                <td><strong>${formatMoney(p.price)}</strong></td>
                <td>${formatMoney(p.cost_price || 0)}</td>
                <td><span class="${isLowStock ? 'text-danger font-weight-bold' : 'text-success font-weight-bold'}">${p.stock_quantity || 0}</span></td>
                <td>${p.unit || 'sac'}</td>
                <td>
                    <button class="btn-icon-action btn-quick-stock" data-id="${p.id}" data-stock="${p.stock_quantity}">📦 Ajuster Stock</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ─── VUE 6 : LIVRAISONS ───
    async function renderDeliveries() {
        const deliveries = await window.AgroDB.deliveries.getAll();
        const tbody = document.querySelector('#table-all-deliveries tbody');
        tbody.innerHTML = '';

        if (!deliveries.length) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">Aucune expédition en cours.</td></tr>`;
            return;
        }

        deliveries.forEach(d => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${d.tracking_number}</strong></td>
                <td>${d.client_name || 'Client'}</td>
                <td>${d.client_phone || '-'}</td>
                <td>${d.destination_city || '-'}</td>
                <td>${d.driver_name ? `${d.driver_name} (${d.driver_phone || ''})` : '<span class="text-muted">Non assigné</span>'}</td>
                <td><span class="badge-status ${d.delivery_status}">${d.delivery_status === 'delivered' ? 'Livré' : (d.delivery_status === 'in_transit' ? 'En route' : 'En attente')}</span></td>
                <td>
                    <button class="btn-icon-action btn-update-delivery" data-id="${d.id}">🚚 Statut</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ─── VUE 7 : PAIEMENTS ───
    async function renderPayments() {
        const payments = await window.AgroDB.payments.getAll();
        const tbody = document.querySelector('#table-all-payments tbody');
        tbody.innerHTML = '';

        if (!payments.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Aucun paiement enregistré.</td></tr>`;
            return;
        }

        payments.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${p.reference || p.id}</strong></td>
                <td>${p.client_name || 'Client'}</td>
                <td><strong class="text-success">${formatMoney(p.amount)}</strong></td>
                <td>${p.payment_method === 'mobile_money' ? '📱 Mobile Money' : (p.payment_method === 'cash' ? '💵 Espèces' : '🏦 Virement')}</td>
                <td>${formatDate(p.payment_date || p.created_at)}</td>
                <td><span class="badge-status ${p.status}">${p.status === 'completed' ? 'Validé' : 'En attente'}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ─── VUE 8 : ACHATS & FOURNISSEURS ───
    async function renderPurchases() {
        const purchases = await window.AgroDB.purchases.getAll();
        const tbody = document.querySelector('#table-all-purchases tbody');
        tbody.innerHTML = '';

        if (!purchases.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">Aucun achat fournisseur enregistré.</td></tr>`;
            return;
        }

        purchases.forEach(pur => {
            const itemCount = pur.items ? pur.items.length : 0;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${pur.reference}</strong></td>
                <td>${pur.supplier_name || (pur.suppliers && pur.suppliers.name) || 'Fournisseur'}</td>
                <td>${formatDate(pur.purchase_date)}</td>
                <td><strong class="text-success">${formatMoney(pur.total_amount)}</strong></td>
                <td>${itemCount} intrant(s)</td>
                <td><span class="badge-status ${pur.status}">${pur.status === 'received' ? 'Reçu & Stocké' : 'En cours'}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ─── VUE 9 : CONFIG SUPABASE ───
    function renderSettings() {
        const cfg = window.AgroDB.config.get();
        document.getElementById('cfg-supabase-url').value = cfg.supabaseUrl || '';
        document.getElementById('cfg-supabase-key').value = cfg.supabaseAnonKey || '';

        const badge = document.getElementById('supabase-status-badge');
        const text = document.getElementById('supabase-status-text');
        const dot = badge.querySelector('.status-dot');

        if (window.AgroDB.config.isSupabaseActive()) {
            dot.classList.add('active');
            text.innerHTML = '<strong>Connecté en temps réel à Supabase PostgreSQL</strong>';
            badge.style.borderColor = 'rgba(34, 197, 94, 0.4)';
        } else {
            dot.classList.remove('active');
            text.innerHTML = '<strong>Mode Base de données Locale / Fallback</strong> (Entrez vos clés pour synchroniser)';
            badge.style.borderColor = 'rgba(234, 179, 8, 0.4)';
        }
    }

    document.getElementById('form-supabase-config').addEventListener('submit', (e) => {
        e.preventDefault();
        const url = document.getElementById('cfg-supabase-url').value.trim();
        const key = document.getElementById('cfg-supabase-key').value.trim();

        const success = window.AgroDB.config.set(url, key);
        if (success) {
            alert('🎉 Connexion à Supabase établie avec succès !');
        } else {
            alert('⚙️ Paramètres enregistrés. La base locale reste active tant que la clé ou l\'URL n\'est pas finalisée.');
        }
        renderSettings();
    });

    // ─── 4. Événements Globaux & Actions Modales ───
    document.addEventListener('click', async (e) => {
        // Voir Facture
        if (e.target.closest('.btn-view-inv')) {
            const id = e.target.closest('.btn-view-inv').dataset.id;
            const invoice = await window.AgroDB.invoices.getById(id);
            if (invoice) window.InvoiceManager.openInvoiceModal(invoice, false);
        }

        // Modifier Facture
        if (e.target.closest('.btn-edit-inv')) {
            const id = e.target.closest('.btn-edit-inv').dataset.id;
            const invoice = await window.AgroDB.invoices.getById(id);
            if (invoice) window.InvoiceManager.openInvoiceModal(invoice, true);
        }

        // Enregistrer règlement facture
        if (e.target.closest('.btn-pay-inv')) {
            const id = e.target.closest('.btn-pay-inv').dataset.id;
            const invoice = await window.AgroDB.invoices.getById(id);
            if (invoice) {
                const restToPay = (invoice.total_amount || 0) - (invoice.paid_amount || 0);
                const amountStr = prompt(`Facture ${invoice.invoice_number}\nTotal : ${formatMoney(invoice.total_amount)}\nDéjà réglé : ${formatMoney(invoice.paid_amount || 0)}\n\nMontant de l'encaissement (FCFA) :`, restToPay > 0 ? restToPay : 0);
                if (amountStr) {
                    const amount = Number(amountStr);
                    if (amount > 0) {
                        const newPaid = (invoice.paid_amount || 0) + amount;
                        await window.AgroDB.invoices.update(id, { paid_amount: newPaid });
                        await window.AgroDB.payments.create({
                            invoice_id: invoice.id,
                            client_name: invoice.client_name,
                            amount: amount,
                            payment_method: 'mobile_money',
                            reference: 'ENC-' + Date.now().toString().slice(-6),
                            notes: 'Règlement pour facture ' + invoice.invoice_number
                        });
                        alert('Encaissement enregistré avec succès !');
                        renderInvoices();
                    }
                }
            }
        }

        // Ajuster Stock Produit
        if (e.target.closest('.btn-quick-stock')) {
            const btn = e.target.closest('.btn-quick-stock');
            const prodId = btn.dataset.id;
            const currentStock = Number(btn.dataset.stock);
            const deltaStr = prompt(`Ajustement du stock (Actuel : ${currentStock})\nEntrez la quantité à ajouter (ex: 20) ou à retirer (ex: -5) :`, '10');
            if (deltaStr) {
                const delta = Number(deltaStr);
                if (!isNaN(delta) && delta !== 0) {
                    await window.AgroDB.products.updateStock(prodId, delta);
                    alert('Stock mis à jour !');
                    renderProducts();
                }
            }
        }

        // Statut Livraison
        if (e.target.closest('.btn-update-delivery')) {
            const id = e.target.closest('.btn-update-delivery').dataset.id;
            const newStatus = prompt('Nouveau statut de livraison :\n1 - in_transit (En cours d\'acheminement)\n2 - delivered (Livré au client)\n3 - failed (Échec)\n\nTapez 1, 2 ou 3 :');
            const statusMap = { '1': 'in_transit', '2': 'delivered', '3': 'failed' };
            if (statusMap[newStatus]) {
                const driverName = prompt('Nom du chauffeur / transporteur (laisser vide si inchangé) :');
                await window.AgroDB.deliveries.updateStatus(id, statusMap[newStatus], { driver_name: driverName });
                alert('Statut de livraison mis à jour !');
                renderDeliveries();
            }
        }
    });

    // ─── 5. Création Rapide de Facture / Vente Manuelle ───
    async function openNewInvoiceDialog() {
        const products = await window.AgroDB.products.getAll();
        const clients = await window.AgroDB.clients.getAll();

        const clientName = prompt('Nom du client (ou laissez vide pour Mamadou Diallo) :', 'Mamadou Diallo') || 'Mamadou Diallo';
        const clientPhone = prompt('Téléphone du client :', '+223 70 12 34 56') || '+223 70 12 34 56';
        const clientCity = prompt('Ville / Région :', 'Sikasso') || 'Sikasso';

        // Sélection du produit
        const productList = products.map((p, i) => `${i + 1}. ${p.name} (${formatMoney(p.price)})`).join('\n');
        const choice = prompt(`Sélectionnez un produit à facturer :\n${productList}\n\nTapez le numéro (1-${products.length}) :`, '1');
        const selectedProd = products[Number(choice) - 1] || products[0];

        const qtyStr = prompt(`Quantité de [${selectedProd.name}] :`, '2') || '2';
        const qty = Math.max(1, Number(qtyStr));

        const isPaid = confirm('Cette facture est-elle déjà payée ? (OK = Oui / Annuler = Non)');

        const invoice = await window.AgroDB.invoices.createFromCart(
            { name: clientName, phone: clientPhone, city: clientCity },
            [{ id: selectedProd.id, name: selectedProd.name, price: selectedProd.price, quantity: qty }],
            { isPaid, paymentMethod: isPaid ? 'mobile-money' : 'delivery' }
        );

        alert(`Facture ${invoice.invoice_number} créée et enregistrée avec succès !`);
        window.InvoiceManager.openInvoiceModal(invoice, false);
        renderOverview();
    }

    document.getElementById('btn-quick-new-invoice').addEventListener('click', openNewInvoiceDialog);
    const btnCreateInvModal = document.getElementById('btn-create-invoice-modal');
    if (btnCreateInvModal) btnCreateInvModal.addEventListener('click', openNewInvoiceDialog);

    // Initial view render
    loadViewData('overview');

    // Rafraîchissement automatique lors de modifications
    window.addEventListener('agro_invoice_updated', () => {
        loadViewData('invoices');
        loadViewData('overview');
    });
});
