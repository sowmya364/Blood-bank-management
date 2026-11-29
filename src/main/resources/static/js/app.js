/* LifeLine Blood Bank - frontend controller for all pages */

let csrfToken = null;

async function ensureCsrfToken() {
    const data = await api('/api/auth/csrf');
    csrfToken = data.token;
    return csrfToken;
}

async function api(path, options = {}) {
    const method = options.method || 'GET';
    const headers = { 'Accept': 'application/json' };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (method !== 'GET' && method !== 'HEAD') {
        if (!csrfToken) await ensureCsrfToken();
        headers['X-XSRF-TOKEN'] = csrfToken;
    }

    const response = await fetch(path, {
        method,
        headers,
        credentials: 'same-origin',
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });
    const text = await response.text();
    let data;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = { message: text }; }

    if (!response.ok) {
        let message = (data && (data.message || data.error)) || 'Request failed (' + response.status + ')';
        if (data && data.fieldErrors && Object.keys(data.fieldErrors).length) {
            message += ' — ' + Object.values(data.fieldErrors).join(', ');
        }
        const error = new Error(message);
        error.status = response.status;
        throw error;
    }
    return data;
}

function showAlert(message, type = 'success') {
    const box = document.getElementById('alertBox');
    if (!box) return;
    box.className = 'alert alert-' + type + ' show';
    box.textContent = message;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function esc(value) {
    return String(value === null || value === undefined ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtDate(value) {
    if (!value) return '—';
    if (String(value).length === 10) return value;
    const date = new Date(value);
    return isNaN(date.getTime()) ? value : date.toLocaleString();
}

function badge(status) {
    const map = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger', FULFILLED: 'primary' };
    return '<span class="badge bg-' + (map[status] || 'secondary') + ' badge-status">' + esc(status) + '</span>';
}

function emptyRow(columns, message) {
    return '<tr><td colspan="' + columns + '" class="text-center text-muted py-4">' + esc(message) + '</td></tr>';
}

function rolePath(role) {
    if (role === 'ADMIN') return '/admin/dashboard.html';
    if (role === 'DONOR') return '/donor/dashboard.html';
    if (role === 'HOSPITAL') return '/hospital/dashboard.html';
    return '/index.html';
}

async function loadBloodGroups() {
    const groups = await api('/api/public/blood-groups');
    document.querySelectorAll('select[data-groups]').forEach(select => {
        const placeholder = select.dataset.placeholder || 'Select...';
        select.innerHTML = '<option value="">' + esc(placeholder) + '</option>' + groups.map(group =>
            '<option value="' + esc(group.code) + '">' + esc(group.code) + ' — ' + esc(group.name) + '</option>').join('');
    });
    return groups;
}

async function initDashboard(expectedRole) {
    let me;
    try {
        me = await api('/api/auth/me');
    } catch (error) {
        window.location.href = '/login.html';
        return null;
    }
    if (me.role !== expectedRole) {
        window.location.href = rolePath(me.role);
        return null;
    }
    await ensureCsrfToken();
    document.getElementById('userLabel').textContent = me.email;
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
        window.location.href = '/index.html';
    });
    return me;
}

/* ---------- Login ---------- */
async function initLogin() {
    try { await ensureCsrfToken(); } catch (e) { /* token is fetched again on first POST */ }
    document.getElementById('loginForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            const result = await api('/api/auth/login', {
                method: 'POST',
                body: { email: document.getElementById('email').value.trim(), password: document.getElementById('password').value }
            });
            window.location.href = rolePath(result.role);
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    });
}

