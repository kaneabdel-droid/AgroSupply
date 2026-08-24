/* ═══════════════════════════════════════════════════════════════
   AgroSupply — Module d'Authentification & Contrôle d'Accès
   ═══════════════════════════════════════════════════════════════ */

(function (window) {
    'use strict';

    const AuthModule = {
        init() {
            this.createAuthModal();
            this.bindEvents();
            this.updateNavbarAuth();

            window.addEventListener('agro_auth_change', () => {
                this.updateNavbarAuth();
            });
        },

        createAuthModal() {
            if (document.getElementById('agro-auth-modal')) return;

            const modal = document.createElement('div');
            modal.id = 'agro-auth-modal';
            modal.className = 'modal-overlay auth-modal-overlay';
            modal.innerHTML = `
                <div class="modal-card auth-modal-card">
                    <button class="modal-close-btn" id="btn-close-auth-modal" aria-label="Fermer">&times;</button>
                    
                    <div class="auth-tabs">
                        <button class="auth-tab-btn active" data-tab="login">Connexion</button>
                        <button class="auth-tab-btn" data-tab="register">Créer un compte</button>
                    </div>

                    <!-- Formulaire Connexion -->
                    <div class="auth-tab-content active" id="tab-login">
                        <div class="modal-header">
                            <div class="modal-icon">🔐</div>
                            <h3 class="modal-title">Espace Client & Gestion</h3>
                            <p class="modal-subtitle">Accédez à vos commandes, factures et à votre espace commercial.</p>
                        </div>
                        <form id="form-login" class="auth-form">
                            <div class="form-group">
                                <label for="login-email">Adresse Email *</label>
                                <input type="email" id="login-email" required placeholder="nom@exemple.com">
                            </div>
                            <div class="form-group">
                                <label for="login-password">Mot de passe *</label>
                                <input type="password" id="login-password" required placeholder="••••••••">
                            </div>
                            <div class="auth-demo-credentials">
                                <small>💡 Comptes de démonstration disponibles :</small>
                                <ul>
                                    <li><strong>Admin :</strong> <code>admin@agrosupply.com</code> / <code>admin</code></li>
                                    <li><strong>Commercial :</strong> <code>commercial@agrosupply.com</code> / <code>demo</code></li>
                                    <li><strong>Client :</strong> <code>client@ferme.com</code> / <code>demo</code></li>
                                </ul>
                            </div>
                            <button type="submit" class="btn btn-primary btn-block" id="btn-submit-login">
                                <span>Se connecter</span>
                            </button>
                        </form>
                    </div>

                    <!-- Formulaire Inscription -->
                    <div class="auth-tab-content" id="tab-register">
                        <div class="modal-header">
                            <div class="modal-icon">🌱</div>
                            <h3 class="modal-title">Rejoindre AgroSupply</h3>
                            <p class="modal-subtitle">Commandez vos intrants, suivez vos livraisons et gérez vos factures.</p>
                        </div>
                        <form id="form-register" class="auth-form">
                            <div class="form-group">
                                <label for="reg-fullname">Nom complet ou Coopérative *</label>
                                <input type="text" id="reg-fullname" required placeholder="Ex: Bakary Coulibaly">
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="reg-email">Email *</label>
                                    <input type="email" id="reg-email" required placeholder="nom@exemple.com">
                                </div>
                                <div class="form-group">
                                    <label for="reg-phone">Téléphone *</label>
                                    <input type="tel" id="reg-phone" required placeholder="+223 70 00 00 00">
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="reg-password">Mot de passe *</label>
                                <input type="password" id="reg-password" required placeholder="Au moins 6 caractères" minlength="6">
                            </div>
                            <div class="form-group">
                                <label for="reg-role">Type de compte</label>
                                <select id="reg-role" class="form-control">
                                    <option value="client">Agriculteur / Client</option>
                                    <option value="commercial">Commercial / Gestionnaire</option>
                                    <option value="admin">Administrateur</option>
                                </select>
                            </div>
                            <button type="submit" class="btn btn-primary btn-block" id="btn-submit-register">
                                <span>Créer mon compte</span>
                            </button>
                        </form>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        },

        bindEvents() {
            const modal = document.getElementById('agro-auth-modal');
            if (!modal) return;

            // Fermer
            modal.querySelector('#btn-close-auth-modal').addEventListener('click', () => {
                modal.classList.remove('active');
            });

            // Tabs
            modal.querySelectorAll('.auth-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    modal.querySelectorAll('.auth-tab-btn').forEach(b => b.classList.remove('active'));
                    modal.querySelectorAll('.auth-tab-content').forEach(c => c.classList.remove('active'));
                    btn.classList.add('active');
                    modal.querySelector(`#tab-${btn.dataset.tab}`).classList.add('active');
                });
            });

            // Login submit
            const formLogin = modal.querySelector('#form-login');
            formLogin.addEventListener('submit', async (e) => {
                e.preventDefault();
                const email = modal.querySelector('#login-email').value.trim();
                const password = modal.querySelector('#login-password').value;
                const btn = modal.querySelector('#btn-submit-login');

                try {
                    btn.disabled = true;
                    btn.textContent = 'Connexion en cours...';
                    const user = await window.AgroDB.auth.signIn(email, password);
                    modal.classList.remove('active');
                    alert(`Bienvenue, ${user.full_name || user.email} !`);
                    if (user.role === 'admin' || user.role === 'commercial') {
                        if (confirm('Voulez-vous ouvrir l\'espace de gestion commerciale / administration ?')) {
                            window.location.href = 'app-dashboard.html';
                        }
                    }
                } catch (err) {
                    alert('Erreur : ' + err.message);
                } finally {
                    btn.disabled = false;
                    btn.textContent = 'Se connecter';
                }
            });

            // Register submit
            const formRegister = modal.querySelector('#form-register');
            formRegister.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fullName = modal.querySelector('#reg-fullname').value.trim();
                const email = modal.querySelector('#reg-email').value.trim();
                const phone = modal.querySelector('#reg-phone').value.trim();
                const password = modal.querySelector('#reg-password').value;
                const role = modal.querySelector('#reg-role').value;
                const btn = modal.querySelector('#btn-submit-register');

                try {
                    btn.disabled = true;
                    btn.textContent = 'Création du compte...';
                    await window.AgroDB.auth.signUp(email, password, fullName, phone, role);
                    // Crée aussi l'entrée client
                    await window.AgroDB.clients.findOrCreate({ name: fullName, email, phone });
                    modal.classList.remove('active');
                    alert(`Compte créé avec succès ! Bienvenue, ${fullName}.`);
                } catch (err) {
                    alert('Erreur lors de l\'inscription : ' + err.message);
                } finally {
                    btn.disabled = false;
                    btn.textContent = 'Créer mon compte';
                }
            });
        },

        openAuthModal(defaultTab = 'login') {
            const modal = document.getElementById('agro-auth-modal');
            if (modal) {
                const tabBtn = modal.querySelector(`.auth-tab-btn[data-tab="${defaultTab}"]`);
                if (tabBtn) tabBtn.click();
                modal.classList.add('active');
            }
        },

        updateNavbarAuth() {
            const user = window.AgroDB.auth.getCurrentUser();
            let authBtn = document.getElementById('nav-auth-btn');
            
            if (!authBtn) {
                const navLinks = document.getElementById('nav-links');
                if (navLinks) {
                    const li = document.createElement('li');
                    li.innerHTML = `<button type="button" id="nav-auth-btn" class="nav-auth-link"></button>`;
                    navLinks.appendChild(li);
                    authBtn = document.getElementById('nav-auth-btn');
                }
            }

            if (authBtn) {
                if (user) {
                    const roleBadge = user.role === 'admin' ? '🛡️ Admin' : (user.role === 'commercial' ? '💼 Commercial' : '👤 Espace');
                    authBtn.innerHTML = `
                        <span class="user-greeting">${user.full_name ? user.full_name.split(' ')[0] : 'Compte'}</span>
                        <span class="user-badge">${roleBadge}</span>
                    `;
                    authBtn.onclick = (e) => {
                        e.preventDefault();
                        this.openUserMenu(user);
                    };
                } else {
                    authBtn.innerHTML = `<span>👤 Connexion</span>`;
                    authBtn.onclick = (e) => {
                        e.preventDefault();
                        this.openAuthModal('login');
                    };
                }
            }
        },

        openUserMenu(user) {
            const action = prompt(`Connecté en tant que : ${user.full_name} (${user.role})\n\nQue souhaitez-vous faire ?\n1 - Ouvrir le Tableau de bord de gestion\n2 - Voir mes factures\n3 - Se déconnecter\n\nTapez 1, 2 ou 3 :`);
            if (action === '1') {
                window.location.href = 'app-dashboard.html';
            } else if (action === '2') {
                window.location.href = 'app-dashboard.html#invoices';
            } else if (action === '3') {
                window.AgroDB.auth.signOut();
                alert('Vous êtes déconnecté.');
            }
        }
    };

    window.AuthModule = AuthModule;

    document.addEventListener('DOMContentLoaded', () => {
        AuthModule.init();
    });

})(window);
