/**
 * Clompute - Main JavaScript File
 * Handles mobile menu, form validation, and general interactivity
 */

// Mobile Menu Toggle
function toggleMobileMenu() {
    const navLinks = document.getElementById('navLinks');
    if (navLinks) {
        navLinks.classList.toggle('active');
    }
}

// Close mobile menu when clicking on a link
document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            const navLinksContainer = document.getElementById('navLinks');
            if (navLinksContainer && navLinksContainer.classList.contains('active')) {
                navLinksContainer.classList.remove('active');
            }
        });
    });
});

// Close mobile menu when clicking outside
document.addEventListener('click', function(event) {
    const navLinks = document.getElementById('navLinks');
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    
    if (navLinks && navLinks.classList.contains('active')) {
        if (!navLinks.contains(event.target) && !mobileMenuBtn.contains(event.target)) {
            navLinks.classList.remove('active');
        }
    }
});

// Form validation helper
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validateForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return true;
    
    let isValid = true;
    const emailInput = form.querySelector('input[type="email"]');
    
    if (emailInput && emailInput.value) {
        if (!validateEmail(emailInput.value)) {
            isValid = false;
            emailInput.style.borderColor = 'var(--danger-color)';
        } else {
            emailInput.style.borderColor = '';
        }
    }
    
    return isValid;
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href === '#') return;
        
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Alert helper function
function showAlert(elementId, message, type) {
    const alert = document.getElementById(elementId);
    if (alert) {
        alert.textContent = message;
        alert.className = `alert alert-${type}`;
        alert.style.display = 'block';
        
        setTimeout(() => {
            alert.style.display = 'none';
        }, 5000);
    }
}

// API helper functions
const API = {
    baseURL: '/api',
    
    async request(endpoint, options = {}) {
        const url = this.baseURL + endpoint;
        const token = localStorage.getItem('authToken');
        
        const config = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` }),
                ...options.headers
            }
        };
        
        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'An error occurred');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },
    
    async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },
    
    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async patch(endpoint, data) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    },
    
    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};

// Authentication helper
const Auth = {
    async login(username, password) {
        try {
            const data = await API.post('/auth/login', { username, password });
            if (data.success) {
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                return { success: true, user: data.user };
            }
            return { success: false, error: data.error };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },
    
    async logout() {
        try {
            await API.post('/auth/logout');
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
        }
    },
    
    async verify() {
        try {
            const data = await API.get('/auth/verify');
            return data.authenticated;
        } catch (error) {
            return false;
        }
    },
    
    getToken() {
        return localStorage.getItem('authToken');
    },
    
    getUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    },
    
    isAuthenticated() {
        return !!this.getToken();
    }
};

// Support request helper
const Support = {
    async submitRequest(data) {
        return API.post('/support/request', data);
    },
    
    async getRequest(id) {
        return API.get(`/support/request/${id}`);
    }
};

// Payment helper
const Payment = {
    async createOrder(requestId, amount = 19) {
        return API.post('/payment/create-paypal-order', { request_id: requestId, amount });
    },
    
    async captureOrder(orderId) {
        return API.post('/payment/capture-paypal-order', { order_id: orderId });
    },
    
    async getStatus(paymentId) {
        return API.get(`/payment/status/${paymentId}`);
    }
};

// Posts helper (for blog/news)
const Posts = {
    async getAll(page = 1, limit = 10) {
        return API.get(`/posts?page=${page}&limit=${limit}`);
    },
    
    async get(slug) {
        return API.get(`/posts/${slug}`);
    }
};

// Admin helper
const Admin = {
    async getStats() {
        return API.get('/admin/stats');
    },
    
    async getSupportRequests(status = null, page = 1, limit = 20) {
        let url = `/admin/support-requests?page=${page}&limit=${limit}`;
        if (status) url += `&status=${status}`;
        return API.get(url);
    },
    
    async updateSupportRequest(id, data) {
        return API.patch(`/admin/support-requests/${id}`, data);
    },
    
    async getPayments(status = null, page = 1, limit = 20) {
        let url = `/admin/payments?page=${page}&limit=${limit}`;
        if (status) url += `&status=${status}`;
        return API.get(url);
    },
    
    async updatePayment(id, data) {
        return API.patch(`/admin/payments/${id}`, data);
    },
    
    async createPost(formData) {
        const token = Auth.getToken();
        const response = await fetch(`${API.baseURL}/posts`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        return response.json();
    },
    
    async getPosts(status = null, page = 1, limit = 20) {
        let url = `/posts/admin/all?page=${page}&limit=${limit}`;
        if (status) url += `&status=${status}`;
        return API.get(url);
    },
    
    async updatePost(id, formData) {
        const token = Auth.getToken();
        const response = await fetch(`${API.baseURL}/posts/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        return response.json();
    },
    
    async deletePost(id) {
        return API.delete(`/posts/${id}`);
    }
};

// Utility functions
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        API,
        Auth,
        Support,
        Payment,
        Posts,
        Admin,
        formatDate,
        formatCurrency,
        debounce
    };
}