/* ---------- Registration ---------- */
async function initRegister() {
    await ensureCsrfToken();
    await loadBloodGroups();
    document.getElementById('donorForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            await api('/api/auth/register/donor', {
                method: 'POST',
                body: {
                    fullName: document.getElementById('fullName').value.trim(),
                    email: document.getElementById('regEmail').value.trim(),
                    password: document.getElementById('regPassword').value,
                    phone: document.getElementById('regPhone').value.trim(),
                    address: document.getElementById('regAddress').value.trim(),
                    city: document.getElementById('regCity').value.trim(),
                    bloodGroup: document.getElementById('regBloodGroup').value,
                    dateOfBirth: document.getElementById('regDob').value || null
                }
            });
            showAlert('Registration successful. Please sign in.', 'success');
            setTimeout(() => window.location.href = '/login.html', 1200);
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    });

    document.getElementById('hospitalForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            await api('/api/auth/register/hospital', {
                method: 'POST',
                body: {
                    name: document.getElementById('hospName').value.trim(),
                    licenseNumber: document.getElementById('licenseNumber').value.trim(),
                    email: document.getElementById('regHospEmail').value.trim(),
                    password: document.getElementById('regHospPassword').value,
                    contactPerson: document.getElementById('contactPerson').value.trim(),
                    phone: document.getElementById('hospPhone').value.trim(),
                    city: document.getElementById('hospCity').value.trim(),
                    address: document.getElementById('hospAddress').value.trim()
                }
            });
            showAlert('Hospital registered. Please sign in.', 'success');
            setTimeout(() => window.location.href = '/login.html', 1200);
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    });
}

/* ---------- Admin ---------- */
async function initAdmin() {
    const me = await initDashboard('ADMIN');
    if (!me) return;
    await loadBloodGroups();
    await Promise.all([loadOverview(), loadDonors(), loadHospitals(), loadInventory(), loadRequests(), loadDonations()]);

    document.getElementById('inventoryForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            const code = document.getElementById('invGroup').value;
            const result = await api('/api/admin/inventory/' + encodeURIComponent(code), {
                method: 'PUT', body: { units: Number(document.getElementById('invUnits').value) }
            });
            showAlert(result.bloodGroup + ' stock updated to ' + result.unitsAvailable + ' units.');
            await Promise.all([loadInventory(), loadOverview()]);
        } catch (error) { showAlert(error.message, 'danger'); }
    });

    document.getElementById('requestsBody').addEventListener('click', async event => {
        const button = event.target.closest('.decideRequestBtn');
        if (!button) return;
        const row = button.closest('tr');
        try {
            const result = await api('/api/admin/requests/' + button.dataset.id + '/decision', {
                method: 'POST',
                body: {
                    status: row.querySelector('.decision-select').value,
                    remarks: row.querySelector('.decision-remarks').value.trim() || null
                }
            });
            showAlert('Request #' + result.id + ' marked ' + result.status + '.');
            await Promise.all([loadRequests(), loadOverview()]);
        } catch (error) { showAlert(error.message, 'danger'); }
    });

    document.getElementById('donationsBody').addEventListener('click', async event => {
        const button = event.target.closest('.decideDonationBtn');
        if (!button) return;
        const row = button.closest('tr');
        try {
            const result = await api('/api/admin/donations/' + button.dataset.id + '/decision', {
                method: 'POST',
                body: {
                    status: row.querySelector('.decision-select').value,
                    notes: row.querySelector('.decision-remarks').value.trim() || null
                }
            });
            showAlert('Donation #' + result.id + ' marked ' + result.status + '.');
            await Promise.all([loadDonations(), loadOverview()]);
        } catch (error) { showAlert(error.message, 'danger'); }
    });

    setupAdminEdit();
}

async function loadOverview() {
    const data = await api('/api/admin/dashboard');
    document.getElementById('statDonors').textContent = data.totalDonors;
    document.getElementById('statHospitals').textContent = data.totalHospitals;
    document.getElementById('statPending').textContent = data.pendingRequests;
    document.getElementById('statApproved').textContent = data.approvedRequests;
    document.getElementById('statDonations').textContent = data.totalDonations;
    document.getElementById('statUnits').textContent = data.totalBloodUnits;
}

let adminDonors = [];
let adminHospitals = [];

async function loadDonors() {
    adminDonors = await api('/api/admin/donors');
    const body = document.getElementById('donorsBody');
    body.innerHTML = adminDonors.length ? adminDonors.map(donor =>
        '<tr><td>' + esc(donor.fullName) + '</td><td>' + esc(donor.email) + '</td><td><strong>' + esc(donor.bloodGroup) +
        '</strong></td><td>' + esc(donor.city) + '</td><td>' + (donor.available ? '✅' : '—') +
        '</td><td><button class="btn btn-sm btn-outline-bb edit-donor" data-id="' + donor.id + '">Edit</button> ' +
        '<button class="btn btn-sm btn-outline-danger delete-donor" data-id="' + donor.id + '">Delete</button></td></tr>').join('')
        : emptyRow(6, 'No donors registered yet');
}

