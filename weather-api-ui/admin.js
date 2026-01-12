// Admin Dashboard JavaScript - SIMPLIFIED

class AdminDashboard {
    constructor() {
        this.currentTab = 'users';
        this.users = [];
        this.logs = [];
        this.init();
    }
    
    init() {
        console.log('🔄 Admin Dashboard initializing...');
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Setup tabs
        this.setupTabs();
        
        // Load initial data
        this.loadDashboardData();
    }
    
    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
        
        // Refresh buttons
        const refreshUsersBtn = document.getElementById('refreshUsersBtn');
        if (refreshUsersBtn) {
            refreshUsersBtn.addEventListener('click', () => this.loadUsers());
        }
        
        const refreshLogsBtn = document.getElementById('refreshLogsBtn');
        if (refreshLogsBtn) {
            refreshLogsBtn.addEventListener('click', () => this.loadLogs());
        }
        
        // Export buttons
        const exportUsersBtn = document.getElementById('exportUsersBtn');
        if (exportUsersBtn) {
            exportUsersBtn.addEventListener('click', () => this.exportUsers());
        }
        
        const exportLogsBtn = document.getElementById('exportLogsBtn');
        if (exportLogsBtn) {
            exportLogsBtn.addEventListener('click', () => this.exportLogs());
        }
        
