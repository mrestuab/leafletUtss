// Konfigurasi API
const API_URL = 'https://backend-leaftet-uts-yrqo.vercel.app/api/locations';

// Inisialisasi Map
let map;
let markers = [];
let tempMarker = null;
let isEditMode = false;

// Inisialisasi peta saat halaman dimuat
document.addEventListener('DOMContentLoaded', function() {
    initMap();
    loadLocations();
    setupEventListeners();
});

// Fungsi untuk inisialisasi peta Leaflet
function initMap() {
    // Buat peta dengan center di Indonesia (Jakarta)
    map = L.map('map').setView([-6.2088, 106.8456], 13);

    // Tambahkan tile layer dari OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);

    // Event listener untuk klik pada peta
    map.on('click', function(e) {
        const { lat, lng } = e.latlng;
        
        // Set koordinat ke form
        document.getElementById('latitude').value = lat.toFixed(6);
        document.getElementById('longitude').value = lng.toFixed(6);

        // Hapus marker temporary sebelumnya
        if (tempMarker) {
            map.removeLayer(tempMarker);
        }

        // Tambah marker temporary
        tempMarker = L.marker([lat, lng], {
            icon: L.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
            })
        }).addTo(map);

        tempMarker.bindPopup('Lokasi yang dipilih<br>Lat: ' + lat.toFixed(6) + '<br>Lng: ' + lng.toFixed(6)).openPopup();
    });
}

// Setup event listeners untuk form dan tombol
function setupEventListeners() {
    // Submit form
    document.getElementById('locationForm').addEventListener('submit', handleFormSubmit);

    // Tombol cancel
    document.getElementById('cancelBtn').addEventListener('click', resetForm);
}