async function loadHospitals() {
    adminHospitals = await api('/api/admin/hospitals');
    const body = document.getElementById('hospitalsBody');
    body.innerHTML = adminHospitals.length ? adminHospitals.map(hospital =>
        '<tr><td>' + esc(hospital.name) + '</td><td>' + esc(hospital.licenseNumber) + '</td><td>' + esc(hospital.city) +
        '</td><td>' + esc(hospital.contactPerson) + ' / ' + esc(hospital.phone) +
        '</td><td><button class="btn btn-sm btn-outline-bb edit-hospital" data-id="' + hospital.id + '">Edit</button> ' +
        '<button class="btn btn-sm btn-outline-danger delete-hospital" data-id="' + hospital.id + '">Delete</button></td></tr>').join('')
        : emptyRow(5, 'No hospitals registered yet');
}

async function loadInventory() {
    const rows = await api('/api/admin/inventory');
    document.getElementById('inventoryBody').innerHTML = rows.map(item =>
        '<tr><td><strong>' + esc(item.bloodGroup) + '</strong></td><td>' + item.unitsAvailable +
        '</td><td>' + fmtDate(item.updatedAt) + '</td></tr>').join('');
}

async function loadRequests() {
    const rows = await api('/api/admin/requests');
    const body = document.getElementById('requestsBody');
    body.innerHTML = rows.length ? rows.map(item =>
        '<tr><td>#' + item.id + '</td><td>' + esc(item.hospitalName) + '</td><td>' + esc(item.bloodGroup) +
        '</td><td>' + item.units + '</td><td>' + esc(item.urgency) + '</td><td>' + badge(item.status) + '</td><td>' +
        (item.status === 'PENDING'
            ? '<div class="d-flex gap-1"><select class="form-select form-select-sm decision-select"><option>APPROVED</option><option>REJECTED</option></select>' +
              '<input class="form-control form-control-sm decision-remarks" placeholder="Remarks">' +
              '<button class="btn btn-sm btn-bb decideRequestBtn" data-id="' + item.id + '">Decide</button></div>'
            : esc(item.remarks || '—')) + '</td></tr>').join('')
        : emptyRow(7, 'No blood requests yet');
}

async function loadDonations() {
    const rows = await api('/api/admin/donations');
    const body = document.getElementById('donationsBody');
    body.innerHTML = rows.length ? rows.map(item =>
        '<tr><td>#' + item.id + '</td><td>' + esc(item.donorName) + '</td><td>' + esc(item.bloodGroup) +
        '</td><td>' + item.units + '</td><td>' + fmtDate(item.donationDate) + '</td><td>' + badge(item.status) + '</td><td>' +
        (item.status === 'PENDING'
            ? '<div class="d-flex gap-1"><select class="form-select form-select-sm decision-select"><option>APPROVED</option><option>REJECTED</option></select>' +
              '<input class="form-control form-control-sm decision-remarks" placeholder="Notes">' +
              '<button class="btn btn-sm btn-bb decideDonationBtn" data-id="' + item.id + '">Decide</button></div>'
            : esc(item.notes || '—')) + '</td></tr>').join('')
        : emptyRow(7, 'No donation records yet');
}

