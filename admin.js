// Admin-specific JavaScript for OSIS Election System

document.addEventListener('DOMContentLoaded', function() {
    // Load database
    let currentDatabase;
    
    function loadDatabase() {
        const savedData = localStorage.getItem('electionDatabase');
        if (savedData) {
            currentDatabase = JSON.parse(savedData);
        }
        return currentDatabase;
    }
    
    function saveDatabase() {
        localStorage.setItem('electionDatabase', JSON.stringify(currentDatabase));
    }
    
    // Validasi kode keamanan
    function validateSecurityCode(codeType, enteredCode) {
        if (!currentDatabase || !currentDatabase.security_codes || !currentDatabase.security_codes[codeType]) {
            return {
                success: false,
                message: "Tipe kode keamanan tidak valid"
            };
        }
        
        const validCode = currentDatabase.security_codes[codeType];
        
        if (enteredCode === validCode) {
            return {
                success: true,
                message: "Kode keamanan valid"
            };
        }
        
        return {
            success: false,
            message: "Kode keamanan tidak valid"
        };
    }
    
    // Load database pertama kali
    loadDatabase();
    
    // Cek sesi admin
    const currentAdmin = JSON.parse(sessionStorage.getItem('currentAdmin'));
    if (!currentAdmin) {
        alert('Sesi telah berakhir. Silakan login kembali.');
        window.location.href = 'admin-login.html';
        return;
    }
    
    // Tampilkan info admin dengan badge keamanan
    const adminUserElement = document.querySelector('.admin-user .username');
    if (adminUserElement) {
        adminUserElement.innerHTML = `
            ${currentAdmin.username}
            <span class="security-badge">
                <i class="fas fa-shield-alt"></i>
                ${currentAdmin.security_level === 'high' ? 'Super Admin' : 
                  currentAdmin.security_level === 'medium' ? 'Admin' : 'Pengawas'}
            </span>
        `;
    }
    
    // Log aktivitas akses dashboard
    function addAdminActivityLog(activity, status) {
        if (!currentDatabase.admin_activity_logs) {
            currentDatabase.admin_activity_logs = [];
        }
        
        const logEntry = {
            id: currentDatabase.admin_activity_logs.length + 1,
            timestamp: new Date().toISOString(),
            admin_id: currentAdmin.id,
            admin_username: currentAdmin.username,
            activity: activity,
            status: status,
            ip_address: '127.0.0.1'
        };
        
        currentDatabase.admin_activity_logs.unshift(logEntry);
        saveDatabase();
    }
    
    addAdminActivityLog('Mengakses dashboard admin', 'success');
    
    // Fungsi untuk validasi kode keamanan tindakan kritis
    function validateActionSecurity(actionType, enteredCode) {
        let requiredCodeType;
        
        switch(actionType) {
            case 'reset_votes':
                requiredCodeType = 'vote_reset';
                break;
            case 'shutdown_system':
                requiredCodeType = 'system_shutdown';
                break;
            case 'view_results':
                requiredCodeType = 'results_view';
                break;
            case 'add_voter':
                requiredCodeType = 'voter_add';
                break;
            default:
                return {
                    success: false,
                    message: "Tindakan tidak valid"
                };
        }
        
        const securityCheck = validateSecurityCode(requiredCodeType, enteredCode);
        
        if (!securityCheck.success) {
            addAdminActivityLog(`Percobaan aksi ${actionType} dengan kode salah`, 'failed');
            return securityCheck;
        }
        
        addAdminActivityLog(`Melakukan aksi ${actionType}`, 'success');
        return securityCheck;
    }
    
    // Update admin time display
    function updateAdminTime() {
        const adminTimeElement = document.getElementById('adminTime');
        const lastUpdateElement = document.getElementById('lastUpdate');
        
        if (adminTimeElement || lastUpdateElement) {
            const now = new Date();
            const options = { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            };
            const formattedTime = now.toLocaleDateString('id-ID', options);
            
            if (adminTimeElement) {
                adminTimeElement.textContent = formattedTime;
            }
            
            if (lastUpdateElement) {
                lastUpdateElement.textContent = formattedTime;
            }
        }
    }
    
    // Update time every second
    setInterval(updateAdminTime, 1000);
    updateAdminTime(); // Initial call
    
    // Admin logout
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', function() {
            if (confirm('Apakah Anda yakin ingin logout dari panel admin?')) {
                sessionStorage.removeItem('currentAdmin');
                window.location.href = 'admin-login.html';
            }
        });
    }
    
    // Simulate real-time vote updates
    function simulateVoteUpdates() {
        // Load fresh data
        loadDatabase();
        
        if (!currentDatabase || !currentDatabase.candidates || !currentDatabase.voters) {
            return;
        }
        
        const voteBars = document.querySelectorAll('.bar-fill');
        const voteValues = document.querySelectorAll('.bar-value');
        const resultItems = document.querySelectorAll('.result-item');
        const statNumbers = document.querySelectorAll('.stat-number');
        
        if (voteBars.length === 0) return;
        
        // Get real data from database
        const candidates = currentDatabase.candidates;
        const voters = currentDatabase.voters;
        
        // Calculate statistics
        const totalVoters = voters.length;
        const votedCount = voters.filter(v => v.has_voted).length;
        const notVotedCount = totalVoters - votedCount;
        const totalVotes = candidates.reduce((sum, candidate) => sum + (candidate.vote_count || 0), 0);
        const participationRate = totalVoters > 0 ? (votedCount / totalVoters * 100) : 0;
        
        // Update statistics
        if (statNumbers.length >= 4) {
            statNumbers[0].textContent = totalVoters.toLocaleString();
            statNumbers[1].textContent = votedCount.toLocaleString();
            statNumbers[2].textContent = notVotedCount.toLocaleString();
            statNumbers[3].textContent = totalVotes.toLocaleString();
        }
        
        // Update progress bars
        const progressBars = document.querySelectorAll('.progress-fill');
        if (progressBars.length >= 4) {
            // Total voters progress (always 100% for demo)
            progressBars[0].style.width = '100%';
            
            // Voted progress
            progressBars[1].style.width = `${participationRate}%`;
            const participationText = progressBars[1].closest('.stat-progress').querySelector('span');
            if (participationText) {
                participationText.textContent = `${participationRate.toFixed(1)}% sudah voting`;
            }
            
            // Not voted progress
            progressBars[2].style.width = `${100 - participationRate}%`;
            
            // Time progress (demo - use fixed value)
            progressBars[3].style.width = '65%';
        }
        
        // Update candidate results
        candidates.forEach((candidate, index) => {
            const votes = candidate.vote_count || 0;
            const percentage = totalVotes > 0 ? (votes / totalVotes * 100) : 0;
            
            // Update bar chart
            if (voteBars[index]) {
                voteBars[index].style.width = `${percentage}%`;
                if (voteValues[index]) {
                    voteValues[index].textContent = `${percentage.toFixed(1)}% (${votes} suara)`;
                }
            }
            
            // Update result details
            if (resultItems[index]) {
                const percentageBar = resultItems[index].querySelector('.percentage-fill');
                const voteText = resultItems[index].querySelector('.candidate-info p');
                
                if (percentageBar) {
                    percentageBar.style.width = `${percentage}%`;
                }
                
                if (voteText) {
                    voteText.textContent = `${votes} suara (${percentage.toFixed(1)}%)`;
                }
            }
        });
    }
    
    // Initial load of data
    simulateVoteUpdates();
    
    // Update votes every 5 seconds for demo effect
    setInterval(simulateVoteUpdates, 5000);
    
    // Dashboard action buttons
    const refreshButton = document.querySelector('.btn-action:nth-child(1)');
    const printButton = document.querySelector('.btn-action:nth-child(2)');
    const closeElectionButton = document.querySelector('.btn-action:nth-child(3)');
    
    if (refreshButton) {
        refreshButton.addEventListener('click', function() {
            // Show loading state
            const originalHtml = this.innerHTML;
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memperbarui...';
            this.disabled = true;
            
            // Simulate API call
            setTimeout(() => {
                // Trigger vote update
                simulateVoteUpdates();
                
                // Restore button
                this.innerHTML = originalHtml;
                this.disabled = false;
                
                // Show success message
                showNotification('Data berhasil diperbarui!', 'success');
            }, 1500);
        });
    }
    
    if (printButton) {
        printButton.addEventListener('click', function() {
            alert('Fitur cetak laporan akan membuka dialog cetak browser.');
            // In a real app: window.print();
        });
    }
    
    if (closeElectionButton) {
        closeElectionButton.addEventListener('click', function() {
            // Show security modal for critical action
            showSecurityCodeModal('shutdown_system', 'Menutup Sistem Pemilihan', () => {
                // Code to execute after security code is validated
                const originalHtml = this.innerHTML;
                this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menutup...';
                this.disabled = true;
                
                setTimeout(() => {
                    this.innerHTML = '<i class="fas fa-check-circle"></i> Pemilihan Ditutup';
                    this.style.backgroundColor = '#27ae60';
                    
                    // Update system status in database
                    currentDatabase.system.status = 'closed';
                    saveDatabase();
                    
                    showNotification('Sistem pemilihan berhasil ditutup!', 'success');
                    
                    // Update system toggle
                    const systemToggle = document.getElementById('systemToggle');
                    if (systemToggle) {
                        systemToggle.checked = false;
                        systemToggle.disabled = true;
                    }
                    
                    // Update status display
                    const statusElements = document.querySelectorAll('.status-active, .status-live');
                    statusElements.forEach(el => {
                        el.textContent = 'Ditutup';
                        el.classList.remove('status-active', 'status-live');
                        el.classList.add('status-failed');
                    });
                    
                    // Log the action
                    addAdminActivityLog('Menutup sistem pemilihan', 'success');
                }, 2000);
            });
        });
    }
    
    // Modal untuk kode keamanan tindakan kritis
    function showSecurityCodeModal(actionType, actionName, callback) {
        const modalHTML = `
            <div class="modal-overlay" id="actionSecurityModal">
                <div class="modal-content security-modal">
                    <div class="modal-header">
                        <h2><i class="fas fa-user-shield"></i> Konfirmasi Keamanan</h2>
                        <button class="modal-close" id="closeActionModal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="security-warning">
                            <i class="fas fa-exclamation-triangle"></i>
                            <h3>TINDAKAN KRITIS</h3>
                            <p>Anda akan melakukan: <strong>${actionName}</strong></p>
                        </div>
                        
                        <div class="form-group">
                            <label for="actionSecurityCode">
                                <i class="fas fa-key"></i> Masukkan Kode Keamanan
                            </label>
                            <input type="password" id="actionSecurityCode" 
                                   placeholder="Kode keamanan untuk ${actionName}">
                            <small class="form-help">Kode khusus diperlukan untuk tindakan ini</small>
                        </div>
                        
                        <div class="security-instructions">
                            <p><i class="fas fa-info-circle"></i> Kode keamanan berbeda untuk setiap tindakan kritis</p>
                            <p><i class="fas fa-history"></i> Semua tindakan akan tercatat dalam log sistem</p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn-cancel" id="cancelAction">Batal</button>
                        <button class="btn-confirm" id="confirmAction">
                            <i class="fas fa-check"></i> KONFIRMASI DENGAN KODE
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        // Hapus modal lama jika ada
        const existingModal = document.getElementById('actionSecurityModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Tambah modal baru
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        const modal = document.getElementById('actionSecurityModal');
        
        // Tampilkan modal
        setTimeout(() => {
            modal.style.display = 'flex';
        }, 10);
        
        // Event listeners
        document.getElementById('closeActionModal').addEventListener('click', () => {
            modal.remove();
            addAdminActivityLog(`Membatalkan aksi ${actionType}`, 'info');
        });
        
        document.getElementById('cancelAction').addEventListener('click', () => {
            modal.remove();
            addAdminActivityLog(`Membatalkan aksi ${actionType}`, 'info');
        });
        
        document.getElementById('confirmAction').addEventListener('click', () => {
            const enteredCode = document.getElementById('actionSecurityCode').value;
            const securityCheck = validateActionSecurity(actionType, enteredCode);
            
            if (securityCheck.success) {
                // Jalankan callback jika kode valid
                if (typeof callback === 'function') {
                    callback();
                }
                modal.remove();
            } else {
                alert(securityCheck.message);
                document.getElementById('actionSecurityCode').focus();
            }
        });
        
        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                addAdminActivityLog(`Membatalkan aksi ${actionType}`, 'info');
            }
        });
    }
    
    // Toggle switches
    const systemToggle = document.getElementById('systemToggle');
    const resultsToggle = document.getElementById('resultsToggle');
    
    if (systemToggle) {
        // Set initial state based on database
        systemToggle.checked = currentDatabase.system.status === 'active';
        
        systemToggle.addEventListener('change', function() {
            const status = this.checked ? 'diaktifkan' : 'dinonaktifkan';
            showNotification(`Sistem pemilihan ${status}`, this.checked ? 'success' : 'warning');
            
            // Update database
            currentDatabase.system.status = this.checked ? 'active' : 'inactive';
            saveDatabase();
            addAdminActivityLog(`Mengubah status sistem menjadi ${status}`, 'success');
        });
    }
    
    if (resultsToggle) {
        resultsToggle.addEventListener('change', function() {
            const status = this.checked ? 'ditampilkan' : 'disembunyikan';
            showNotification(`Hasil pemilihan ${status} untuk publik`, this.checked ? 'success' : 'info');
            addAdminActivityLog(`Mengubah tampilan hasil menjadi ${status}`, 'success');
        });
    }
    
    // Setting buttons
    const settingButtons = document.querySelectorAll('.btn-setting');
    settingButtons.forEach(button => {
        button.addEventListener('click', function() {
            const settingText = this.closest('.setting-item').querySelector('h4').textContent;
            
            if (settingText.includes('Tambah')) {
                showNotification('Fitur tambah pemilih akan membuka form input baru', 'info');
                addAdminActivityLog('Mengakses fitur tambah pemilih', 'info');
            } else if (settingText.includes('Ekspor')) {
                showNotification('Fitur ekspor data akan menghasilkan file CSV', 'info');
                addAdminActivityLog('Mengakses fitur ekspor data', 'info');
            }
        });
    });
    
    // View all activities button
    const viewAllButton = document.querySelector('.btn-view-all');
    if (viewAllButton) {
        viewAllButton.addEventListener('click', function() {
            showNotification('Fitur ini akan menampilkan semua log aktivitas', 'info');
            addAdminActivityLog('Mengakses semua log aktivitas', 'info');
        });
    }
    
    // Notification system
    function showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.admin-notification');
        existingNotifications.forEach(notification => {
            notification.remove();
        });
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `admin-notification admin-notification-${type}`;
        
        let icon = 'info-circle';
        if (type === 'success') icon = 'check-circle';
        if (type === 'warning') icon = 'exclamation-triangle';
        if (type === 'error') icon = 'times-circle';
        
        notification.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 5000);
        
        // Close button
        const closeButton = notification.querySelector('.notification-close');
        closeButton.addEventListener('click', function() {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        });
    }
    
    // Auto logout setelah timeout
    const sessionTimeout = currentDatabase.security_settings.session_timeout || 30;
    let timeoutWarningShown = false;
    
    function resetSessionTimer() {
        clearTimeout(window.sessionTimer);
        clearTimeout(window.sessionWarningTimer);
        timeoutWarningShown = false;
        
        // Set timer untuk warning (5 menit sebelum timeout)
        window.sessionWarningTimer = setTimeout(() => {
            showSessionWarning();
        }, (sessionTimeout - 5) * 60 * 1000);
        
        // Set timer untuk auto logout
        window.sessionTimer = setTimeout(() => {
            autoLogout();
        }, sessionTimeout * 60 * 1000);
    }
    
    function showSessionWarning() {
        if (timeoutWarningShown) return;
        
        timeoutWarningShown = true;
        const warningModalHTML = `
            <div class="modal-overlay" id="sessionWarningModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2><i class="fas fa-clock"></i> Peringatan Waktu Sesi</h2>
                    </div>
                    <div class="modal-body">
                        <div class="session-warning">
                            <i class="fas fa-exclamation-triangle"></i>
                            <h3>Sesi Anda Akan Berakhir</h3>
                            <p>Sesi admin akan berakhir dalam <strong id="countdown">5:00</strong> menit</p>
                            <p>Silakan simpan pekerjaan Anda atau perpanjang sesi.</p>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn-cancel" id="logoutNow">Logout Sekarang</button>
                        <button class="btn-confirm" id="extendSession">
                            <i class="fas fa-sync-alt"></i> Perpanjang Sesi
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', warningModalHTML);
        const modal = document.getElementById('sessionWarningModal');
        modal.style.display = 'flex';
        
        // Countdown timer
        let minutes = 4;
        let seconds = 59;
        const countdownElement = document.getElementById('countdown');
        
        const countdownInterval = setInterval(() => {
            if (seconds === 0) {
                if (minutes === 0) {
                    clearInterval(countdownInterval);
                    autoLogout();
                    return;
                }
                minutes--;
                seconds = 59;
            } else {
                seconds--;
            }
            
            countdownElement.textContent = 
                `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }, 1000);
        
        // Event listeners
        document.getElementById('logoutNow').addEventListener('click', () => {
            clearInterval(countdownInterval);
            modal.remove();
            sessionStorage.removeItem('currentAdmin');
            window.location.href = 'admin-login.html';
        });
        
        document.getElementById('extendSession').addEventListener('click', () => {
            clearInterval(countdownInterval);
            modal.remove();
            resetSessionTimer();
            showNotification('Sesi diperpanjang', 'success');
        });
    }
    
    function autoLogout() {
        addAdminActivityLog('Sesi berakhir secara otomatis', 'info');
        sessionStorage.removeItem('currentAdmin');
        alert('Sesi Anda telah berakhir karena tidak ada aktivitas.');
        window.location.href = 'admin-login.html';
    }
    
    // Reset timer pada aktivitas pengguna
    ['click', 'mousemove', 'keypress'].forEach(event => {
        document.addEventListener(event, resetSessionTimer);
    });
    
    // Start session timer
    resetSessionTimer();
    
    // Add notification styles dynamically if not already added
    if (!document.querySelector('#admin-notification-styles')) {
        const notificationStyles = document.createElement('style');
        notificationStyles.id = 'admin-notification-styles';
        notificationStyles.textContent = `
            .admin-notification {
                position: fixed;
                top: 20px;
                right: 20px;
                background-color: white;
                border-radius: 8px;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
                padding: 15px 20px;
                display: flex;
                align-items: center;
                gap: 15px;
                z-index: 10000;
                transform: translateX(150%);
                transition: transform 0.3s ease;
                max-width: 400px;
                border-left: 4px solid #3498db;
            }
            
            .admin-notification.show {
                transform: translateX(0);
            }
            
            .admin-notification-success {
                border-left-color: #27ae60;
            }
            
            .admin-notification-warning {
                border-left-color: #f39c12;
            }
            
            .admin-notification-error {
                border-left-color: #e74c3c;
            }
            
            .admin-notification i {
                font-size: 1.2rem;
            }
            
            .admin-notification-success i {
                color: #27ae60;
            }
            
            .admin-notification-warning i {
                color: #f39c12;
            }
            
            .admin-notification-error i {
                color: #e74c3c;
            }
            
            .admin-notification span {
                flex: 1;
                color: #333;
                font-weight: 500;
            }
            
            .notification-close {
                background: none;
                border: none;
                font-size: 1.5rem;
                color: #95a5a6;
                cursor: pointer;
                line-height: 1;
                padding: 0;
                width: 20px;
                height: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            @media (max-width: 768px) {
                .admin-notification {
                    left: 20px;
                    right: 20px;
                    max-width: none;
                }
            }
            
            /* Security Badge */
            .security-badge {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 5px 15px;
                background-color: #e8f4fc;
                color: var(--secondary-color);
                border-radius: 30px;
                font-size: 0.9rem;
                font-weight: 500;
                margin-left: 10px;
            }
            
            /* Session Warning Modal */
            .session-warning {
                text-align: center;
                padding: 20px;
            }
            
            .session-warning i {
                font-size: 3rem;
                color: #f39c12;
                margin-bottom: 15px;
            }
            
            #countdown {
                font-size: 2rem;
                font-weight: bold;
                color: #e74c3c;
                margin: 10px 0;
            }
        `;
        document.head.appendChild(notificationStyles);
    }
});