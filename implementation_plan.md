# Plan d'implémentation Full Stack — AgroSupply

Transformation complète d'AgroSupply en une plateforme Full Stack avec **Supabase** (PostgreSQL, Authentification, Sécurité RLS, Stockage) et une application moderne intégrant la boutique en ligne, la gestion des paniers facturés (création, modification, téléchargement PDF, impression), ainsi qu'un espace d'administration / commercial complet (clients, commandes, ventes, livraisons, paiements, produits, catégories, achats et fournisseurs).

---

## 1. Architecture Globale & Base de Données Supabase

### Schéma Relationnel PostgreSQL (Tables & Relations) :
1. **`profiles`** : Comptes utilisateurs liés à `auth.users` (`id`, `full_name`, `phone`, `role` [admin, manager, commercial, customer], `created_at`).
2. **`categories`** : Catégories de produits (`id`, `name`, `slug`, `description`, `icon`, `created_at`).
3. **`products`** : Intrants et produits (`id`, `category_id`, `name`, `description`, `price`, `cost_price`, `stock_quantity`, `unit`, `image_url`, `is_active`, `created_at`).
4. **`clients`** : Base de données clients (`id`, `user_id` [optionnel], `name`, `phone`, `email`, `city`, `address`, `notes`, `created_at`).
5. **`suppliers`** (Fournisseurs) : (`id`, `name`, `contact_name`, `phone`, `email`, `address`, `created_at`).
6. **`purchases`** (Achats fournisseurs) & **`purchase_items`** : Gestion des approvisionnements et réapprovisionnements de stock (`id`, `supplier_id`, `reference`, `total_amount`, `status`, `purchase_date`).
7. **`orders`** (Commandes) & **`order_items`** : Commandes passées depuis le panier en ligne ou par téléphone (`id`, `client_id`, `order_number`, `total_amount`, `status` [pending, confirmed, processing, completed, cancelled], `created_at`).
8. **`invoices`** (Factures / Ventes) & **`invoice_items`** : Factures émises par panier ou vente directe (`id`, `order_id`, `client_id`, `invoice_number`, `subtotal`, `tax`, `discount`, `total_amount`, `status` [draft, issued, paid, partially_paid, cancelled], `due_date`, `notes`, `created_at`).
9. **`payments`** : Historique et suivi des règlements (`id`, `invoice_id`, `amount`, `payment_method` [mobile_money, cash, bank_transfer], `reference`, `status`, `payment_date`).
10. **`deliveries`** (Livraisons) : Suivi logistique (`id`, `order_id` / `invoice_id`, `driver_name`, `driver_phone`, `tracking_status` [pending, in_transit, delivered, failed], `delivery_address`, `estimated_date`, `delivered_at`).

### Sécurité & Row Level Security (RLS) :
- Politiques RLS granulaires :
  - Produits et catégories visibles publiquement en lecture.
  - Les clients peuvent voir et passer leurs propres commandes / factures.
  - Les rôles `admin` / `manager` ont un accès total (CRUD sur toutes les tables : achats, fournisseurs, livraisons, paiements, factures, stocks).
- Scripts SQL de création des tables, contraintes, déclencheurs (triggers pour mise à jour automatique des stocks lors d'une vente ou d'un achat) et données initiales (seeds).

---

## 2. Fonctionnalités Clés

### A. Facturation par Panier & Gestion des Factures
- **Facturation automatique à la validation du panier** : génération d'un numéro de facture unique (ex: `FAC-2026-0001`).
- **Enregistrement en temps réel** : synchronisation immédiate avec Supabase.
- **Modification de facture** : interface d'édition pour ajuster les quantités, prix, remises, informations client ou statut.
- **Téléchargement PDF** : export PDF professionnel prêt à l'impression intégrant le logo AgroSupply, coordonnées de l'exploitation, détails des lignes, TVA/taxes et QR code de vérification.
- **Impression directe** : vue optimisée pour ticket / format A4 avec styles `@media print`.

### B. Authentification & Gestion des Rôles
- Modale / Formulaire d'authentification complet :
  - Connexion (Email / Mot de passe, option Magic Link).
  - Inscription client / professionnel avec création automatique de profil.
  - Réinitialisation de mot de passe.
  - Gestion de session persistante avec Supabase Auth.
  - Contrôle d'accès : navigation dynamique selon le rôle (Client vs Espace Gestion/Admin).

### C. Module Espace Gestion / Back-Office Intégré
- **Dashboard analytique** : chiffres clés (chiffre d'affaires, total des ventes, commandes en attente, état des stocks, factures impayées).
- **Gestion Ventes & Factures** : consultation, filtre par statut, édition, réimpression, génération PDF.
- **Gestion Clients** : annuaire, historique d'achats par client.
- **Gestion Produits & Stocks** : alertes de stock faible, ajout/modification de prix et produits.
- **Gestion Fournisseurs & Achats** : saisie des entrées de stock avec calcul des coûts.
- **Gestion Livraisons & Paiements** : validation des règlements Mobile Money / Cash et assignation des livraisons.

---

## 3. Structure des Fichiers Proposée

```
ABDOU/
├── .env                          # Configuration Supabase (URL, ANON_KEY)
├── supabase_schema.sql           # Script SQL complet (tables, triggers, RLS, seeds)
├── index.html                    # Page d'accueil, panier, modale de facturation, auth
├── app-dashboard.html            # Espace de gestion / Backoffice complet (ventes, clients, stocks...)
├── style.css                     # Styles généraux et composants existants
├── dashboard.css                 # Styles de l'espace de gestion et tableaux de bord
├── invoice.css                   # Styles dédiés au rendu et à l'impression des factures A4
├── script.js                     # Script frontend boutique, panier et modales
├── supabase-client.js            # Initialisation client Supabase, requêtes et services
├── auth.js                       # Logique d'authentification, sessions et contrôle d'accès
├── invoice-manager.js            # Génération, modification, téléchargement PDF et impression
└── dashboard.js                  # Logique du panneau de gestion (CRUD toutes entités)
```

---

## 4. Plan de Vérification

### Tests & Validation :
1. **Validation Base de données** : Script SQL exécutable directement dans l'éditeur SQL de Supabase sans erreur.
2. **Authentification** : Inscription, connexion, persistance du token et déconnexion.
3. **Flux Panier -> Facture** :
   - Ajout de produits au panier.
   - Validation avec choix client -> création instantanée de la facture dans Supabase.
   - Test d'enregistrement, de modification des lignes de facture.
   - Test de téléchargement PDF et de prévisualisation avant impression.
4. **Gestion des Rôles & Sécurité** : Vérification de la restriction d'accès aux modules d'administration selon le rôle.
5. **Back-office** : Création/modification de produits, fournisseurs, achats, livraisons et enregistrement de paiements.