function setupAdminEdit() {
    document.getElementById('donorsBody').addEventListener('click', async event => {
        const deleteButton = event.target.closest('.delete-donor');
        if (deleteButton && confirm('Delete this donor?')) {
            try {
                await api('/api/admin/donors/' + deleteButton.dataset.id, { method: 'DELETE' });
                showAlert('Donor deleted.');
                await Promise.all([loadDonors(), loadOverview()]);
            } catch (error) { showAlert(error.message, 'danger'); }
            return;
        }
        const editButton = event.target.closest('.edit-donor');
        if (editButton) {
            const donor = adminDonors.find(item => item.id === Number(editButton.dataset.id));
            openEditModal('Donor', [
                ['fullName', 'Full name', donor.fullName], ['phone', 'Phone', donor.phone],
                ['city', 'City', donor.city], ['address', 'Address', donor.address],
                ['bloodGroup', 'Blood group', donor.bloodGroup, 'select'], ['dateOfBirth', 'Date of birth', donor.dateOfBirth, 'date']
            ], '/api/admin/donors/' + donor.id, loadDonors);
        }
    });

    document.getElementById('hospitalsBody').addEventListener('click', async event => {
        const deleteButton = event.target.closest('.delete-hospital');
        if (deleteButton && confirm('Delete this hospital?')) {
            try {
                await api('/api/admin/hospitals/' + deleteButton.dataset.id, { method: 'DELETE' });
                showAlert('Hospital deleted.');
                await Promise.all([loadHospitals(), loadOverview()]);
            } catch (error) { showAlert(error.message, 'danger'); }
            return;
        }
        const editButton = event.target.closest('.edit-hospital');
        if (editButton) {
            const hospital = adminHospitals.find(item => item.id === Number(editButton.dataset.id));
            openEditModal('Hospital', [
                ['name', 'Hospital name', hospital.name], ['licenseNumber', 'License number', hospital.licenseNumber],
                ['contactPerson', 'Contact person', hospital.contactPerson], ['phone', 'Phone', hospital.phone],
                ['city', 'City', hospital.city], ['address', 'Address', hospital.address]
            ], '/api/admin/hospitals/' + hospital.id, loadHospitals);
        }
    });
}

function openEditModal(title, fields, url, reload) {
    document.getElementById('editTitle').textContent = 'Edit ' + title;
    document.getElementById('editFields').innerHTML = fields.map(field => {
        const key = field[0], label = field[1], value = field[2] || '', kind = field[3] || 'text';
        if (kind === 'select') {
            const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
            return '<div class="col-md-6"><label class="form-label">' + esc(label) + '</label><select class="form-select" data-field="' + key + '">' +
                groups.map(group => '<option value="' + group + '"' + (group === value ? ' selected' : '') + '>' + group + '</option>').join('') + '</select></div>';
        }
        return '<div class="col-md-6"><label class="form-label">' + esc(label) + '</label><input type="' + kind +
            '" class="form-control" data-field="' + key + '" value="' + esc(value) + '"></div>';
    }).join('');

    const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('editModal'));
    modal.show();

    document.getElementById('editSave').onclick = async () => {
        const body = {};
        document.querySelectorAll('#editFields [data-field]').forEach(input => { body[input.dataset.field] = input.value.trim() || null; });
        try {
            await api(url, { method: 'PUT', body });
            modal.hide();
            showAlert(title + ' updated.');
            await Promise.all([reload(), loadOverview()]);
        } catch (error) { showAlert(error.message, 'danger'); }
    };
}

/* ---------- Donor ---------- */
async function initDonor() {
    const me = await initDashboard('DONOR');
    if (!me) return;
    await loadBloodGroups();
    document.getElementById('donDate').value = new Date().toISOString().slice(0, 10);
    await Promise.all([loadDonorProfile(me.email), loadDonationHistory()]);

    document.getElementById('profileForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            await api('/api/donor/profile', {
                method: 'PUT',
                body: {
                    fullName: document.getElementById('fullName').value.trim(),
                    phone: document.getElementById('phone').value.trim(),
                    address: document.getElementById('address').value.trim(),
                    city: document.getElementById('city').value.trim(),
                    bloodGroup: document.getElementById('bloodGroup').value,
                    dateOfBirth: document.getElementById('dob').value || null
                }
            });
            showAlert('Profile saved successfully.');
        } catch (error) { showAlert(error.message, 'danger'); }
    });

    document.getElementById('availabilityForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            await api('/api/donor/availability', {
                method: 'POST', body: { available: document.getElementById('available').checked }
            });
            showAlert('Availability updated.');
        } catch (error) { showAlert(error.message, 'danger'); }
    });

    document.getElementById('donationForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            await api('/api/donor/donations', {
                method: 'POST',
                body: {
                    bloodGroup: document.getElementById('donGroup').value,
                    units: Number(document.getElementById('donUnits').value),
                    donationDate: document.getElementById('donDate').value,
                    notes: document.getElementById('donNotes').value.trim() || null
                }
            });
            showAlert('Donation submitted for admin approval.');
            document.getElementById('donationForm').reset();
            document.getElementById('donDate').value = new Date().toISOString().slice(0, 10);
            await loadDonationHistory();
        } catch (error) { showAlert(error.message, 'danger'); }
    });
}