// Handle submit form (Create atau Update)
async function handleFormSubmit(e) {
    e.preventDefault();

    const locationId = document.getElementById('locationId').value;
    const locationData = {
        name: document.getElementById('name').value,
        description: document.getElementById('description').value,
        category: document.getElementById('category').value,
        latitude: parseFloat(document.getElementById('latitude').value),
        longitude: parseFloat(document.getElementById('longitude').value)
    };

    try {
        let response;
        
        if (isEditMode && locationId) {
            // UPDATE
            response = await fetch(`${API_URL}/${locationId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(locationData)
            });
        } else {
            // CREATE
            response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(locationData)
            });
        }

        const result = await response.json();

        if (result.success) {
            alert(result.message);
            resetForm();
            loadLocations();
            
            // Hapus temporary marker
            if (tempMarker) {
                map.removeLayer(tempMarker);
                tempMarker = null;
            }
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Gagal menghubungi server. Pastikan backend sudah berjalan!');
    }
}

// Fungsi untuk load semua lokasi dari API
async function loadLocations() {
    try {
        const response = await fetch(API_URL);
        const result = await response.json();

        if (result.success) {
            displayLocations(result.data);
            displayMarkersOnMap(result.data);
            document.getElementById('locationCount').textContent = result.count;
        }
    } catch (error) {
        console.error('Error loading locations:', error);
        document.getElementById('locationsList').innerHTML = 
            '<div class="empty-state">Gagal memuat data. Pastikan backend sudah berjalan!</div>';
    }
}

// Tampilkan daftar lokasi di sidebar
function displayLocations(locations) {
    const listContainer = document.getElementById('locationsList');

    if (locations.length === 0) {
        listContainer.innerHTML = '<div class="empty-state">Belum ada lokasi tersimpan</div>';
        return;
    }

    listContainer.innerHTML = locations.map(location => `
        <div class="location-item">
            <div class="location-name">${location.name}</div>
            <div class="location-desc">${location.description || 'Tidak ada deskripsi'}</div>
            <div class="location-coords">Lat: ${location.latitude.toFixed(4)}, Lng: ${location.longitude.toFixed(4)}</div>
            <span class="location-category">${getCategoryLabel(location.category)}</span>
            <div class="location-actions">
                <button class="btn-small btn-view" onclick="viewLocation('${location._id}')">Lihat</button>
                <button class="btn-small btn-edit" onclick="editLocation('${location._id}')">Edit</button>
                <button class="btn-small btn-delete" onclick="deleteLocation('${location._id}')">Hapus</button>
            </div>
        </div>
    `).join('');
}

// Tampilkan markers di peta
function displayMarkersOnMap(locations) {
    // Hapus semua marker sebelumnya
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    // Tambah marker baru untuk setiap lokasi
    locations.forEach(location => {
        const marker = L.marker([location.latitude, location.longitude], {
            icon: getMarkerIcon(location.category)
        }).addTo(map);

        // Popup untuk marker
        const popupContent = `
            <b>${location.name}</b><br>
            ${location.description}<br>
            <small>${getCategoryLabel(location.category)}</small><br>
            <button onclick="editLocation('${location._id}')" style="margin-top:5px;">Edit</button>
            <button onclick="deleteLocation('${location._id}')" style="margin-top:5px;">Hapus</button>
        `;
        
        marker.bindPopup(popupContent);
        markers.push(marker);
    });
}

// Get marker icon berdasarkan kategori
function getMarkerIcon(category) {
    const colors = {
        restaurant: 'red',
        hotel: 'blue',
        tourist: 'green',
        shop: 'orange',
        other: 'grey'
    };

    const color = colors[category] || 'grey';

    return L.icon({
        iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });
}

// Get label kategori
function getCategoryLabel(category) {
    const labels = {
        restaurant: 'Restoran',
        hotel: 'Hotel',
        tourist: 'Wisata',
        shop: 'Toko',
        other: 'Lainnya'
    };
    return labels[category] || labels.other;
}

// Fungsi untuk melihat lokasi di peta
async function viewLocation(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        const result = await response.json();

        if (result.success) {
            const location = result.data;
            // Zoom ke lokasi
            map.setView([location.latitude, location.longitude], 16);
            
            // Buka popup marker
            markers.forEach(marker => {
                const markerLatLng = marker.getLatLng();
                if (markerLatLng.lat === location.latitude && markerLatLng.lng === location.longitude) {
                    marker.openPopup();
                }
            });
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Gagal memuat lokasi');
    }
}

// Fungsi untuk edit lokasi
async function editLocation(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        const result = await response.json();

        if (result.success) {
            const location = result.data;
            
            // Isi form dengan data lokasi
            document.getElementById('locationId').value = location._id;
            document.getElementById('name').value = location.name;
            document.getElementById('description').value = location.description;
            document.getElementById('category').value = location.category;
            document.getElementById('latitude').value = location.latitude;
            document.getElementById('longitude').value = location.longitude;

            // Update UI
            document.getElementById('form-title').textContent = 'Edit Lokasi';
            document.getElementById('submitBtn').innerHTML = 'Update Lokasi';
            document.getElementById('cancelBtn').style.display = 'block';
            isEditMode = true;

            // Zoom ke lokasi
            map.setView([location.latitude, location.longitude], 16);

            // Tambah marker temporary
            if (tempMarker) {
                map.removeLayer(tempMarker);
            }
            tempMarker = L.marker([location.latitude, location.longitude], {
                icon: L.icon({
                    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                    popupAnchor: [1, -34],
                    shadowSize: [41, 41]
                })
            }).addTo(map);

            // Scroll ke form
            document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Gagal memuat data lokasi');
    }
}

// Fungsi untuk delete lokasi
async function deleteLocation(id) {
    if (!confirm('Yakin ingin menghapus lokasi ini?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (result.success) {
            alert(result.message);
            loadLocations();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Gagal menghapus lokasi');
    }
}

// Reset form ke mode tambah baru
function resetForm() {
    document.getElementById('locationForm').reset();
    document.getElementById('locationId').value = '';
    document.getElementById('form-title').textContent = 'Tambah Lokasi Baru';
    document.getElementById('submitBtn').innerHTML = 'Tambah Lokasi';
    document.getElementById('cancelBtn').style.display = 'none';
    isEditMode = false;

    // Hapus temporary marker
    if (tempMarker) {
        map.removeLayer(tempMarker);
        tempMarker = null;
    }
}