        // Logs limit select
        const logsLimit = document.getElementById('logsLimit');
        if (logsLimit) {
            logsLimit.addEventListener('change', () => this.loadLogs());
        }
    }
    
    setupTabs() {
        // Activate first tab by default
        this.switchTab('users');
    }
    
    switchTab(tabName) {
        this.currentTab = tabName;
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tabName) {
                btn.classList.add('active');
            }
        });
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
            if (content.id === `${tabName}Tab`) {
                content.classList.add('active');
            }
        });
        
        // Load data for the selected tab
        if (tabName === 'users') {
            this.loadUsers();
        } else if (tabName === 'logs') {
            this.loadLogs();
        }
    }
    
    async loadDashboardData() {
        try {
            await this.updateStats();
            await this.loadUsers();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showAlert('Failed to load dashboard data', 'error');
        }
    }
    
    async updateStats() {
        try {
            const usersResponse = await fetch('/api/admin/users');
            const usersData = await usersResponse.json();
            
            const logsResponse = await fetch('/api/admin/logs?limit=1000');
            const logsData = await logsResponse.json();
            
            // Update statistics
            const totalUsers = usersData.count || 0;
            const totalCalls = logsData.count || 0;
            
            // Count active today
            const now = new Date();
            const twentyFourHoursAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000));
            let activeToday = 0;
            
            if (usersData.users && Array.isArray(usersData.users)) {
                activeToday = usersData.users.filter(user => {
                    if (!user.lastAccess) return false;
                    const lastAccess = new Date(user.lastAccess);
                    return lastAccess > twentyFourHoursAgo;
                }).length;
            }
            
            // Update UI
            document.getElementById('totalUsers').textContent = totalUsers;
            document.getElementById('totalCalls').textContent = totalCalls;
            document.getElementById('activeToday').textContent = activeToday;
            
        } catch (error) {
            console.error('Error updating stats:', error);
        }
    }
    
    async loadUsers() {
        console.log('🔄 Loading users...');
        
        const usersTableBody = document.getElementById('usersTableBody');
        if (!usersTableBody) return;
        
        // Show loading
        usersTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="loading">
                    <i class="fas fa-spinner fa-spin"></i>
                    <div>Loading users...</div>
                </td>
            </tr>
        `;
        
        try {
            const response = await fetch('/api/admin/users');
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            
            console.log(`✅ Loaded ${data.users ? data.users.length : 0} users`);
            
            this.users = data.users || [];
            this.displayUsers(this.users);
            this.updateStats();
            
        } catch (error) {
            console.error('❌ Error loading users:', error);
            this.showAlert('Failed to load users: ' + error.message, 'error');
            
            usersTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        <i class="fas fa-exclamation-triangle"></i>
                        <div>Error loading users</div>
                        <small>${error.message}</small>
                    </td>
                </tr>
            `;
        }
    }
    
    displayUsers(users) {
        const usersTableBody = document.getElementById('usersTableBody');
        if (!usersTableBody) return;
        
        if (!users || users.length === 0) {
            usersTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        <i class="fas fa-users-slash"></i>
                        <div>No users found</div>
                        <small>Users will appear here when they request API keys</small>
                    </td>
                </tr>
            `;
            return;
        }
        
        let tableHTML = '';
        
        users.forEach((user, index) => {
            // Format dates
            const createdDate = user.createdAt ? 
                new Date(user.createdAt).toLocaleDateString() : 'N/A';
            
            const lastAccessDate = user.lastAccess ? 
                new Date(user.lastAccess).toLocaleString() : 'Never';
            
            // Shorten API key for display
            const shortKey = user.apiKey ? 
                `<span title="${user.apiKey}">${user.apiKey.substring(0, 10)}...</span>` : 'N/A';
            
            // Status badge
            const statusClass = user.status === 'active' ? 'status-active' : 
                              user.status === 'inactive' ? 'status-inactive' : 'status-pending';
            
            const statusText = user.status || 'active';
            
            // Alternate row colors
            const rowClass = index % 2 === 0 ? '' : 'style="background-color: #f8f9fa;"';
            
            tableHTML += `
                <tr ${rowClass}>
                    <td><strong>${user.name || 'N/A'}</strong></td>
                    <td><a href="mailto:${user.email}" style="color: #4361ee;">${user.email || 'N/A'}</a></td>
                    <td style="font-family: 'Courier New', monospace; font-size: 0.85rem;">
                        <code>${shortKey}</code>
                    </td>
                    <td><small>${createdDate}</small></td>
                    <td><small>${lastAccessDate}</small></td>
                    <td><span style="font-weight: bold; color: #4361ee;">${user.accessCount || 0}</span></td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                </tr>
            `;
        });
        
        usersTableBody.innerHTML = tableHTML;
    }
    
    async loadLogs() {
        console.log('🔄 Loading logs...');
        
        const logsTableBody = document.getElementById('logsTableBody');
        if (!logsTableBody) return;
        
        // Get limit from select
        const limitSelect = document.getElementById('logsLimit');
        const limit = limitSelect ? parseInt(limitSelect.value) : 50;
        
        // Show loading
        logsTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="loading">
                    <i class="fas fa-spinner fa-spin"></i>
                    <div>Loading logs...</div>
                </td>
            </tr>
        `;
        
        try {
            const response = await fetch(`/api/admin/logs?limit=${limit}`);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            
            console.log(`✅ Loaded ${data.logs ? data.logs.length : 0} logs`);
            
            this.logs = data.logs || [];
            this.displayLogs(this.logs);
            
        } catch (error) {
            console.error('❌ Error loading logs:', error);
            this.showAlert('Failed to load logs: ' + error.message, 'error');
            
            logsTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <i class="fas fa-exclamation-triangle"></i>
                        <div>Error loading logs</div>
                        <small>${error.message}</small>
                    </td>
                </tr>
            `;
        }
    }
    
    displayLogs(logs) {
        const logsTableBody = document.getElementById('logsTableBody');
        if (!logsTableBody) return;
        
        if (!logs || logs.length === 0) {
            logsTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <i class="fas fa-history"></i>
                        <div>No access logs found</div>
                        <small>Logs will appear here when users access the API</small>
                    </td>
                </tr>
            `;
            return;
        }
        
        let tableHTML = '';
        
        logs.forEach((log, index) => {
            // Format timestamp
            const timestamp = log.timestamp ? 
                new Date(log.timestamp).toLocaleString() : 'N/A';
            
            // Determine if demo user
            const isDemo = log.userId === 'demo_user';
            const userDisplay = isDemo ? 
                '<span style="color: #999; font-style: italic;">Demo User</span>' : 
                `<span title="${log.userId}">${log.userId?.substring(0, 8) || 'Unknown'}...</span>`;
            
            // IP address
            const ip = log.ipAddress || 'Unknown';
            
            // City with emoji based on weather
            let cityEmoji = '🌍';
            if (log.city) {
                if (log.city.toLowerCase().includes('jakarta')) cityEmoji = '🇮🇩';
                else if (log.city.toLowerCase().includes('london')) cityEmoji = '🇬🇧';
                else if (log.city.toLowerCase().includes('tokyo')) cityEmoji = '🇯🇵';
                else if (log.city.toLowerCase().includes('new york')) cityEmoji = '🇺🇸';
            }
            
            // Alternate row colors
            const rowClass = index % 2 === 0 ? '' : 'style="background-color: #f8f9fa;"';
            
            tableHTML += `
                <tr ${rowClass}>
                    <td><small>${timestamp}</small></td>
                    <td style="font-family: 'Courier New', monospace; font-size: 0.85rem;">
                        ${userDisplay}
                    </td>
                    <td><code style="background: #e9ecef; padding: 3px 8px; border-radius: 4px; font-size: 0.85rem;">${log.endpoint || '/api/weather'}</code></td>
                    <td><span style="display: inline-flex; align-items: center; gap: 5px; background: #e3f2fd; color: #1976d2; padding: 3px 10px; border-radius: 12px; font-size: 0.85rem;">${cityEmoji} ${log.city || 'N/A'}</span></td>
                    <td><small style="color: #666; font-family: monospace;">${ip}</small></td>
                </tr>
            `;
        });
        
        logsTableBody.innerHTML = tableHTML;
    }
    
    exportUsers() {
        if (this.users.length === 0) {
            this.showAlert('No users to export', 'info');
            return;
        }
        
        const csvContent = this.convertToCSV(this.users);
        this.downloadCSV(csvContent, 'weatherflow-users.csv');
        this.showAlert('Users exported successfully!', 'success');
    }
    
    exportLogs() {
        if (this.logs.length === 0) {
            this.showAlert('No logs to export', 'info');
            return;
        }
        
        const csvContent = this.convertToCSV(this.logs);
        this.downloadCSV(csvContent, 'weatherflow-logs.csv');
        this.showAlert('Logs exported successfully!', 'success');
    }
    
    convertToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csvRows = [];
        
        // Add header row
        csvRows.push(headers.join(','));
        
        // Add data rows
        for (const row of data) {
            const values = headers.map(header => {
                const escaped = ('' + row[header]).replace(/"/g, '""');
                return `"${escaped}"`;
            });
            csvRows.push(values.join(','));
        }
        
        return csvRows.join('\n');
    }
    
    downloadCSV(content, filename) {
        const blob = new Blob([content], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }
    
    showAlert(message, type = 'info') {
        const alertContainer = document.getElementById('alertContainer');
        if (!alertContainer) return;
        
        // Create alert element
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 
                              type === 'error' ? 'exclamation-circle' : 
                              'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        // Add to container
        alertContainer.appendChild(alertDiv);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Admin Dashboard starting...');
    
    // Check authentication
    const isLoggedIn = localStorage.getItem('adminLoggedIn');
    const adminToken = localStorage.getItem('adminToken');
    
    if (isLoggedIn !== 'true' || !adminToken) {
        // Not logged in, redirect to login
        window.location.href = 'admin.html';
        return;
    }
    
    // Initialize dashboard
    window.adminDashboard = new AdminDashboard();
});