async function loadDonorProfile(email) {
    const profile = await api('/api/donor/profile');
    document.getElementById('profileEmail').value = email;
    document.getElementById('fullName').value = profile.fullName;
    document.getElementById('phone').value = profile.phone;
    document.getElementById('address').value = profile.address;
    document.getElementById('city').value = profile.city;
    document.getElementById('bloodGroup').value = profile.bloodGroup;
    document.getElementById('dob').value = profile.dateOfBirth || '';
    document.getElementById('available').checked = profile.available;
}

async function loadDonationHistory() {
    const rows = await api('/api/donor/donations');
    document.getElementById('donationHistoryBody').innerHTML = rows.length ? rows.map(item =>
        '<tr><td>#' + item.id + '</td><td>' + esc(item.bloodGroup) + '</td><td>' + item.units + '</td><td>' +
        fmtDate(item.donationDate) + '</td><td>' + badge(item.status) + '</td><td>' + esc(item.notes || '—') + '</td></tr>').join('')
        : emptyRow(6, 'No donations recorded yet');
}

/* ---------- Hospital ---------- */
async function initHospital() {
    const me = await initDashboard('HOSPITAL');
    if (!me) return;
    await loadBloodGroups();
    await Promise.all([loadHospitalProfile(), loadHospitalInventory('/api/hospital/inventory'), loadMyRequests()]);

    document.getElementById('searchForm').addEventListener('submit', async event => {
        event.preventDefault();
        const group = document.getElementById('searchGroup').value;
        await loadHospitalInventory('/api/hospital/inventory' + (group ? '?bloodGroup=' + encodeURIComponent(group) : ''));
    });

    document.getElementById('requestForm').addEventListener('submit', async event => {
        event.preventDefault();
        try {
            const result = await api('/api/hospital/requests', {
                method: 'POST',
                body: {
                    bloodGroup: document.getElementById('reqGroup').value,
                    units: Number(document.getElementById('reqUnits').value),
                    urgency: document.getElementById('reqUrgency').value
                }
            });
            showAlert('Request #' + result.id + ' submitted. Status: ' + result.status + '.');
            document.getElementById('requestForm').reset();
            await loadMyRequests();
        } catch (error) { showAlert(error.message, 'danger'); }
    });
}

async function loadHospitalProfile() {
    const profile = await api('/api/hospital/profile');
    document.getElementById('hospitalName').textContent = profile.name;
    document.getElementById('hospitalInfo').textContent = profile.address + ', ' + profile.city + ' · ' + profile.contactPerson + ' · ' + profile.phone;
}

async function loadHospitalInventory(url) {
    const rows = await api(url);
    document.getElementById('inventoryResults').innerHTML = rows.length ? rows.map(item =>
        '<tr><td><strong>' + esc(item.bloodGroup) + '</strong></td><td>' + item.unitsAvailable +
        '</td><td>' + fmtDate(item.updatedAt) + '</td></tr>').join('')
        : emptyRow(3, 'No stock information available');
}

async function loadMyRequests() {
    const rows = await api('/api/hospital/requests');
    document.getElementById('myRequestsBody').innerHTML = rows.length ? rows.map(item =>
        '<tr><td>#' + item.id + '</td><td>' + esc(item.bloodGroup) + '</td><td>' + item.units + '</td><td>' +
        esc(item.urgency) + '</td><td>' + badge(item.status) + '</td><td>' + fmtDate(item.requestDate) +
        '</td><td>' + esc(item.remarks || '—') + '</td></tr>').join('')
        : emptyRow(7, 'No requests submitted yet');
}

/* ---------- Bootstrap ---------- */
document.addEventListener('DOMContentLoaded', async () => {
    const page = document.body.dataset.page;
    const path = window.location.pathname;
    try {
        if (page === 'admin') await initAdmin();
        else if (page === 'donor') await initDonor();
        else if (page === 'hospital') await initHospital();
        else if (path.endsWith('login.html') || path === '/login') await initLogin();
        else if (path.endsWith('register.html') || path === '/register') await initRegister();
    } catch (error) {
        showAlert(error.message, 'danger');
    }
});
