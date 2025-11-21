// Enhanced Authentication functionality
document.addEventListener('DOMContentLoaded', function() {
    const authButtons = document.getElementById('authButtons');
    const userInfo = document.getElementById('userInfo');
    const userName = document.getElementById('userName');
    const logoutBtn = document.getElementById('logoutBtn');
    
    // Check if user is logged in
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    
    if (currentUser) {
        showUserInfo(currentUser);
        // Redirect to analysis page if trying to access auth pages
        redirectIfAuthenticated();
    } else {
        // Redirect to login if trying to access protected pages
        redirectIfUnauthenticated();
    }
    
    // Login form handling
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            
            // Simple validation
            if (!email || !password) {
                showNotification('Please fill in all fields', 'error');
                return;
            }
            
            // Check if user exists in registered users
            const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
            const user = registeredUsers.find(u => u.email === email && u.password === password);
            
            if (!user) {
                showNotification('Invalid email or password', 'error');
                return;
            }
            
            // Successful login
            const userSession = {
                name: user.name,
                email: user.email,
                organization: user.organization,
                loginTime: new Date().toISOString()
            };
            
            localStorage.setItem('currentUser', JSON.stringify(userSession));
            showUserInfo(userSession);
            showNotification('Login successful!', 'success');
            
            // Redirect to analysis page after short delay
            setTimeout(() => {
                window.location.href = 'analysis.html';
            }, 1000);
        });
    }
    
    // Registration form handling
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const name = document.getElementById('registerName').value;
            const organization = document.getElementById('registerOrganization').value;
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;
            const confirmPassword = document.getElementById('registerConfirmPassword').value;
            
            // Validation
            if (!name || !organization || !email || !password || !confirmPassword) {
                showNotification('Please fill in all fields', 'error');
                return;
            }
            
            if (password !== confirmPassword) {
                showNotification('Passwords do not match', 'error');
                return;
            }
            
            if (password.length < 8) {
                showNotification('Password must be at least 8 characters long', 'error');
                return;
            }
            
            if (!document.getElementById('acceptTerms').checked) {
                showNotification('Please accept the terms and conditions', 'error');
                return;
            }
            
            // Check if user already exists
            const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
            const existingUser = registeredUsers.find(u => u.email === email);
            
            if (existingUser) {
                showNotification('User with this email already exists', 'error');
                return;
            }
            
            // Register new user
            const newUser = {
                name: name,
                organization: organization,
                email: email,
                password: password, // In real app, this should be hashed
                registrationDate: new Date().toISOString()
            };
            
            registeredUsers.push(newUser);
            localStorage.setItem('registeredUsers', JSON.stringify(registeredUsers));
            
            // Auto-login after registration
            const userSession = {
                name: name,
                email: email,
                organization: organization,
                loginTime: new Date().toISOString()
            };
            
            localStorage.setItem('currentUser', JSON.stringify(userSession));
            showUserInfo(userSession);
            showNotification('Registration successful! Welcome to CipherTrace Analyzer', 'success');
            
            // Redirect to analysis page after short delay
            setTimeout(() => {
                window.location.href = 'analysis.html';
            }, 1500);
        });

        // Password strength indicator
        const passwordInput = document.getElementById('registerPassword');
        const strengthBar = document.querySelector('.strength-bar');
        const strengthText = document.querySelector('.strength-text');
        
        if (passwordInput && strengthBar && strengthText) {
            passwordInput.addEventListener('input', function() {
                const password = this.value;
                const strength = calculatePasswordStrength(password);
                
                strengthBar.style.width = `${strength.percentage}%`;
                strengthBar.style.background = strength.color;
                strengthText.textContent = strength.text;
                strengthText.style.color = strength.color;
            });
        }
    }
    
    // Logout functionality
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            if (currentUser) {
                showNotification(`Goodbye, ${currentUser.name}!`, 'info');
            }
            
            localStorage.removeItem('currentUser');
            hideUserInfo();
            
            // Redirect to home page after short delay
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        });
    }
    
    function showUserInfo(user) {
        if (authButtons) authButtons.style.display = 'none';
        if (userInfo) {
            userInfo.style.display = 'flex';
            // Update user avatar with initials
            const userAvatar = userInfo.querySelector('.user-avatar');
            if (userAvatar) {
                const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
                userAvatar.textContent = initials;
            }
        }
        if (userName) userName.textContent = user.name;
    }
    
    function hideUserInfo() {
        if (authButtons) authButtons.style.display = 'flex';
        if (userInfo) userInfo.style.display = 'none';
    }

    function calculatePasswordStrength(password) {
        let strength = 0;
        let feedback = [];
        
        // Length check
        if (password.length >= 8) strength += 25;
        if (password.length >= 12) strength += 15;
        
        // Character variety checks
        if (/[a-z]/.test(password)) strength += 10;
        if (/[A-Z]/.test(password)) strength += 10;
        if (/[0-9]/.test(password)) strength += 10;
        if (/[^a-zA-Z0-9]/.test(password)) strength += 10;
        
        // Common patterns penalty
        if (/(.)\1{2,}/.test(password)) strength -= 10; // Repeated characters
        if (/123|abc|qwerty|password/i.test(password)) strength -= 15; // Common sequences
        
        strength = Math.max(0, Math.min(100, strength));
        
        let color, text;
        if (strength < 40) {
            color = '#e74c3c';
            text = 'Weak';
        } else if (strength < 70) {
            color = '#f39c12';
            text = 'Medium';
        } else if (strength < 90) {
            color = '#3498db';
            text = 'Strong';
        } else {
            color = '#2ecc71';
            text = 'Very Strong';
        }
        
        return {
            percentage: strength,
            color: color,
            text: text
        };
    }

    function redirectIfAuthenticated() {
        // Pages that should redirect to analysis if already logged in
        const authPages = ['index.html', 'login.html', 'register.html'];
        const currentPage = window.location.pathname.split('/').pop();
        
        if (authPages.includes(currentPage)) {
            // Don't redirect from home page, only from login/register
            if (currentPage !== 'index.html') {
                showNotification('You are already logged in', 'info');
                setTimeout(() => {
                    window.location.href = 'analysis.html';
                }, 1000);
            }
        }
    }

    function redirectIfUnauthenticated() {
        // Pages that require authentication
        const protectedPages = [
            'analysis.html', 
            'malware-scan.html', 
            'recovery.html', 
            'reports.html',
            'history.html'
        ];
        
        const currentPage = window.location.pathname.split('/').pop();
        
        if (protectedPages.includes(currentPage)) {
            showNotification('Please log in to access this page', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1000);
        }
    }

    function showNotification(message, type = 'info') {
        // Use the navigation manager's notification system if available
        if (window.navigationManager && typeof window.navigationManager.showNotification === 'function') {
            window.navigationManager.showNotification(message, type);
        } else {
            // Fallback simple notification
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }
});