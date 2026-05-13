let map;

function initializeMap() {
    const mapContainer = document.getElementById('map-container');
    if (!mapContainer) return;

    // Default coordinates (India center)
    map = L.map('map-container').setView([20.5937, 78.9629], 4);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);

    // Load all approved lands
    loadLandsOnMap();
}

async function loadLandsOnMap() {
    if (!map) return;

    try {
        const response = await fetch(`${API_BASE_URL}/gis/all-lands`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const geoJson = await response.json();

        L.geoJSON(geoJson, {
            pointToLayer: (feature, latlng) => {
                return L.circleMarker(latlng, {
                    color: '#0066cc',
                    radius: 6,
                    opacity: 0.8,
                    fillOpacity: 0.6
                });
            },
            onEachFeature: (feature, layer) => {
                const popup = `
                    <strong>${feature.properties.propertyId}</strong><br>
                    Owner: ${feature.properties.owner}<br>
                    Address: ${feature.properties.address}<br>
                    Status: ${feature.properties.status}
                `;
                layer.bindPopup(popup);
            }
        }).addTo(map);
    } catch (error) {
        console.error('Error loading lands on map:', error);
    }
}

function goToSection(sectionId) {
    document.querySelectorAll('.section').forEach(el => {
        el.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');

    if (sectionId === 'map') {
        setTimeout(() => {
            if (map) map.invalidateSize();
        }, 100);
    }
}