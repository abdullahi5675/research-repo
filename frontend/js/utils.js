// Check if user is logged in
function isLoggedIn() {
    return localStorage.getItem('token') !== null;
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// Make authenticated API calls
async function apiCall(url, options = {}) {
    const token = localStorage.getItem('token');

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(url, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'API call failed');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type}`;
    notification.textContent = message;
    notification.style.position = 'fixed';
    notification.style.top = '20px';
    notification.style.right = '20px';
    notification.style.zIndex = '9999';
    notification.style.minWidth = '300px';

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Load navigation
function loadNavigation() {
    const nav = document.querySelector('.navbar-menu');
    if (!nav) return;

    const user = getCurrentUser();
    let navHtml = '';

    if (user) {
        navHtml = `
            <a href="search.html">Search</a>
            ${user.role !== 'admin' ? '<a href="upload.html">Submit Project</a>' : ''}
            ${user.role !== 'admin' ? '<a href="user-dashboard.html">My Dashboard</a>' : ''}
            ${user.role === 'admin' ? '<a href="admin-dashboard.html">Administration</a>' : ''}
            <span>|</span>
            <span>${user.full_name || user.email}</span>
            <a href="#" onclick="logout()">Sign Out</a>
        `;
    } else {
        navHtml = `
            <a href="search.html">Browse Projects</a>
            <a href="login.html">Sign In</a>
            <a href="register.html">Register</a>
        `;
    }

    nav.innerHTML = navHtml;
}

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    loadNavigation();
});
