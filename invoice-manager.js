/* ═══════════════════════════════════════════════════════════════
   AgroSupply — Gestionnaire de Facturation Avancé
   Enregistrement, Modification, Téléchargement PDF et Impression
   ═══════════════════════════════════════════════════════════════ */

(function (window) {
    'use strict';

    function formatMoney(amount) {
        return new Intl.NumberFormat('fr-FR').format(amount || 0) + ' FCFA';
    }

    function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    }

    const InvoiceManager = {
        currentInvoice: null,

        // ─── 1. Rendu HTML d'une Facture A4 Pro ───
        renderInvoiceHTML(invoice, isEditable = false) {
            const clientName = invoice.client_name || (invoice.clients && invoice.clients.name) || 'Client';
            const clientPhone = invoice.client_phone || (invoice.clients && invoice.clients.phone) || '-';
            const clientCity = invoice.client_city || (invoice.clients && invoice.clients.city) || 'Non spécifié';
            const clientAddress = invoice.client_address || (invoice.clients && invoice.clients.address) || '';

            const statusClass = invoice.status === 'paid' ? 'status-paid' : (invoice.status === 'partially_paid' ? 'status-partial' : 'status-unpaid');
            const statusLabel = invoice.status === 'paid' ? 'PAYÉE' : (invoice.status === 'partially_paid' ? 'PARTIELLEMENT PAYÉE' : 'EN ATTENTE DE PAIEMENT');

            let itemsHtml = '';
            (invoice.items || invoice.invoice_items || []).forEach((item, index) => {
                const total = (item.quantity || 1) * (item.unit_price || 0);
                if (isEditable) {
                    itemsHtml += `
                        <tr data-index="${index}">
                            <td><input type="text" class="inv-edit-desc form-control-sm" value="${item.description || item.name || ''}"></td>
                            <td><input type="number" class="inv-edit-qty form-control-sm" min="1" value="${item.quantity || 1}" style="width: 70px;"></td>
                            <td><input type="number" class="inv-edit-price form-control-sm" min="0" value="${item.unit_price || 0}" style="width: 110px;"></td>
                            <td class="text-right font-weight-bold line-total">${formatMoney(total)}</td>
                            <td class="text-center"><button type="button" class="btn-remove-line text-danger" title="Supprimer la ligne">&times;</button></td>
                        </tr>
                    `;
                } else {
                    itemsHtml += `
                        <tr>
                            <td>
                                <strong>${item.description || item.name || 'Produit'}</strong>
                            </td>
                            <td class="text-center">${item.quantity || 1}</td>
                            <td class="text-right">${formatMoney(item.unit_price || 0)}</td>
                            <td class="text-right font-weight-bold">${formatMoney(total)}</td>
                        </tr>
                    `;
                }
            });

            return `
                <div class="agro-invoice-sheet" id="invoice-printable-area">
                    <!-- En-tête Facture -->
                    <div class="inv-header">
                        <div class="inv-company">
                            <div class="inv-logo">
                                <span class="logo-symbol">🌱</span>
                                <span class="logo-name">AgroSupply</span>
                            </div>
                            <p class="company-desc">Solutions & Intrants Agricoles de Qualité</p>
                            <p class="company-coords">
                                📍 Bamako / Sikasso / Ségou — Mali<br>
                                📞 +223 70 00 00 00 | ✉️ contact@agrosupply.com<br>
                                🌐 www.agrosupply.com
                            </p>
                        </div>
                        <div class="inv-meta text-right">
                            <div class="inv-title">FACTURE</div>
                            <div class="inv-number">${invoice.invoice_number}</div>
                            <div class="inv-badge ${statusClass}">${statusLabel}</div>
                            <p class="inv-dates">
                                <strong>Date d'émission :</strong> ${formatDate(invoice.invoice_date || invoice.created_at)}<br>
                                <strong>Date d'échéance :</strong> ${formatDate(invoice.due_date)}
                            </p>
                        </div>
                    </div>

                    <div class="inv-divider"></div>

                    <!-- Coordonnées Client & Facturation -->
                    <div class="inv-parties">
                        <div class="party-box client-box">
                            <span class="box-title">Facturé à :</span>
                            <h4 class="party-name">${clientName}</h4>
                            <p>
                                📞 <strong>Tél :</strong> ${clientPhone}<br>
                                📍 <strong>Ville :</strong> ${clientCity}<br>
                                🏡 <strong>Exploitation / Adresse :</strong> ${clientAddress || 'Non précisée'}
                            </p>
                        </div>
                        <div class="party-box payment-info-box">
                            <span class="box-title">Informations de Paiement :</span>
                            <p>
                                <strong>Mode de règlement :</strong> ${invoice.payment_method === 'mobile-money' || invoice.payment_method === 'mobile_money' ? 'Mobile Money (Orange / Wave / Moov)' : (invoice.payment_method === 'delivery' ? 'À la livraison (Espèces)' : 'Virement / Espèces')}<br>
                                <strong>Montant réglé :</strong> <span class="text-success font-weight-bold">${formatMoney(invoice.paid_amount || 0)}</span><br>
                                <strong>Reste à payer :</strong> <span class="text-danger font-weight-bold">${formatMoney(Math.max(0, (invoice.total_amount || 0) - (invoice.paid_amount || 0)))}</span>
                            </p>
                        </div>
                    </div>

                    <!-- Tableau des articles / lignes de panier -->
                    <table class="inv-table">
                        <thead>
                            <tr>
                                <th>Désignation de l'intrant / Produit</th>
                                <th class="text-center" style="width: 100px;">Quantité</th>
                                <th class="text-right" style="width: 140px;">Prix Unitaire</th>
                                <th class="text-right" style="width: 150px;">Total</th>
                                ${isEditable ? '<th style="width: 40px;"></th>' : ''}
                            </tr>
                        </thead>
                        <tbody id="inv-table-body">
                            ${itemsHtml}
                        </tbody>
                    </table>

                    ${isEditable ? `
                        <div class="inv-add-line-wrap">
                            <button type="button" class="btn btn-sm btn-secondary" id="btn-inv-add-line">+ Ajouter une ligne de produit</button>
                        </div>
                    ` : ''}

                    <!-- Récapitulatif et Totaux -->
                    <div class="inv-summary-section">
                        <div class="inv-notes">
                            <span class="box-title">Conditions & Remarques :</span>
                            <p>${invoice.notes || 'Paiement à réception. Les intrants vendus restent la propriété d’AgroSupply jusqu’au paiement intégral.'}</p>
                            <div class="inv-qr-code">
                                <div class="qr-placeholder">
                                    <svg viewBox="0 0 100 100" width="70" height="70">
                                        <rect width="100" height="100" fill="#f8fafc"/>
                                        <path d="M10 10h30v30h-30z M60 10h30v30h-30z M10 60h30v30h-30z M15 15h20v20h-20z M65 15h20v20h-20z M15 65h20v20h-20z M50 20h5v10h-5z M50 50h10v10h-10z M70 50h20v5h-20z M50 70h10v20h-10z M70 70h20v20h-20z" fill="#0f172a"/>
                                    </svg>
                                </div>
                                <small>Vérification sécurisée AgroSupply</small>
                            </div>
                        </div>
                        <div class="inv-totals-box">
                            <div class="totals-row">
                                <span>Sous-total HT :</span>
                                <span id="inv-calc-subtotal">${formatMoney(invoice.subtotal)}</span>
                            </div>
                            <div class="totals-row">
                                <span>Remise :</span>
                                <span id="inv-calc-discount">${invoice.discount_amount ? '- ' + formatMoney(invoice.discount_amount) : '0 FCFA'}</span>
                            </div>
                            <div class="totals-row">
                                <span>TVA / Taxes (${invoice.tax_rate || 0}%) :</span>
                                <span id="inv-calc-tax">${formatMoney(invoice.tax_amount || 0)}</span>
                            </div>
                            <div class="totals-row grand-total">
                                <span>TOTAL TTC :</span>
                                <span id="inv-calc-total">${formatMoney(invoice.total_amount)}</span>
                            </div>
                            <div class="totals-row paid-row">
                                <span>Montant Payé :</span>
                                <span>${formatMoney(invoice.paid_amount || 0)}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Pied de page officiel -->
                    <div class="inv-footer">
                        <p>AgroSupply SARL — N° RCCM : MA-BKO-2024-B-1234 — NIF : 087654321A — Compte BDM / BOA / Ecobank</p>
                        <p class="thank-you">🌱 Merci de faire confiance à AgroSupply pour le développement de vos récoltes !</p>
                    </div>
                </div>
            `;
        },

        // ─── 2. Ouverture de la Modale Facture (Vue, Édition, Téléchargement, Impression) ───
        openInvoiceModal(invoice, isEditMode = false) {
            this.currentInvoice = JSON.parse(JSON.stringify(invoice));

            let modal = document.getElementById('agro-invoice-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'agro-invoice-modal';
                modal.className = 'modal-overlay invoice-modal-overlay';
                document.body.appendChild(modal);
            }

            modal.innerHTML = `
                <div class="modal-card invoice-modal-card">
                    <div class="invoice-modal-toolbar">
                        <div class="toolbar-title">
                            <span class="inv-badge-tag">Facture N° ${this.currentInvoice.invoice_number}</span>
                            ${isEditMode ? '<span class="edit-badge">Mode Édition</span>' : ''}
                        </div>
                        <div class="toolbar-actions">
                            ${isEditMode ? `
                                <button type="button" class="btn btn-success btn-sm" id="btn-save-invoice-changes">
                                    💾 Enregistrer les modifications
                                </button>
                                <button type="button" class="btn btn-secondary btn-sm" id="btn-cancel-edit-mode">
                                    Annuler
                                </button>
                            ` : `
                                <button type="button" class="btn btn-warning btn-sm" id="btn-enable-edit-invoice">
                                    ✏️ Modifier la facture
                                </button>
                                <button type="button" class="btn btn-primary btn-sm" id="btn-download-invoice-pdf">
                                    📥 Télécharger PDF
                                </button>
                                <button type="button" class="btn btn-outline btn-sm" id="btn-print-invoice">
                                    🖨️ Imprimer
                                </button>
                            `}
                            <button type="button" class="modal-close-btn" id="btn-close-invoice-modal" aria-label="Fermer">&times;</button>
                        </div>
                    </div>

                    <div class="invoice-modal-content" id="invoice-modal-content">
                        ${this.renderInvoiceHTML(this.currentInvoice, isEditMode)}
                    </div>
                </div>
            `;

            modal.classList.add('active');
            this.bindModalEvents(modal, isEditMode);
        },

        // ─── 3. Gestion des événements de la modale ───
        bindModalEvents(modal, isEditMode) {
            const self = this;

            // Fermeture
            modal.querySelector('#btn-close-invoice-modal').addEventListener('click', () => {
                modal.classList.remove('active');
            });

            // Basculer en mode édition
            const btnEdit = modal.querySelector('#btn-enable-edit-invoice');
            if (btnEdit) {
                btnEdit.addEventListener('click', () => {
                    self.openInvoiceModal(self.currentInvoice, true);
                });
            }

            // Annuler l'édition
            const btnCancel = modal.querySelector('#btn-cancel-edit-mode');
            if (btnCancel) {
                btnCancel.addEventListener('click', () => {
                    self.openInvoiceModal(self.currentInvoice, false);
                });
            }

            // Téléchargement PDF
            const btnPdf = modal.querySelector('#btn-download-invoice-pdf');
            if (btnPdf) {
                btnPdf.addEventListener('click', () => {
                    self.downloadPDF(self.currentInvoice);
                });
            }

            // Impression
            const btnPrint = modal.querySelector('#btn-print-invoice');
            if (btnPrint) {
                btnPrint.addEventListener('click', () => {
                    self.printInvoice();
                });
            }

            // Mode Édition : Recalculs dynamiques & Sauvegarde
            if (isEditMode) {
                const tableBody = modal.querySelector('#inv-table-body');
                
                // Recalcul en direct
                const updateLiveTotals = () => {
                    let subtotal = 0;
                    const rows = tableBody.querySelectorAll('tr');
                    rows.forEach(row => {
                        const qty = Number(row.querySelector('.inv-edit-qty').value) || 0;
                        const price = Number(row.querySelector('.inv-edit-price').value) || 0;
                        const lineTotal = qty * price;
                        row.querySelector('.line-total').textContent = formatMoney(lineTotal);
                        subtotal += lineTotal;
                    });
                    const discount = self.currentInvoice.discount_amount || 0;
                    const taxRate = self.currentInvoice.tax_rate || 0;
                    const taxAmount = Math.round((subtotal - discount) * (taxRate / 100));
                    const total = Math.max(0, subtotal - discount + taxAmount);

                    modal.querySelector('#inv-calc-subtotal').textContent = formatMoney(subtotal);
                    modal.querySelector('#inv-calc-total').textContent = formatMoney(total);
                };

                tableBody.addEventListener('input', updateLiveTotals);

                // Supprimer une ligne
                tableBody.addEventListener('click', (e) => {
                    if (e.target.classList.contains('btn-remove-line')) {
                        const row = e.target.closest('tr');
                        if (tableBody.querySelectorAll('tr').length > 1) {
                            row.remove();
                            updateLiveTotals();
                        } else {
                            alert('Une facture doit contenir au moins un article.');
                        }
                    }
                });

                // Ajouter une ligne
                const btnAddLine = modal.querySelector('#btn-inv-add-line');
                if (btnAddLine) {
                    btnAddLine.addEventListener('click', () => {
                        const tr = document.createElement('tr');
                        tr.innerHTML = `
                            <td><input type="text" class="inv-edit-desc form-control-sm" value="Nouvel intrant agricole" placeholder="Désignation"></td>
                            <td><input type="number" class="inv-edit-qty form-control-sm" min="1" value="1" style="width: 70px;"></td>
                            <td><input type="number" class="inv-edit-price form-control-sm" min="0" value="10000" style="width: 110px;"></td>
                            <td class="text-right font-weight-bold line-total">${formatMoney(10000)}</td>
                            <td class="text-center"><button type="button" class="btn-remove-line text-danger" title="Supprimer la ligne">&times;</button></td>
                        `;
                        tableBody.appendChild(tr);
                        updateLiveTotals();
                    });
                }

                // Enregistrer dans la base de données
                const btnSave = modal.querySelector('#btn-save-invoice-changes');
                btnSave.addEventListener('click', async () => {
                    try {
                        btnSave.disabled = true;
                        btnSave.textContent = 'Enregistrement...';

                        const updatedItems = [];
                        tableBody.querySelectorAll('tr').forEach(row => {
                            const desc = row.querySelector('.inv-edit-desc').value.trim();
                            const qty = Number(row.querySelector('.inv-edit-qty').value) || 1;
                            const price = Number(row.querySelector('.inv-edit-price').value) || 0;
                            if (desc) {
                                updatedItems.push({
                                    description: desc,
                                    quantity: qty,
                                    unit_price: price,
                                    total_price: qty * price
                                });
                            }
                        });

                        const updated = await window.AgroDB.invoices.update(self.currentInvoice.id, {
                            items: updatedItems
                        });

                        self.currentInvoice = updated;
                        alert('Facture enregistrée et mise à jour avec succès !');
                        self.openInvoiceModal(updated, false);

                        // Déclenche l'événement de rafraîchissement global
                        window.dispatchEvent(new CustomEvent('agro_invoice_updated', { detail: updated }));
                    } catch (err) {
                        alert('Erreur lors de la mise à jour : ' + err.message);
                        btnSave.disabled = false;
                        btnSave.textContent = '💾 Enregistrer les modifications';
                    }
                });
            }
        },

        // ─── 4. Téléchargement PDF Vectoriel Pro ───
        async downloadPDF(invoice) {
            const invoiceElement = document.getElementById('invoice-printable-area');
            if (!invoiceElement) return;

            // Charge html2pdf si non présent
            if (!window.html2pdf) {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
                document.head.appendChild(script);
                await new Promise((resolve) => { script.onload = resolve; });
            }

            const opt = {
                margin: [10, 10, 10, 10],
                filename: `Facture_${invoice.invoice_number || 'AgroSupply'}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true, letterRendering: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            window.html2pdf().set(opt).from(invoiceElement).save();
        },

        // ─── 5. Impression Directe ───
        printInvoice() {
            window.print();
        }
    };

    window.InvoiceManager = InvoiceManager;

})(window);
