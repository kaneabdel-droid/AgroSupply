-- ═══════════════════════════════════════════════════════════════════════
-- AGROSUPPLY — SCHÉMA COMPLET BASE DE DONNÉES SUPABASE (POSTGRESQL)
-- Inclut : Authentification, RLS, Triggers de stock, Ventes, Facturation,
-- Commandes, Livraisons, Paiements, Achats, Fournisseurs et Clients.
-- ═══════════════════════════════════════════════════════════════════════

-- Active l'extension UUID si non disponible
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── 1. PROFILS UTILISATEURS (Lié à auth.users) ───
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'manager', 'commercial', 'client')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 2. CATÉGORIES DE PRODUITS ───
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 3. PRODUITS & INTRANTS ───
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    cost_price NUMERIC(12, 2) DEFAULT 0 CHECK (cost_price >= 0),
    stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    min_stock_alert INTEGER NOT NULL DEFAULT 10,
    unit TEXT NOT NULL DEFAULT 'sac', -- sac, litre, kg, bidon
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 4. CLIENTS ───
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    city TEXT NOT NULL,
    address TEXT,
    credit_limit NUMERIC(12, 2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 5. FOURNISSEURS ───
CREATE TABLE IF NOT EXISTS public.suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    contact_name TEXT,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    city TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 6. ACHATS FOURNISSEURS (Approvisionnement Stocks) ───
CREATE TABLE IF NOT EXISTS public.purchases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplier_id UUID REFERENCES public.suppliers(id) ON DELETE RESTRICT,
    reference TEXT NOT NULL UNIQUE,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('pending', 'received', 'cancelled')),
    purchase_date DATE DEFAULT CURRENT_DATE,
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.purchase_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    purchase_id UUID NOT NULL REFERENCES public.purchases(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(12, 2) NOT NULL CHECK (unit_cost >= 0),
    total_cost NUMERIC(12, 2) GENERATED ALWAYS AS (quantity * unit_cost) STORED
);

-- ─── 7. COMMANDES (PANIERS CLIENTS) ───
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    order_number TEXT NOT NULL UNIQUE,
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    payment_method TEXT DEFAULT 'mobile-money' CHECK (payment_method IN ('mobile-money', 'delivery', 'bank_transfer', 'cash')),
    payment_status TEXT DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'partially_paid', 'paid')),
    order_status TEXT DEFAULT 'pending' CHECK (order_status IN ('pending', 'confirmed', 'processing', 'completed', 'cancelled')),
    shipping_name TEXT NOT NULL,
    shipping_phone TEXT NOT NULL,
    shipping_city TEXT NOT NULL,
    shipping_address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total_price NUMERIC(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);

-- ─── 8. FACTURES & VENTES ───
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE RESTRICT,
    invoice_number TEXT NOT NULL UNIQUE,
    invoice_date DATE DEFAULT CURRENT_DATE,
    due_date DATE DEFAULT (CURRENT_DATE + INTERVAL '15 days'),
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    tax_rate NUMERIC(5, 2) DEFAULT 0,
    tax_amount NUMERIC(12, 2) DEFAULT 0,
    discount_amount NUMERIC(12, 2) DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12, 2) DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'paid', 'partially_paid', 'cancelled')),
    notes TEXT,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    total_price NUMERIC(12, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);

-- ─── 9. PAIEMENTS & ENCAISSEMENTS ───
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('mobile_money', 'cash', 'bank_transfer', 'check')),
    reference TEXT,
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    notes TEXT,
    payment_date TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 10. LIVRAISONS & LOGISTIQUE ───
CREATE TABLE IF NOT EXISTS public.deliveries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    tracking_number TEXT NOT NULL UNIQUE,
    delivery_status TEXT NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'assigned', 'in_transit', 'delivered', 'failed', 'returned')),
    driver_name TEXT,
    driver_phone TEXT,
    vehicle_info TEXT,
    destination_city TEXT NOT NULL,
    destination_address TEXT,
    scheduled_date DATE,
    delivered_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════════════════
-- SÉCURITÉ & ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════════════════════════════

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;

-- Politiques de lecture publique pour catalogue
CREATE POLICY "Categories are readable by everyone" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Products are readable by everyone" ON public.products FOR SELECT USING (is_active = true OR auth.role() = 'authenticated');

-- Politiques de création de commandes publiques (paniers en ligne)
CREATE POLICY "Anyone can create orders" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert order items" ON public.order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can view their orders" ON public.orders FOR SELECT USING (
    auth.uid() = user_id OR auth.role() = 'authenticated'
);
CREATE POLICY "Users can view order items" ON public.order_items FOR SELECT USING (true);

-- Politiques Clients & Factures
CREATE POLICY "Public insert client on checkout" ON public.clients FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users view clients" ON public.clients FOR SELECT USING (true);
CREATE POLICY "Allow invoice creation" ON public.invoices FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow invoice select" ON public.invoices FOR SELECT USING (true);
CREATE POLICY "Allow invoice update" ON public.invoices FOR UPDATE USING (true);
CREATE POLICY "Allow invoice items insert" ON public.invoice_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow invoice items select" ON public.invoice_items FOR SELECT USING (true);
CREATE POLICY "Allow invoice items modify" ON public.invoice_items FOR ALL USING (true);

