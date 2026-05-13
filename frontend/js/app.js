const API_BASE_URL = 'http://localhost:5000/api';
let authToken = localStorage.getItem('authToken');
let currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        showMainSection();
        loadDashboard();
        initializeMap();
    } else {
        showAuthSection();
    }
});

// Tab switching
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-link').forEach(el => el.classList.remove('active'));
    
    document.getElementById(`${tabName}-tab`).classList.add('active');
    event.target.classList.add('active');
}

// Auth handlers
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            showAlert(data.error, 'danger');
            return;
        }

        authToken = data.token;
        currentUser = data.user;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        showAlert('Login successful!', 'success');
        showMainSection();
        loadDashboard();
    } catch (error) {
        showAlert('Login failed: ' + error.message, 'danger');
    }
}

async function handleRegister(event) {
    event.preventDefault();
    
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const name = document.getElementById('reg-name').value;
    const phone = document.getElementById('reg-phone').value;
    const role = document.getElementById('reg-role').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, name, phone, role })
        });

        const data = await response.json();

        if (!response.ok) {
            showAlert(data.error, 'danger');
            return;
        }

        authToken = data.token;
        currentUser = data.user;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        showAlert('Registration successful!', 'success');
        showMainSection();
        loadDashboard();
    } catch (error) {
        showAlert('Registration failed: ' + error.message, 'danger');
    }
}

function logout() {
    authToken = null;
    currentUser = {};
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    
    showAuthSection();
    showAlert('Logged out successfully', 'success');
}

// UI helpers
function showAuthSection() {
    document.getElementById('auth-section').style.display = 'block';
    document.getElementById('main-section').style.display = 'none';
}

function showMainSection() {
    document.getElementById('auth-section').style.display = 'none';
    document.getElementById('main-section').style.display = 'block';
}

function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    const container = document.querySelector('.container') || document.body;
    container.insertBefore(alertDiv, container.firstChild);
    
    setTimeout(() => alertDiv.remove(), 5000);
}

// Dashboard
async function loadDashboard() {
    document.getElementById('dashboard').classList.add('active');
    
    try {
        const response = await fetch(`${API_BASE_URL}/land/nearby/0/0/1000`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const lands = await response.json();

        const approved = lands.filter(l => l.verificationStatus === 'approved').length;
        const pending = lands.filter(l => l.verificationStatus === 'pending').length;

        document.getElementById('total-lands').textContent = lands.length;
        document.getElementById('pending-lands').textContent = pending;
        document.getElementById('approved-lands').textContent = approved;
        document.getElementById('blockchain-status').textContent = 'Connected ✓';
    } catch (error) {
        console.error('Dashboard error:', error);
        document.getElementById('blockchain-status').textContent = 'Disconnected ✗';
    }
}

// Land Registration
async function handleLandRegistration(event) {
    event.preventDefault();

    const formData = {
        propertyId: document.getElementById('property-id').value,
        ownerName: document.getElementById('owner-name').value,
        phone: document.getElementById('owner-phone').value,
        area: {
            value: parseFloat(document.getElementById('land-area').value),
            unit: 'sqm'
        },
        address: {
            street: document.getElementById('street').value,
            city: document.getElementById('city').value,
            state: document.getElementById('state').value,
            zipCode: document.getElementById('zipcode').value,
            country: 'India'
        },
        coordinates: {
            latitude: parseFloat(document.getElementById('latitude').value),
            longitude: parseFloat(document.getElementById('longitude').value)
        },
        mapData: {
            bounds: {
                north: parseFloat(document.getElementById('latitude').value) + 0.01,
                south: parseFloat(document.getElementById('latitude').value) - 0.01,
                east: parseFloat(document.getElementById('longitude').value) + 0.01,
                west: parseFloat(document.getElementById('longitude').value) - 0.01
            }
        }
    };

    try {
        const response = await fetch(`${API_BASE_URL}/land/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (!response.ok) {
            showAlert(data.error, 'danger');
            return;
        }

        showAlert('Land registered successfully!', 'success');
        document.getElementById('land-form').reset();

        // Upload documents
        const fileInput = document.getElementById('documents');
        if (fileInput.files.length > 0) {
            for (let file of fileInput.files) {
                uploadDocument(data.land.id, file);
            }
        }
    } catch (error) {
        showAlert('Registration failed: ' + error.message, 'danger');
    }
}

async function uploadDocument(propertyId, file) {
    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch(`${API_BASE_URL}/ipfs/upload/${propertyId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` },
            body: formData
        });

        const data = await response.json();
        showAlert(`Document uploaded: ${data.ipfsHash}`, 'success');
    } catch (error) {
        showAlert('Document upload failed: ' + error.message, 'danger');
    }
}

// File input handler
document.addEventListener('change', (e) => {
    if (e.target.id === 'documents') {
        const fileList = document.getElementById('file-list');
        fileList.innerHTML = '';
        fileList.classList.add('show');

        for (let file of e.target.files) {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            fileItem.innerHTML = `
                <span>${file.name} (${(file.size / 1024).toFixed(2)} KB)</span>
                <span>✓</span>
            `;
            fileList.appendChild(fileItem);
        }
    }
});

// Sketch canvas functionality
const canvas = document.getElementById('sketch-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let isDrawing = false;

if (canvas) {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    canvas.addEventListener('mousedown', () => isDrawing = true);
    canvas.addEventListener('mouseup', () => isDrawing = false);
    canvas.addEventListener('mousemove', (e) => {
        if (!isDrawing) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 1, y + 1);
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#333';
        ctx.stroke();
    });
}

function clearSketch() {
    if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
}

function downloadSketch() {
    if (canvas) {
        const link = document.createElement('a');
        link.href = canvas.toDataURL();
        link.download = 'sketch.png';
        link.click();
    }
}

// Search nearby lands
async function searchNearby() {
    const radius = document.getElementById('search-radius').value;
    
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const { latitude, longitude } = position.coords;

            try {
                const response = await fetch(
                    `${API_BASE_URL}/land/nearby/${longitude}/${latitude}/${radius}`,
                    { headers: { 'Authorization': `Bearer ${authToken}` } }
                );

                const lands = await response.json();
                showAlert(`Found ${lands.length} lands nearby`, 'success');
                
                // Update map
                if (window.map) {
                    lands.forEach(land => {
                        L.circleMarker(
                            [land.location.coordinates[1], land.location.coordinates[0]],
                            { color: 'blue', radius: 5 }
                        ).addTo(window.map)
                        .bindPopup(land.propertyId);
                    });
                }
            } catch (error) {
                showAlert('Search failed: ' + error.message, 'danger');
            }
        });
    }
}