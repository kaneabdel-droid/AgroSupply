/* ═══════════════════════════════════════════════════════════════
   AgroSupply — Client & Services Supabase / PostgreSQL
   Architecture Full-Stack hybride avec fallback LocalDB
   ═══════════════════════════════════════════════════════════════ */

(function (window) {
    'use strict';

    // ─── 1. Configuration Supabase ───
    const DEFAULT_CONFIG = {
        supabaseUrl: localStorage.getItem('AGRO_SUPABASE_URL') || 'https://yzkshvvggurhunonjpch.supabase.co',
        supabaseAnonKey: localStorage.getItem('AGRO_SUPABASE_ANON_KEY') || 'sb_publishable_qZSFwUnrs30e-DbLHRguPg_-82GRlw-'
    };

    let supabaseClient = null;

    // Initialisation du client Supabase officiel si les clés sont fournies et la bibliothèque présente
    function initSupabase() {
        if (window.supabase && DEFAULT_CONFIG.supabaseUrl && DEFAULT_CONFIG.supabaseAnonKey &&
            DEFAULT_CONFIG.supabaseUrl !== 'https://votre-projet.supabase.co') {
            try {
                supabaseClient = window.supabase.createClient(DEFAULT_CONFIG.supabaseUrl, DEFAULT_CONFIG.supabaseAnonKey);
                console.log('✅ Connecté à Supabase avec succès !');
                return true;
            } catch (err) {
                console.warn('⚠️ Erreur initialisation Supabase, utilisation du stockage local.', err);
            }
        }
        return false;
    }

    // ─── 2. Base de données locale de secours (Mock / LocalStorage) ───
    // Permet un fonctionnement immédiat, fluide et réactif même sans clé API immédiate
    const STORAGE_KEYS = {
        USERS: 'agro_users',
        SESSION: 'agro_session',
        CATEGORIES: 'agro_categories',
        PRODUCTS: 'agro_products',
        CLIENTS: 'agro_clients',
        SUPPLIERS: 'agro_suppliers',
        PURCHASES: 'agro_purchases',
        ORDERS: 'agro_orders',
        INVOICES: 'agro_invoices',
        PAYMENTS: 'agro_payments',
        DELIVERIES: 'agro_deliveries'
    };

    const INITIAL_DATA = {
        users: [
            { id: 'usr-admin-1', email: 'admin@agrosupply.com', password: 'admin', full_name: 'Administrateur Principal', role: 'admin', phone: '+223 70 00 00 00' },
            { id: 'usr-comm-1', email: 'commercial@agrosupply.com', password: 'demo', full_name: 'Cheick Oumar', role: 'commercial', phone: '+223 76 55 44 33' },
            { id: 'usr-client-1', email: 'client@ferme.com', password: 'demo', full_name: 'Mamadou Diallo', role: 'client', phone: '+223 70 12 34 56' }
        ],
        categories: [
            { id: 'cat-1', name: 'Engrais', slug: 'engrais', description: 'Engrais minéraux, NPK et organiques pour enrichir les sols', icon: '🌱' },
            { id: 'cat-2', name: 'Semences', slug: 'semences', description: 'Semences certifiées à haut rendement pour maïs, riz et maraîchage', icon: '🌾' },
            { id: 'cat-3', name: 'Phytosanitaire', slug: 'phytosanitaire', description: 'Herbicides, fongicides et insecticides pour la protection des cultures', icon: '🛡️' }
        ],
        products: [
            { id: 'prod-1', category_id: 'cat-1', name: 'Engrais NPK 15-15-15', slug: 'engrais-npk-15-15-15', description: 'Formule équilibrée pour la fertilisation de fond de toutes cultures (maïs, coton, riz, légumes). Sac de 50 kg.', price: 22500, cost_price: 18000, stock_quantity: 142, min_stock_alert: 20, unit: 'sac 50kg', image_url: 'product-npk-fertilizer.jpg', is_active: true },
            { id: 'prod-2', category_id: 'cat-1', name: 'Engrais Organique Composté', slug: 'engrais-organique-composte', description: 'Fertilisant 100 % naturel enrichi en matière organique. Améliore la structure du sol durablement. Sac de 25 kg.', price: 12000, cost_price: 8500, stock_quantity: 78, min_stock_alert: 15, unit: 'sac 25kg', image_url: 'product-organic-fertilizer.jpg', is_active: true },
            { id: 'prod-3', category_id: 'cat-2', name: 'Semences de Maïs Hybride F1', slug: 'semences-mais-hybride-f1', description: 'Variété à haut rendement adaptée aux climats sahéliens et tropicaux. Résistante à la sécheresse. Sac de 10 kg.', price: 18500, cost_price: 13500, stock_quantity: 195, min_stock_alert: 25, unit: 'sac 10kg', image_url: 'product-corn-seeds.jpg', is_active: true },
            { id: 'prod-4', category_id: 'cat-2', name: 'Semences de Riz Certifiées Gambiaka', slug: 'semences-riz-gambiaka', description: 'Excellente qualité de grain, cycle court (110-120 jours), haute productivité. Sac de 25 kg.', price: 25000, cost_price: 19000, stock_quantity: 94, min_stock_alert: 15, unit: 'sac 25kg', image_url: 'product-rice-seeds.jpg', is_active: true },
            { id: 'prod-5', category_id: 'cat-3', name: 'Herbicide Sélectif Total', slug: 'herbicide-selectif-total', description: 'Action rapide contre les adventices annuelles et vivaces avant semis ou repiquage. Bidon de 5 Litres.', price: 15000, cost_price: 11000, stock_quantity: 58, min_stock_alert: 10, unit: 'bidon 5L', image_url: 'product-herbicide.jpg', is_active: true }
        ],
        clients: [
            { id: 'cli-1', name: 'Mamadou Diallo', phone: '+223 70 12 34 56', email: 'm.diallo@fermeyeleen.com', city: 'Sikasso', address: 'Ferme Yeleen, Route de Koutiala', credit_limit: 500000, notes: 'Grand producteur de maïs' },
            { id: 'cli-2', name: 'Aminata Koné', phone: '+223 65 98 76 54', email: 'a.kone@agrobusiness.ml', city: 'Bamako', address: 'Quartier Bagadadji, Rue 45', credit_limit: 300000, notes: 'Coopérative maraîchère' },
            { id: 'cli-3', name: 'Ousmane Traoré', phone: '+223 77 33 44 55', email: 'o.traore@coop-segou.org', city: 'Ségou', address: 'Coopérative Rizière du Moyen Bani', credit_limit: 1000000, notes: 'Commandes groupées de riz' }
        ],
        suppliers: [
            { id: 'sup-1', name: 'AgroChimie West Africa', contact_name: 'Ibrahim Cissé', phone: '+223 76 11 22 33', email: 'contact@agrochimie-wa.com', address: 'Zone Industrielle Sotuba', city: 'Bamako' },
            { id: 'sup-2', name: 'Semences du Sahel SARL', contact_name: 'Fatoumata Keita', phone: '+223 66 44 55 66', email: 'commercial@sahelseeds.com', address: 'Route de Niono', city: 'Ségou' }
        ],
        purchases: [
            { id: 'pur-1', supplier_id: 'sup-1', reference: 'ACH-2026-001', total_amount: 1800000, status: 'received', purchase_date: '2026-08-10', notes: 'Approvisionnement NPK', items: [{ product_id: 'prod-1', quantity: 100, unit_cost: 18000, total_cost: 1800000 }] },
            { id: 'pur-2', supplier_id: 'sup-2', reference: 'ACH-2026-002', total_amount: 675000, status: 'received', purchase_date: '2026-08-15', notes: 'Réception semences maïs', items: [{ product_id: 'prod-3', quantity: 50, unit_cost: 13500, total_cost: 675000 }] }
        ],
        orders: [],
        invoices: [],
        payments: [],
        deliveries: []
    };

    // Initialisation du storage local au besoin
    function getStore(key, defaultVal = []) {
        try {
            const data = localStorage.getItem(key);
            if (!data) {
                localStorage.setItem(key, JSON.stringify(defaultVal));
                return defaultVal;
            }
            return JSON.parse(data);
        } catch (e) {
            return defaultVal;
        }
    }

    function setStore(key, val) {
        localStorage.setItem(key, JSON.stringify(val));
    }

    function ensureLocalDB() {
        if (!localStorage.getItem(STORAGE_KEYS.USERS)) setStore(STORAGE_KEYS.USERS, INITIAL_DATA.users);
        if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) setStore(STORAGE_KEYS.CATEGORIES, INITIAL_DATA.categories);
        if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) setStore(STORAGE_KEYS.PRODUCTS, INITIAL_DATA.products);
        if (!localStorage.getItem(STORAGE_KEYS.CLIENTS)) setStore(STORAGE_KEYS.CLIENTS, INITIAL_DATA.clients);
        if (!localStorage.getItem(STORAGE_KEYS.SUPPLIERS)) setStore(STORAGE_KEYS.SUPPLIERS, INITIAL_DATA.suppliers);
        if (!localStorage.getItem(STORAGE_KEYS.PURCHASES)) setStore(STORAGE_KEYS.PURCHASES, INITIAL_DATA.purchases);
        if (!localStorage.getItem(STORAGE_KEYS.ORDERS)) setStore(STORAGE_KEYS.ORDERS, INITIAL_DATA.orders);
        if (!localStorage.getItem(STORAGE_KEYS.INVOICES)) setStore(STORAGE_KEYS.INVOICES, INITIAL_DATA.invoices);
        if (!localStorage.getItem(STORAGE_KEYS.PAYMENTS)) setStore(STORAGE_KEYS.PAYMENTS, INITIAL_DATA.payments);
        if (!localStorage.getItem(STORAGE_KEYS.DELIVERIES)) setStore(STORAGE_KEYS.DELIVERIES, INITIAL_DATA.deliveries);
    }

    ensureLocalDB();
    initSupabase();

    // ─── 3. Services Complets (AgroDB) ───
    const AgroDB = {
        // Configuration Supabase
        config: {
            get: () => ({ ...DEFAULT_CONFIG }),
            set: (url, anonKey) => {
                DEFAULT_CONFIG.supabaseUrl = url;
                DEFAULT_CONFIG.supabaseAnonKey = anonKey;
                localStorage.setItem('AGRO_SUPABASE_URL', url);
                localStorage.setItem('AGRO_SUPABASE_ANON_KEY', anonKey);
                return initSupabase();
            },
            isSupabaseActive: () => !!supabaseClient
        },

        // ─── AUTHENTIFICATION ───
        auth: {
            async signUp(email, password, fullName, phone, role = 'client') {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.auth.signUp({
                        email,
                        password,
                        options: { data: { full_name: fullName, phone, role } }
                    });
                    if (error) throw error;
                    return data.user;
                } else {
                    const users = getStore(STORAGE_KEYS.USERS);
                    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
                        throw new Error('Un compte existe déjà avec cette adresse email.');
                    }
                    const newUser = {
                        id: 'usr-' + Date.now(),
                        email,
                        password,
                        full_name: fullName,
                        phone,
                        role,
                        created_at: new Date().toISOString()
                    };
                    users.push(newUser);
                    setStore(STORAGE_KEYS.USERS, users);
                    this.setSession(newUser);
                    return newUser;
                }
            },

            async signIn(email, password) {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
                    if (error) throw error;
                    // Récupère profil
                    const { data: profile } = await supabaseClient.from('profiles').select('*').eq('id', data.user.id).single();
                    const userObj = { ...data.user, ...profile };
                    this.setSession(userObj);
                    return userObj;
                } else {
                    const users = getStore(STORAGE_KEYS.USERS);
                    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
                    if (!user) {
                        throw new Error('Identifiants incorrects. Vérifiez votre email et mot de passe.');
                    }
                    this.setSession(user);
                    return user;
                }
            },

            async signOut() {
                if (supabaseClient) {
                    await supabaseClient.auth.signOut();
                }
                localStorage.removeItem(STORAGE_KEYS.SESSION);
                window.dispatchEvent(new CustomEvent('agro_auth_change', { detail: null }));
            },

            getCurrentUser() {
                try {
                    const s = localStorage.getItem(STORAGE_KEYS.SESSION);
                    return s ? JSON.parse(s) : null;
                } catch (e) {
                    return null;
                }
            },

            setSession(user) {
                const sessionUser = {
                    id: user.id,
                    email: user.email,
                    full_name: user.full_name || user.email,
                    phone: user.phone || '',
                    role: user.role || 'client'
                };
                localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(sessionUser));
                window.dispatchEvent(new CustomEvent('agro_auth_change', { detail: sessionUser }));
            }
        },

        // ─── PRODUITS & CATÉGORIES ───
        products: {
            async getAll() {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.from('products').select('*, categories(*)').order('created_at', { ascending: true });
                    if (!error && data && data.length) return data;
                }
                return getStore(STORAGE_KEYS.PRODUCTS);
            },

            async getById(id) {
                const all = await this.getAll();
                return all.find(p => p.id === id);
            },

            async create(product) {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.from('products').insert([product]).select().single();
                    if (!error && data) return data;
                }
                const products = getStore(STORAGE_KEYS.PRODUCTS);
                const newProd = {
                    ...product,
                    id: 'prod-' + Date.now(),
                    created_at: new Date().toISOString(),
                    is_active: product.is_active !== undefined ? product.is_active : true
                };
                products.push(newProd);
                setStore(STORAGE_KEYS.PRODUCTS, products);
                return newProd;
            },

            async update(id, updates) {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.from('products').update(updates).eq('id', id).select().single();
                    if (!error && data) return data;
                }
                const products = getStore(STORAGE_KEYS.PRODUCTS);
                const idx = products.findIndex(p => p.id === id);
                if (idx !== -1) {
                    products[idx] = { ...products[idx], ...updates, updated_at: new Date().toISOString() };
                    setStore(STORAGE_KEYS.PRODUCTS, products);
                    return products[idx];
                }
                throw new Error('Produit introuvable');
            },

            async delete(id) {
                if (supabaseClient) {
                    await supabaseClient.from('products').delete().eq('id', id);
                }
                const products = getStore(STORAGE_KEYS.PRODUCTS).filter(p => p.id !== id);
                setStore(STORAGE_KEYS.PRODUCTS, products);
                return true;
            },

            async updateStock(productId, delta) {
                const products = getStore(STORAGE_KEYS.PRODUCTS);
                const p = products.find(prod => prod.id === productId);
                if (p) {
                    p.stock_quantity = Math.max(0, (p.stock_quantity || 0) + delta);
                    setStore(STORAGE_KEYS.PRODUCTS, products);
                    if (supabaseClient) {
                        await supabaseClient.from('products').update({ stock_quantity: p.stock_quantity }).eq('id', productId);
                    }
                }
            }
        },

        categories: {
            async getAll() {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.from('categories').select('*');
                    if (!error && data && data.length) return data;
                }
                return getStore(STORAGE_KEYS.CATEGORIES);
            }
        },

        // ─── CLIENTS ───
        clients: {
            async getAll() {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.from('clients').select('*').order('created_at', { ascending: false });
                    if (!error && data) return data;
                }
                return getStore(STORAGE_KEYS.CLIENTS);
            },

            async findOrCreate(clientData) {
                const clients = getStore(STORAGE_KEYS.CLIENTS);
                let existing = clients.find(c => (clientData.phone && c.phone === clientData.phone) || (clientData.email && c.email === clientData.email));
                if (existing) {
                    // Met à jour les infos si fournies
                    Object.assign(existing, clientData);
                    setStore(STORAGE_KEYS.CLIENTS, clients);
                    return existing;
                }
                const newClient = {
                    id: 'cli-' + Date.now(),
                    name: clientData.name,
                    phone: clientData.phone,
                    email: clientData.email || '',
                    city: clientData.city || 'Non spécifié',
                    address: clientData.address || '',
                    credit_limit: clientData.credit_limit || 0,
                    notes: clientData.notes || '',
                    created_at: new Date().toISOString()
                };
                clients.push(newClient);
                setStore(STORAGE_KEYS.CLIENTS, clients);

                if (supabaseClient) {
                    try {
                        const { data } = await supabaseClient.from('clients').insert([newClient]).select().single();
                        if (data) return data;
                    } catch (e) {
                        console.warn(e);
                    }
                }
                return newClient;
            },

            async create(client) {
                return this.findOrCreate(client);
            },

            async update(id, updates) {
                const clients = getStore(STORAGE_KEYS.CLIENTS);
                const idx = clients.findIndex(c => c.id === id);
                if (idx !== -1) {
                    clients[idx] = { ...clients[idx], ...updates, updated_at: new Date().toISOString() };
                    setStore(STORAGE_KEYS.CLIENTS, clients);
                    if (supabaseClient) {
                        await supabaseClient.from('clients').update(updates).eq('id', id);
                    }
                    return clients[idx];
                }
                throw new Error('Client introuvable');
            }
        },

        // ─── COMMANDES (Paniers validés) ───
        orders: {
            async getAll() {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.from('orders').select('*, order_items(*)').order('created_at', { ascending: false });
                    if (!error && data) return data;
                }
                return getStore(STORAGE_KEYS.ORDERS);
            },

            async create(orderData, items) {
                const orders = getStore(STORAGE_KEYS.ORDERS);
                const orderNum = 'CMD-' + new Date().getFullYear() + '-' + String(orders.length + 1).padStart(4, '0');

                const newOrder = {
                    id: 'ord-' + Date.now(),
                    order_number: orderNum,
                    ...orderData,
                    items: items,
                    order_status: orderData.order_status || 'confirmed',
                    payment_status: orderData.payment_status || (orderData.payment_method === 'mobile-money' ? 'paid' : 'unpaid'),
                    created_at: new Date().toISOString()
                };

                orders.unshift(newOrder);
                setStore(STORAGE_KEYS.ORDERS, orders);

                // Décrémente les stocks
                for (const item of items) {
                    if (item.product_id) {
                        await AgroDB.products.updateStock(item.product_id, -item.quantity);
                    }
                }

                if (supabaseClient) {
                    try {
                        const { data: ord } = await supabaseClient.from('orders').insert([newOrder]).select().single();
                        if (ord) {
                            const dbItems = items.map(i => ({
                                order_id: ord.id,
                                product_id: i.product_id,
                                product_name: i.name,
                                unit_price: i.price,
                                quantity: i.quantity
                            }));
                            await supabaseClient.from('order_items').insert(dbItems);
                        }
                    } catch (e) {
                        console.warn('Erreur synchro commande Supabase:', e);
                    }
                }

                return newOrder;
            }
        },

        // ─── FACTURES & VENTES PAR PANIER ───
        invoices: {
            async getAll() {
                if (supabaseClient) {
                    const { data, error } = await supabaseClient.from('invoices').select('*, invoice_items(*), clients(*)').order('created_at', { ascending: false });
                    if (!error && data) return data;
                }
                return getStore(STORAGE_KEYS.INVOICES);
            },

            async getById(id) {
                const list = await this.getAll();
                return list.find(inv => inv.id === id);
            },

            async generateInvoiceNumber() {
                const invoices = getStore(STORAGE_KEYS.INVOICES);
                const year = new Date().getFullYear();
                const count = invoices.length + 1;
                return `FAC-${year}-${String(count).padStart(4, '0')}`;
            },

            async createFromCart(clientInfo, cartItems, options = {}) {
                // 1. Enregistre ou récupère le client
                const client = await AgroDB.clients.findOrCreate(clientInfo);

                // 2. Calcule les totaux
                let subtotal = 0;
                const items = cartItems.map(item => {
                    const lineTotal = (item.price || 0) * (item.quantity || 1);
                    subtotal += lineTotal;
                    return {
                        id: 'item-' + Math.random().toString(36).substr(2, 9),
                        product_id: item.id || item.product_id,
                        description: item.name || item.description,
                        unit: item.unit || 'unité',
                        quantity: item.quantity,
                        unit_price: item.price,
                        total_price: lineTotal
                    };
                });

                const discount = Number(options.discount || 0);
                const taxRate = Number(options.taxRate || 0);
                const taxAmount = Math.round((subtotal - discount) * (taxRate / 100));
                const totalAmount = Math.max(0, subtotal - discount + taxAmount);
                const paidAmount = options.isPaid ? totalAmount : Number(options.paidAmount || 0);
                const invoiceNumber = await this.generateInvoiceNumber();

                const newInvoice = {
                    id: 'inv-' + Date.now(),
                    invoice_number: invoiceNumber,
                    client_id: client.id,
                    client_name: client.name,
                    client_phone: client.phone,
                    client_city: client.city,
                    client_address: client.address || '',
                    invoice_date: new Date().toISOString().split('T')[0],
                    due_date: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
                    subtotal,
                    discount_amount: discount,
                    tax_rate: taxRate,
                    tax_amount: taxAmount,
                    total_amount: totalAmount,
                    paid_amount: paidAmount,
                    payment_method: options.paymentMethod || 'mobile_money',
                    status: paidAmount >= totalAmount ? 'paid' : (paidAmount > 0 ? 'partially_paid' : 'issued'),
                    notes: options.notes || 'Facturation panier AgroSupply. Merci pour votre confiance !',
                    items,
                    created_at: new Date().toISOString()
                };

                const invoices = getStore(STORAGE_KEYS.INVOICES);
                invoices.unshift(newInvoice);
                setStore(STORAGE_KEYS.INVOICES, invoices);

                // Crée également l'enregistrement de paiement si payé
                if (paidAmount > 0) {
                    await AgroDB.payments.create({
                        invoice_id: newInvoice.id,
                        client_id: client.id,
                        client_name: client.name,
                        amount: paidAmount,
                        payment_method: options.paymentMethod || 'mobile_money',
                        reference: 'PAY-' + invoiceNumber,
                        status: 'completed',
                        notes: 'Règlement facture ' + invoiceNumber
                    });
                }

                // Crée automatiquement la livraison associée
                await AgroDB.deliveries.create({
                    invoice_id: newInvoice.id,
                    client_id: client.id,
                    client_name: client.name,
                    client_phone: client.phone,
                    destination_city: client.city,
                    destination_address: client.address || '',
                    delivery_status: 'pending',
                    tracking_number: 'LIV-' + invoiceNumber
                });

                if (supabaseClient) {
                    try {
                        const { data: dbInv } = await supabaseClient.from('invoices').insert([{
                            invoice_number: newInvoice.invoice_number,
                            client_id: client.id,
                            subtotal,
                            tax_rate: taxRate,
                            tax_amount: taxAmount,
                            discount_amount: discount,
                            total_amount: totalAmount,
                            paid_amount: paidAmount,
                            status: newInvoice.status,
                            notes: newInvoice.notes
                        }]).select().single();

                        if (dbInv) {
                            const dbItems = items.map(i => ({
                                invoice_id: dbInv.id,
                                product_id: i.product_id,
                                description: i.description,
                                quantity: i.quantity,
                                unit_price: i.unit_price
                            }));
                            await supabaseClient.from('invoice_items').insert(dbItems);
                        }
                    } catch (e) {
                        console.warn('Erreur synchro facture Supabase:', e);
                    }
                }

                return newInvoice;
            },

            async update(id, updates) {
                const invoices = getStore(STORAGE_KEYS.INVOICES);
                const idx = invoices.findIndex(i => i.id === id);
                if (idx === -1) throw new Error('Facture introuvable');

                // Recalcul des totaux si les items ont été modifiés
                if (updates.items) {
                    let subtotal = 0;
                    updates.items.forEach(item => {
                        item.total_price = Number(item.quantity) * Number(item.unit_price);
                        subtotal += item.total_price;
                    });
                    const discount = Number(updates.discount_amount !== undefined ? updates.discount_amount : invoices[idx].discount_amount || 0);
                    const taxRate = Number(updates.tax_rate !== undefined ? updates.tax_rate : invoices[idx].tax_rate || 0);
                    const taxAmount = Math.round((subtotal - discount) * (taxRate / 100));
                    const totalAmount = Math.max(0, subtotal - discount + taxAmount);

                    updates.subtotal = subtotal;
                    updates.tax_amount = taxAmount;
                    updates.total_amount = totalAmount;

                    const paidAmount = Number(updates.paid_amount !== undefined ? updates.paid_amount : invoices[idx].paid_amount || 0);
                    updates.status = paidAmount >= totalAmount ? 'paid' : (paidAmount > 0 ? 'partially_paid' : updates.status || 'issued');
                }

                invoices[idx] = { ...invoices[idx], ...updates, updated_at: new Date().toISOString() };
                setStore(STORAGE_KEYS.INVOICES, invoices);

                if (supabaseClient) {
                    try {
                        await supabaseClient.from('invoices').update(updates).eq('id', id);
                    } catch (e) {
                        console.warn(e);
                    }
                }

                return invoices[idx];
            },

            async delete(id) {
                const invoices = getStore(STORAGE_KEYS.INVOICES).filter(i => i.id !== id);
                setStore(STORAGE_KEYS.INVOICES, invoices);
                if (supabaseClient) {
                    await supabaseClient.from('invoices').delete().eq('id', id);
                }
                return true;
            }
        },

        // ─── PAIEMENTS ───
        payments: {
            async getAll() {
                if (supabaseClient) {
                    const { data } = await supabaseClient.from('payments').select('*').order('created_at', { ascending: false });
                    if (data) return data;
                }
                return getStore(STORAGE_KEYS.PAYMENTS);
            },

            async create(payment) {
                const payments = getStore(STORAGE_KEYS.PAYMENTS);
                const newPay = {
                    id: 'pay-' + Date.now(),
                    ...payment,
                    payment_date: new Date().toISOString(),
                    created_at: new Date().toISOString()
                };
                payments.unshift(newPay);
                setStore(STORAGE_KEYS.PAYMENTS, payments);

                if (supabaseClient) {
                    try {
                        await supabaseClient.from('payments').insert([newPay]);
                    } catch (e) {
                        console.warn(e);
                    }
                }
                return newPay;
            }
        },

        // ─── LIVRAISONS ───
        deliveries: {
            async getAll() {
                if (supabaseClient) {
                    const { data } = await supabaseClient.from('deliveries').select('*').order('created_at', { ascending: false });
                    if (data) return data;
                }
                return getStore(STORAGE_KEYS.DELIVERIES);
            },

            async create(delivery) {
                const deliveries = getStore(STORAGE_KEYS.DELIVERIES);
                const newDel = {
                    id: 'del-' + Date.now(),
                    ...delivery,
                    created_at: new Date().toISOString()
                };
                deliveries.unshift(newDel);
                setStore(STORAGE_KEYS.DELIVERIES, deliveries);
                return newDel;
            },

            async updateStatus(id, status, driverInfo = {}) {
                const deliveries = getStore(STORAGE_KEYS.DELIVERIES);
                const d = deliveries.find(del => del.id === id);
                if (d) {
                    d.delivery_status = status;
                    if (driverInfo.driver_name) d.driver_name = driverInfo.driver_name;
                    if (driverInfo.driver_phone) d.driver_phone = driverInfo.driver_phone;
                    if (status === 'delivered') d.delivered_at = new Date().toISOString();
                    setStore(STORAGE_KEYS.DELIVERIES, deliveries);
                    return d;
                }
                throw new Error('Livraison introuvable');
            }
        },

        // ─── FOURNISSEURS & ACHATS ───
        suppliers: {
            async getAll() {
                if (supabaseClient) {
                    const { data } = await supabaseClient.from('suppliers').select('*');
                    if (data) return data;
                }
                return getStore(STORAGE_KEYS.SUPPLIERS);
            },

            async create(supplier) {
                const suppliers = getStore(STORAGE_KEYS.SUPPLIERS);
                const newSup = {
                    id: 'sup-' + Date.now(),
                    ...supplier,
                    created_at: new Date().toISOString()
                };
                suppliers.push(newSup);
                setStore(STORAGE_KEYS.SUPPLIERS, suppliers);
                return newSup;
            }
        },

        purchases: {
            async getAll() {
                if (supabaseClient) {
                    const { data } = await supabaseClient.from('purchases').select('*, purchase_items(*), suppliers(*)').order('created_at', { ascending: false });
                    if (data) return data;
                }
                return getStore(STORAGE_KEYS.PURCHASES);
            },

            async create(purchase, items) {
                const purchases = getStore(STORAGE_KEYS.PURCHASES);
                const ref = 'ACH-' + new Date().getFullYear() + '-' + String(purchases.length + 1).padStart(3, '0');

                let totalAmount = 0;
                const formattedItems = items.map(item => {
                    const totalCost = Number(item.quantity) * Number(item.unit_cost);
                    totalAmount += totalCost;
                    return {
                        ...item,
                        total_cost: totalCost
                    };
                });

                const newPur = {
                    id: 'pur-' + Date.now(),
                    reference: ref,
                    supplier_id: purchase.supplier_id,
                    supplier_name: purchase.supplier_name,
                    total_amount: totalAmount,
                    status: purchase.status || 'received',
                    purchase_date: purchase.purchase_date || new Date().toISOString().split('T')[0],
                    notes: purchase.notes || '',
                    items: formattedItems,
                    created_at: new Date().toISOString()
                };

                purchases.unshift(newPur);
                setStore(STORAGE_KEYS.PURCHASES, purchases);

                // Incrémente les stocks
                if (newPur.status === 'received') {
                    for (const item of formattedItems) {
                        await AgroDB.products.updateStock(item.product_id, Number(item.quantity));
                    }
                }

                return newPur;
            }
        },

        // ─── TABLEAU DE BORD / STATISTIQUES ───
        dashboard: {
            async getStats() {
                const [invoices, orders, products, clients, purchases] = await Promise.all([
                    AgroDB.invoices.getAll(),
                    AgroDB.orders.getAll(),
                    AgroDB.products.getAll(),
                    AgroDB.clients.getAll(),
                    AgroDB.purchases.getAll()
                ]);

                const totalRevenue = invoices.reduce((acc, inv) => acc + (Number(inv.paid_amount) || Number(inv.total_amount) || 0), 0);
                const totalInvoiced = invoices.reduce((acc, inv) => acc + (Number(inv.total_amount) || 0), 0);
                const totalDue = invoices.filter(inv => inv.status !== 'paid').reduce((acc, inv) => acc + ((Number(inv.total_amount) || 0) - (Number(inv.paid_amount) || 0)), 0);
                const stockAlerts = products.filter(p => (p.stock_quantity || 0) <= (p.min_stock_alert || 10));

                return {
                    totalRevenue,
                    totalInvoiced,
                    totalDue,
                    totalOrders: orders.length,
                    totalInvoices: invoices.length,
                    totalClients: clients.length,
                    totalProducts: products.length,
                    stockAlertsCount: stockAlerts.length,
                    stockAlerts
                };
            }
        }
    };

    // Export global
    window.AgroDB = AgroDB;

})(window);