-- Politiques Gestion (Admin / Manager / Authenticated)
CREATE POLICY "Staff full access products" ON public.products FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Staff full access suppliers" ON public.suppliers FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Staff full access purchases" ON public.purchases FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Staff full access purchase items" ON public.purchase_items FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Staff full access payments" ON public.payments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Staff full access deliveries" ON public.deliveries FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Profiles read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Profiles update own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- ═══════════════════════════════════════════════════════════════════════
-- TRIGGERS AUTOMATIQUES
-- ═══════════════════════════════════════════════════════════════════════

-- Trigger : Création automatique de profil lors d'un signup Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        COALESCE(NEW.raw_user_meta_data->>'role', 'client')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger : Décrémentation automatique des stocks lors de la validation d'une vente/commande
CREATE OR REPLACE FUNCTION public.decrement_stock_on_order()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.products
    SET stock_quantity = stock_quantity - NEW.quantity,
        updated_at = NOW()
    WHERE id = NEW.product_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_order_item_stock ON public.order_items;
CREATE TRIGGER trg_order_item_stock
    AFTER INSERT ON public.order_items
    FOR EACH ROW
    WHEN (NEW.product_id IS NOT NULL)
    EXECUTE FUNCTION public.decrement_stock_on_order();

-- Trigger : Incrémentation automatique des stocks lors d'un achat fournisseur reçu
CREATE OR REPLACE FUNCTION public.increment_stock_on_purchase()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.products
    SET stock_quantity = stock_quantity + NEW.quantity,
        cost_price = NEW.unit_cost,
        updated_at = NOW()
    WHERE id = NEW.product_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_purchase_item_stock ON public.purchase_items;
CREATE TRIGGER trg_purchase_item_stock
    AFTER INSERT ON public.purchase_items
    FOR EACH ROW
    EXECUTE FUNCTION public.increment_stock_on_purchase();

-- ═══════════════════════════════════════════════════════════════════════
-- DONNÉES INITIALES (SEEDS)
-- ═══════════════════════════════════════════════════════════════════════

-- Catégories
INSERT INTO public.categories (id, name, slug, description, icon) VALUES
('11111111-1111-1111-1111-111111111111', 'Engrais', 'engrais', 'Engrais minéraux, NPK et organiques pour enrichir les sols', '🌱'),
('22222222-2222-2222-2222-222222222222', 'Semences', 'semences', 'Semences certifiées à haut rendement pour maïs, riz et maraîchage', '🌾'),
('33333333-3333-3333-3333-333333333333', 'Phytosanitaire', 'phytosanitaire', 'Herbicides, fongicides et insecticides pour la protection des cultures', '🛡️')
ON CONFLICT (slug) DO NOTHING;

-- Produits
INSERT INTO public.products (id, category_id, name, slug, description, price, cost_price, stock_quantity, unit, image_url) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Engrais NPK 15-15-15', 'engrais-npk-15-15-15', 'Formule équilibrée pour la fertilisation de fond de toutes cultures (maïs, coton, riz, légumes). Sac de 50 kg.', 22500, 18000, 150, 'sac 50kg', 'product-npk-fertilizer.jpg'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'Engrais Organique Composté', 'engrais-organique-composte', 'Fertilisant 100 % naturel enrichi en matière organique. Améliore la structure du sol durablement. Sac de 25 kg.', 12000, 8500, 80, 'sac 25kg', 'product-organic-fertilizer.jpg'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', 'Semences de Maïs Hybride F1', 'semences-mais-hybride-f1', 'Variété à haut rendement adaptée aux climats sahéliens et tropicaux. Résistante à la sécheresse. Sac de 10 kg.', 18500, 13500, 200, 'sac 10kg', 'product-corn-seeds.jpg'),
('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', 'Semences de Riz Certifiées Gambiaka', 'semences-riz-gambiaka', 'Excellente qualité de grain, cycle court (110-120 jours), haute productivité. Sac de 25 kg.', 25000, 19000, 95, 'sac 25kg', 'product-rice-seeds.jpg'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '33333333-3333-3333-3333-333333333333', 'Herbicide Sélectif Total', 'herbicide-selectif-total', 'Action rapide contre les adventices annuelles et vivaces avant semis ou repiquage. Bidon de 5 Litres.', 15000, 11000, 60, 'bidon 5L', 'product-herbicide.jpg')
ON CONFLICT (slug) DO NOTHING;

-- Fournisseurs de démo
INSERT INTO public.suppliers (name, contact_name, phone, email, address, city) VALUES
('AgroChimie West Africa', 'Ibrahim Cissé', '+223 76 11 22 33', 'contact@agrochimie-wa.com', 'Zone Industrielle Sotuba', 'Bamako'),
('Semences du Sahel SARL', 'Fatoumata Keita', '+223 66 44 55 66', 'commercial@sahelseeds.com', 'Route de Niono', 'Ségou')
ON CONFLICT DO NOTHING;

-- Clients de démo
INSERT INTO public.clients (name, phone, email, city, address) VALUES
('Mamadou Diallo', '+223 70 12 34 56', 'm.diallo@fermeyeleen.com', 'Sikasso', 'Ferme Yeleen, Route de Koutiala'),
('Aminata Koné', '+223 65 98 76 54', 'a.kone@agrobusiness.ml', 'Bamako', 'Quartier Bagadadji'),
('Ousmane Traoré', '+223 77 33 44 55', 'o.traore@coop-segou.org', 'Ségou', 'Coopérative Rizière du Moyen Bani')
ON CONFLICT DO NOTHING;
