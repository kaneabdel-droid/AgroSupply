/* ═══════════════════════════════════════════════════════════════
   AgroSupply — Landing Page Scripts
   Handles navigation, scroll animations, product filtering,
   interactive cart drawer, checkout modal, and notifications.
   ═══════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

    // ─── 1. Navbar scroll effect ───
    const navbar = document.getElementById('main-nav');
    const scrollThreshold = 60;

    function handleNavScroll() {
        if (window.scrollY > scrollThreshold) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }

    window.addEventListener('scroll', handleNavScroll, { passive: true });
    handleNavScroll();


    // ─── 2. Mobile menu toggle ───
    const mobileToggle = document.getElementById('mobile-toggle');
    const navLinks = document.getElementById('nav-links');

    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => {
            mobileToggle.classList.toggle('active');
            navLinks.classList.toggle('active');
        });

        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mobileToggle.classList.remove('active');
                navLinks.classList.remove('active');
            });
        });
    }


    // ─── 3. Scroll-triggered animations ───
    const animatedElements = document.querySelectorAll('.animate-on-scroll');

    const observerOptions = {
        root: null,
        rootMargin: '0px 0px -80px 0px',
        threshold: 0.15
    };

    const scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const delay = Array.from(animatedElements).indexOf(entry.target) * 80;
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, Math.min(delay, 300));
                scrollObserver.unobserve(entry.target);
            }
        });
    }, observerOptions);

    animatedElements.forEach(el => scrollObserver.observe(el));


    // ─── 4. Animated number counters ───
    const statNumbers = document.querySelectorAll('.stat-number[data-count]');

    function animateCounter(element) {
        const target = parseInt(element.dataset.count, 10);
        const duration = 1800;
        const startTime = performance.now();

        function easeOutExpo(t) {
            return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        }

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = easeOutExpo(progress);
            const currentValue = Math.round(easedProgress * target);

            element.textContent = currentValue.toLocaleString('fr-FR');

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    const statsContainer = document.querySelector('.hero-stats');
    if (statsContainer) {
        const statsObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    statNumbers.forEach(num => animateCounter(num));
                    statsObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        statsObserver.observe(statsContainer);
    }


    // ─── 5. Smooth scroll for anchor links ───
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const targetId = anchor.getAttribute('href');
            if (targetId === '#' || !targetId) return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 72;
                const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY - navHeight;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });


    // ─── 6. Product Category Filters ───
    const filterButtons = document.querySelectorAll('.filter-btn');
    const productCards = document.querySelectorAll('.product-card');

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            const filterValue = button.getAttribute('data-filter');

            productCards.forEach(card => {
                const category = card.getAttribute('data-category');
                if (filterValue === 'all' || category === filterValue) {
                    card.classList.remove('hidden');
                    card.style.opacity = '0';
                    card.style.transform = 'translateY(15px)';
                    setTimeout(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'translateY(0)';
                    }, 50);
                } else {
                    card.classList.add('hidden');
                }
            });
        });
    });


    // ─── 7. Cart State & Management ───
    let cart = [];

    const productsData = {
        'product-1': {
            id: 'product-1',
            name: 'Semence de Maïs Hybride',
            category: 'Semence',
            price: 15000,
            image: 'product-corn-seeds.jpg',
            unit: '5 kg'
        },
        'product-2': {
            id: 'product-2',
            name: 'Engrais NPK 15-15-15',
            category: 'Engrais',
            price: 25000,
            image: 'product-npk-fertilizer.jpg',
            unit: '50 kg'
        },
        'product-3': {
            id: 'product-3',
            name: 'Herbicide Sélectif',
            category: 'Phytosanitaire',
            price: 8500,
            image: 'product-herbicide.jpg',
            unit: '1 L'
        },
        'product-4': {
            id: 'product-4',
            name: 'Semence de Riz Premium',
            category: 'Semence',
            price: 12000,
            image: 'product-rice-seeds.jpg',
            unit: '5 kg'
        },
        'product-5': {
            id: 'product-5',
            name: 'Engrais Organique Compost',
            category: 'Engrais',
            price: 18000,
            image: 'product-organic-fertilizer.jpg',
            unit: '10 kg'
        }
    };

    const cartBadge = document.getElementById('cart-badge');
    const cartItemCount = document.getElementById('cart-item-count');
    const cartDrawer = document.getElementById('cart-drawer');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartToggleBtn = document.getElementById('cart-toggle-btn');
    const cartCloseBtn = document.getElementById('cart-close-btn');
    const cartEmpty = document.getElementById('cart-empty');
    const cartItemsList = document.getElementById('cart-items-list');
    const cartFooter = document.getElementById('cart-footer');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const cartCheckoutBtn = document.getElementById('cart-checkout-btn');
    const cartEmptyBrowseBtn = document.getElementById('cart-empty-browse-btn');

    function formatPrice(amount) {
        return amount.toLocaleString('fr-FR') + ' FCFA';
    }

    function updateCartUI() {
        const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
        const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        if (cartBadge) {
            cartBadge.textContent = totalCount;
            cartBadge.classList.remove('bump');
            void cartBadge.offsetWidth;
            cartBadge.classList.add('bump');
        }

        if (cartItemCount) {
            cartItemCount.textContent = totalCount;
        }

        if (cartTotalPrice) {
            cartTotalPrice.textContent = formatPrice(totalPrice);
        }

        if (!cartItemsList) return;

        if (cart.length === 0) {
            cartEmpty.style.display = 'flex';
            cartItemsList.innerHTML = '';
            if (cartFooter) cartFooter.style.display = 'none';
        } else {
            cartEmpty.style.display = 'none';
            if (cartFooter) cartFooter.style.display = 'block';

            cartItemsList.innerHTML = cart.map(item => `
                <div class="cart-item" data-id="${item.id}">
                    <img src="${item.image}" alt="${item.name}" class="cart-item-img">
                    <div class="cart-item-details">
                        <h4 class="cart-item-title">${item.name}</h4>
                        <span class="cart-item-price">${formatPrice(item.price)} <small>(${item.unit})</small></span>
                        <div class="cart-item-qty">
                            <button class="qty-btn qty-minus" data-id="${item.id}" aria-label="Diminuer">-</button>
                            <span class="qty-count">${item.quantity}</span>
                            <button class="qty-btn qty-plus" data-id="${item.id}" aria-label="Augmenter">+</button>
                        </div>
                    </div>
                    <button class="cart-item-remove" data-id="${item.id}" aria-label="Supprimer">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            `).join('');

            // Bind Qty and Remove events
            cartItemsList.querySelectorAll('.qty-minus').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    changeQuantity(id, -1);
                });
            });

            cartItemsList.querySelectorAll('.qty-plus').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    changeQuantity(id, 1);
                });
            });

            cartItemsList.querySelectorAll('.cart-item-remove').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    removeFromCart(id);
                });
            });
        }
    }

    function addToCart(productId) {
        const product = productsData[productId];
        if (!product) return;

        const existingItem = cart.find(item => item.id === productId);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ ...product, quantity: 1 });
        }

        updateCartUI();
        showToast(`🌱 <strong>${product.name}</strong> ajouté au panier !`);
        openCart();
    }

    function changeQuantity(productId, delta) {
        const item = cart.find(item => item.id === productId);
        if (!item) return;

        item.quantity += delta;
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            updateCartUI();
        }
    }

    function removeFromCart(productId) {
        const item = cart.find(item => item.id === productId);
        cart = cart.filter(item => item.id !== productId);
        updateCartUI();
        if (item) {
            showToast(`🗑️ ${item.name} retiré du panier.`);
        }
    }

    function openCart() {
        if (cartDrawer && cartOverlay) {
            cartDrawer.classList.add('active');
            cartOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeCart() {
        if (cartDrawer && cartOverlay) {
            cartDrawer.classList.remove('active');
            cartOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    if (cartToggleBtn) cartToggleBtn.addEventListener('click', openCart);
    if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
    if (cartOverlay) cartOverlay.addEventListener('click', closeCart);
    if (cartEmptyBrowseBtn) {
        cartEmptyBrowseBtn.addEventListener('click', () => {
            closeCart();
        });
    }

    // ─── 8. Connect "Ajouter au panier" Buttons ───
    for (let i = 1; i <= 5; i++) {
        const btn = document.getElementById(`product-${i}-cta`);
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                addToCart(`product-${i}`);
            });
        }
    }

    // ─── 9. Connect "Commander maintenant" & "Commander" CTA buttons ───
    const heroCta = document.getElementById('hero-cta');
    const navCtaBtn = document.getElementById('nav-cta-btn');
    const howItWorksCta = document.getElementById('how-it-works-cta');

    function handleOrderCtaClick(e) {
        e.preventDefault();
        if (cart.length > 0) {
            openCheckoutModal();
        } else {
            const productsSection = document.getElementById('products');
            if (productsSection) {
                const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 72;
                window.scrollTo({
                    top: productsSection.offsetTop - navHeight,
                    behavior: 'smooth'
                });
                showToast('💡 Sélectionnez les intrants que vous souhaitez commander ci-dessous !');
            }
        }
    }

    if (heroCta) heroCta.addEventListener('click', handleOrderCtaClick);
    if (navCtaBtn) navCtaBtn.addEventListener('click', handleOrderCtaClick);
    if (howItWorksCta) howItWorksCta.addEventListener('click', handleOrderCtaClick);


    // ─── 10. Toast Notification System ───
    const toastContainer = document.getElementById('toast-container');

    function showToast(message) {
        if (!toastContainer) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = message;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('toast-out');
            setTimeout(() => {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 300);
        }, 3500);
    }


    // ─── 11. Checkout Modal & Order Submission ───
    const checkoutModal = document.getElementById('checkout-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const modalItemCount = document.getElementById('modal-item-count');
    const modalTotalPrice = document.getElementById('modal-total-price');
    const checkoutForm = document.getElementById('checkout-form');
    const successModal = document.getElementById('success-modal');
    const successCloseBtn = document.getElementById('success-close-btn');
    const successDetails = document.getElementById('success-details');

    function openCheckoutModal() {
        if (cart.length === 0) {
            showToast('⚠️ Votre panier est vide. Veuillez ajouter un produit.');
            return;
        }
        closeCart();

        const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
        const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        if (modalItemCount) modalItemCount.textContent = totalCount;
        if (modalTotalPrice) modalTotalPrice.textContent = formatPrice(totalPrice);

        if (checkoutModal) {
            checkoutModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeCheckoutModal() {
        if (checkoutModal) {
            checkoutModal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    if (cartCheckoutBtn) {
        cartCheckoutBtn.addEventListener('click', () => {
            openCheckoutModal();
        });
    }

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeCheckoutModal);

    if (checkoutModal) {
        checkoutModal.addEventListener('click', (e) => {
            if (e.target === checkoutModal) closeCheckoutModal();
        });
    }

    // ─── 11. Checkout Form Submit with Supabase Invoice Generation ───
    let latestGeneratedInvoice = null;

    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = document.getElementById('submit-order-btn');
            const originalBtnText = submitBtn ? submitBtn.innerHTML : '';

            const name = document.getElementById('customer-name').value.trim();
            const phone = document.getElementById('customer-phone').value.trim();
            const city = document.getElementById('customer-city').value.trim();
            const address = document.getElementById('customer-address').value.trim() || 'Non précisée';
            const paymentRaw = document.querySelector('input[name="payment"]:checked')?.value || 'mobile-money';
            const isPaid = paymentRaw === 'mobile-money';
            const payment = isPaid ? 'Mobile Money (Orange/Wave/Moov)' : 'Paiement à la livraison';

            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const itemsSummary = cart.map(item => `• ${item.name} (${item.quantity}x) — ${formatPrice(item.price * item.quantity)}`).join('<br>');

            try {
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<span>Traitement & Facturation...</span>';
                }

                // 1. Enregistrement Facture par panier dans la base de données (Supabase / PostgreSQL)
                const clientPayload = { name, phone, city, address };
                const cartSnapshot = [...cart];

                if (window.AgroDB) {
                    latestGeneratedInvoice = await window.AgroDB.invoices.createFromCart(clientPayload, cartSnapshot, {
                        isPaid,
                        paymentMethod: paymentRaw
                    });

                    // 2. Enregistrement Commande
                    await window.AgroDB.orders.create({
                        shipping_name: name,
                        shipping_phone: phone,
                        shipping_city: city,
                        shipping_address: address,
                        total_amount: total,
                        payment_method: paymentRaw
                    }, cartSnapshot);
                }

                if (successDetails) {
                    successDetails.innerHTML = `
                        <div style="background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.2); padding: 0.8rem; border-radius: 8px; margin-bottom: 0.8rem;">
                            <strong>Facture N° :</strong> <span class="text-green font-weight-bold">${latestGeneratedInvoice ? latestGeneratedInvoice.invoice_number : 'FAC-2026-0001'}</span>
                        </div>
                        <strong>Client :</strong> ${name} (${phone})<br>
                        <strong>Livraison :</strong> ${city} — ${address}<br>
                        <strong>Mode de Règlement :</strong> ${payment}<br>
                        <strong>Total TTC :</strong> <span class="text-green font-weight-bold">${formatPrice(total)}</span><br><br>
                        <strong>Articles facturés :</strong><br>
                        ${itemsSummary}
                    `;
                }

                closeCheckoutModal();

                // Clear cart
                cart = [];
                updateCartUI();
                checkoutForm.reset();

                // Show success modal
                if (successModal) {
                    successModal.classList.add('active');
                    document.body.style.overflow = 'hidden';
                }
            } catch (err) {
                console.error('Erreur validation commande/facture:', err);
                showToast('⚠️ Erreur lors de l\'enregistrement : ' + err.message);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnText;
                }
            }
        });
    }

    // Bouton Voir / Modifier / Imprimer la Facture depuis la modale de succès
    const btnViewCartInvoice = document.getElementById('btn-view-cart-invoice');
    if (btnViewCartInvoice) {
        btnViewCartInvoice.addEventListener('click', () => {
            if (successModal) {
                successModal.classList.remove('active');
                document.body.style.overflow = '';
            }
            if (latestGeneratedInvoice && window.InvoiceManager) {
                window.InvoiceManager.openInvoiceModal(latestGeneratedInvoice, false);
            } else {
                showToast('Facture introuvable.');
            }
        });
    }

    if (successCloseBtn && successModal) {
        successCloseBtn.addEventListener('click', () => {
            successModal.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    // Initialize UI on start
    updateCartUI();
});
