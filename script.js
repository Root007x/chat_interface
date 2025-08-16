// API configuration
const API_URL = 'https://root007x-ai-agent.hf.space';
const REGISTER_URL = `${API_URL}/register`;
const TOKEN_URL = `${API_URL}/token`;
const TASK_URL = `${API_URL}/task`;
let accessToken = localStorage.getItem('accessToken');

// Message Templates
function createUserMessage(text) {
    return `
        <div class="message user-message">
            <div class="message-content">
                <div class="text">${text}</div>
            </div>
        </div>
    `;
}

function createAIMessage(text) {
    return `
        <div class="message ai-message">
            <div class="message-content">
                <div class="text">${text}</div>
            </div>
        </div>
    `;
}

// Scroll chat to bottom
function scrollToBottom() {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// DOM Elements
const authSection = document.getElementById('authSection');
const taskSection = document.getElementById('taskSection');
const registerForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');
const taskForm = document.getElementById('taskForm');
const logoutBtn = document.getElementById('logoutBtn');
const chatMessages = document.getElementById('chatMessages');
const taskInput = document.getElementById('taskInput');

// Check authentication status on load
function checkAuth() {
    const token = localStorage.getItem('accessToken');
    
    if (token) {
        try {
            // Basic JWT expiration check
            const payload = JSON.parse(atob(token.split('.')[1]));
            if (payload.exp * 1000 > Date.now()) {
                accessToken = token;
                authSection.classList.add('d-none');
                taskSection.classList.remove('d-none');
                return;
            }
        } catch (e) {
            console.error('Invalid token format');
        }
        // Token expired or invalid
        localStorage.removeItem('accessToken');
    }
    
    // No token or invalid token
    accessToken = null;
    authSection.classList.remove('d-none');
    taskSection.classList.add('d-none');
}

// Register Handler
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

    try {
        const response = await fetch(REGISTER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, email, password })
        });

        if (response.ok) {
            alert('Registration successful! Please login.');
            registerForm.reset();
        } else {
            const error = await response.json();
            alert(`Registration failed: ${error.detail}`);
        }
    } catch (error) {
        alert('Registration failed: ' + error.message);
    }
});

// Login Handler
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const submitButton = loginForm.querySelector('button[type="submit"]');
    
    // Disable form while processing
    submitButton.disabled = true;
    submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Logging in...';

    try {
        const response = await fetch(TOKEN_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`
        });

        if (response.ok) {
            const data = await response.json();
            accessToken = data.access_token;
            localStorage.setItem('accessToken', accessToken);
            checkAuth();
            loginForm.reset();
            // Clear any existing messages when logging in
            const chatMessages = document.getElementById('chatMessages');
            chatMessages.innerHTML = `
                <div class="message system-message text-center">
                    <p class="mb-0">Welcome! How can I assist you today?</p>
                </div>
            `;
        } else {
            alert('Login failed. Please check your credentials.');
        }
    } catch (error) {
        alert('Login failed: ' + error.message);
    }
});

// Chat Form Handler
taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = taskInput.value.trim();
    if (!message) return;

    // Disable input and button while processing
    const submitButton = taskForm.querySelector('button[type="submit"]');
    taskInput.disabled = true;
    submitButton.disabled = true;

    try {
        // Add user message to chat
        chatMessages.insertAdjacentHTML('beforeend', createUserMessage(message));
        scrollToBottom();
        taskInput.value = '';

        // Add loading message
        const loadingMessage = document.createElement('div');
        loadingMessage.className = 'message ai-message';
        loadingMessage.innerHTML = `
            <div class="message-content">
                <div class="text">
                    <div class="spinner-border spinner-border-sm" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    Thinking...
                </div>
            </div>
        `;
        chatMessages.appendChild(loadingMessage);
        scrollToBottom();

        // Send request to API
        const response = await fetch(TASK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            },
            body: JSON.stringify({ task: message })
        });

        // Remove loading message
        loadingMessage.remove();

        if (response.ok) {
            const data = await response.json();
            // Add AI response to chat
            let aiResponse = data.response;
            if (typeof data === 'object' && !data.response) {
                // If the response is a direct object, stringify it nicely
                aiResponse = JSON.stringify(data, null, 2);
            }
            chatMessages.insertAdjacentHTML('beforeend', createAIMessage(aiResponse));
            scrollToBottom();
        } else {
            if (response.status === 401) {
                // Token expired
                localStorage.removeItem('accessToken');
                checkAuth();
                alert('Session expired. Please login again.');
            } else {
                throw new Error('Failed to get response');
            }
        }
    } catch (error) {
        console.error('Error:', error);
        chatMessages.insertAdjacentHTML('beforeend', createAIMessage('Sorry, I encountered an error. Please try again.'));
        scrollToBottom();
    } finally {
        // Re-enable input and button
        taskInput.disabled = false;
        submitButton.disabled = false;
        taskInput.focus();
    }
});

// Logout Handler
logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('accessToken');
    accessToken = null;
    checkAuth();
    responseArea.textContent = '';
});

// Initialize authentication check
checkAuth();
