document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginError = document.getElementById('login-error');
    const registerError = document.getElementById('register-error');

    // Token management
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

    // Update navigation bar on all pages (single clean auth element)
    function updateNav() {
        const links = document.querySelector('.nav-links');
        if (!links) return;

        // Find or create the single auth navigation item
        let authLi = document.getElementById('nav-auth')?.parentElement || document.getElementById('nav-auth-state');
        if (!authLi) {
            authLi = document.createElement('li');
            authLi.id = 'nav-auth-state';
            links.appendChild(authLi);
        } else {
            authLi.id = 'nav-auth-state';
        }

        const isAuthPage = window.location.pathname.includes('auth.html');

        if (token && storedUser) {
            authLi.innerHTML = `
                <div style="display: inline-flex; align-items: center; gap: 8px; margin-left: 5px;">
                    <a href="portfolio.html" style="display: flex; align-items: center; gap: 6px; font-weight: 600; color: var(--primary-color);">
                        <i class="fas fa-user-circle"></i> ${storedUser.name}
                    </a>
                    <a href="#" id="logout-btn" style="color: #ef4444; font-size: 0.9rem; margin-left: 4px;" title="Logout">
                        <i class="fas fa-sign-out-alt"></i>
                    </a>
                </div>
            `;

            const logoutBtn = document.getElementById('logout-btn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', async (e) => {
                    e.preventDefault();
                    try {
                        await fetch('/api/auth/logout', {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${token}` }
                        });
                    } catch (err) {
                        console.error('Logout error', err);
                    }
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = 'auth.html';
                });
            }
        } else {
            authLi.innerHTML = `<a href="auth.html"${isAuthPage ? ' class="active"' : ''} id="nav-auth"><i class="fas fa-sign-in-alt"></i> Login</a>`;
        }
    }

    updateNav();

    // Login submit handler
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (loginError) loginError.style.display = 'none';
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                
                if (res.ok && data.token) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    window.location.href = 'index.html';
                } else {
                    if (loginError) {
                        loginError.textContent = data.error || 'Login failed';
                        loginError.style.display = 'block';
                    }
                }
            } catch (err) {
                if (loginError) {
                    loginError.textContent = 'Network error. Try again.';
                    loginError.style.display = 'block';
                }
            }
        });
    }

    // Register submit handler
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (registerError) registerError.style.display = 'none';
            const name = document.getElementById('register-name').value;
            const email = document.getElementById('register-email').value;
            const password = document.getElementById('register-password').value;

            try {
                const res = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    // Automatically log in after registration
                    const loginRes = await fetch('/api/auth/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                    });
                    const loginData = await loginRes.json();
                    if (loginRes.ok && loginData.token) {
                        localStorage.setItem('token', loginData.token);
                        localStorage.setItem('user', JSON.stringify(loginData.user));
                        window.location.href = 'index.html';
                        return;
                    }

                    // Fallback to switching to login form
                    if (typeof toggleAuth === 'function') toggleAuth('login');
                    const loginEmailInput = document.getElementById('login-email');
                    if (loginEmailInput) loginEmailInput.value = email;
                    alert('Registration successful! Please log in.');
                } else {
                    if (registerError) {
                        registerError.textContent = data.error || 'Registration failed';
                        registerError.style.display = 'block';
                    }
                }
            } catch (err) {
                if (registerError) {
                    registerError.textContent = 'Network error. Try again.';
                    registerError.style.display = 'block';
                }
            }
        });
    }
});

// Helper for protected routes
window.requireAuth = function() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'auth.html';
    }
    return token;
};

// Helper for auth fetch
window.fetchAuth = async function(url, options = {}) {
    const token = window.requireAuth();
    if (!token) return null;
    
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...(options.headers || {})
    };
    
    return fetch(url, { ...options, headers });
};
