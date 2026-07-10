
// ================= link to google sheets =================
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxbQkE4RlZvEB37RD_6AdlBLAk-D1FhoKktGuVxYjTftrjTiDEe3H5W5aBjP7sRwxCyDQ/exec";
// =================================================================

let products = [];
let sales = [];
let cart = [];

function showLoading(status) {
    const overlay = document.getElementById('loading-overlay');
    if(status) overlay.classList.remove('hidden');
    else overlay.classList.add('hidden');
}

// take data from google sheets and sync to local
async function syncDataFromSheets() {
    if(SCRIPT_URL.includes("SALIN_URL_WEB_APP")) return;
    showLoading(true);
    try {
        let response = await fetch(SCRIPT_URL);
        let data = await response.json();
        products = data.products;
        sales = data.sales;
        renderPOSProducts();
    } catch (err) {
        alert("Gagal sinkronisasi data dari awan! Periksa jaringan atau URL Apps Script kamu.");
    }
    showLoading(false);
}

// TEMA MANAGER
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'dark') { document.documentElement.classList.add('dark'); } 
    else { document.documentElement.classList.remove('dark'); }
    updateThemeIcons(savedTheme);
}
function toggleTheme() {
    let isDark = document.documentElement.classList.toggle('dark');
    let current = isDark ? 'dark' : 'light';
    localStorage.setItem('theme', current);
    updateThemeIcons(current);
}
function updateThemeIcons(theme) {
    document.getElementById('iconSun').style.display = theme === 'dark' ? 'block' : 'none';
    document.getElementById('iconMoon').style.display = theme === 'dark' ? 'none' : 'block';
}

// NAVIGATION TABS SWITCHER
function switchTab(tabName) {
    const tabs = ['pos', 'stok', 'laporan'];
    tabs.forEach(t => {
        document.getElementById(`tab-${t}`).classList.add('hidden');
        document.getElementById(`btn-tab-${t}`).className = "px-4 py-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer";
    });
    document.getElementById(`tab-${tabName}`).classList.remove('hidden');
    document.getElementById(`btn-tab-${tabName}`).className = "px-4 py-2 rounded-lg bg-white dark:bg-slate-700 shadow-xs font-bold text-indigo-600 dark:text-white cursor-pointer";
    
    if(tabName === 'pos') renderPOSProducts();
    if(tabName === 'stok') renderStockTable();
    if(tabName === 'laporan') renderLaporanData();
    lucide.createIcons();
}

// KASIR RENDER
function renderPOSProducts() {
    const grid = document.getElementById('pos-products-grid');
    const keyword = document.getElementById('searchPOS').value.toLowerCase();
    grid.innerHTML = '';
    const filtered = products.filter(p => p.name.toLowerCase().includes(keyword));

    filtered.forEach(p => {
        const outOfStock = p.stock <= 0;
        grid.innerHTML += `
            <div onclick="${!outOfStock ? `addToCart(${p.id})` : ''}" class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col justify-between shadow-xs ${outOfStock ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:border-indigo-500 active:scale-95'} transition-all">
                <div>
                    <span class="text-xs bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-md font-mono">Stok: ${p.stock}</span>
                    <h3 class="font-bold text-sm text-slate-900 dark:text-white mt-2 leading-tight">${p.name}</h3>
                </div>
                <div class="text-base font-bold text-indigo-600 dark:text-indigo-400 mt-4">Rp ${p.price.toLocaleString('id-ID')}</div>
            </div>
        `;
    });
    lucide.createIcons();
}

function addToCart(id) {
    const prod = products.find(p => p.id === id);
    const inCart = cart.find(item => item.id === id);
    if (inCart) {
        if(inCart.qty >= prod.stock) return alert('Kuantitas pesanan melebihi sisa stok gudang!');
        inCart.qty++;
    } else {
        cart.push({ ...prod, qty: 1 });
    }
    updateCartUI();
}

function changeCartQty(id, amount) {
    const item = cart.find(c => c.id === id);
    const prod = products.find(p => p.id === id);
    if(!item) return;
    item.qty += amount;
    if(item.qty > prod.stock) { alert('Stok tidak mencukupi!'); item.qty = prod.stock; }
    if(item.qty <= 0) { cart = cart.filter(c => c.id !== id); }
    updateCartUI();
}

function updateCartUI() {
    const list = document.getElementById('cart-list');
    const totalText = document.getElementById('pos-total-harga');
    if(cart.length === 0) {
        list.innerHTML = `<div class="text-center py-12 text-slate-400">Keranjang masih kosong.<br>Klik menu produk di sebelah kiri.</div>`;
        totalText.innerText = 'Rp 0';
        calculateChange();
        return;
    }
    list.innerHTML = '';
    let total = 0;
    cart.forEach(item => {
        const subtotal = item.price * item.qty;
        total += subtotal;
        list.innerHTML += `
            <div class="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                <div class="flex-1 min-w-0">
                    <div class="font-semibold text-xs truncate text-slate-900 dark:text-white">${item.name}</div>
                    <div class="text-xs text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">Rp ${subtotal.toLocaleString('id-ID')}</div>
                </div>
                <div class="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5">
                    <button onclick="changeCartQty(${item.id}, -1)" class="w-6 h-6 flex items-center justify-center font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md">-</button>
                    <span class="w-6 text-center text-xs font-mono font-bold">${item.qty}</span>
                    <button onclick="changeCartQty(${item.id}, 1)" class="w-6 h-6 flex items-center justify-center font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md">+</button>
                </div>
            </div>
        `;
    });
    totalText.innerText = `Rp ${total.toLocaleString('id-ID')}`;
    calculateChange();
}

function calculateChange() {
    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const cash = parseFloat(document.getElementById('pos-cash-input').value) || 0;
    const changeText = document.getElementById('pos-change-text');
    const change = cash - total;
    if(cash === 0) { changeText.innerText = 'Rp 0'; changeText.className = 'font-mono font-bold text-slate-900 dark:text-white'; } 
    else if (change >= 0) { changeText.innerText = `Rp ${change.toLocaleString('id-ID')}`; changeText.className = 'font-mono font-bold text-emerald-600 dark:text-emerald-400'; } 
    else { changeText.innerText = `- Rp ${Math.abs(change).toLocaleString('id-ID')} (Kurang)`; changeText.className = 'font-mono font-bold text-rose-500'; }
}

// KIRIM TRANSAKSI CHECKOUT KE GOOGLE SHEETS
async function processCheckout() {
    if(cart.length === 0) return alert('Keranjang belanja kosong!');
    const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const cash = parseFloat(document.getElementById('pos-cash-input').value) || 0;
    if(cash < total) return alert('Uang yang dibayarkan kurang dari total belanjaan!');

    showLoading(true);
    let notaProfit = 0;
    cart.forEach(item => { notaProfit += (item.price - item.cost) * item.qty; });

    let payload = {
        action: "checkout",
        id: 'INV-' + new Date().getTime(),
        time: new Date().toLocaleString('id-ID'),
        items: cart.map(i => `${i.name} (${i.qty}x)`).join(', '),
        total: total,
        profit: notaProfit,
        cartItems: cart
    };

    try {
        await fetch(SCRIPT_URL, { method: "POST", body: JSON.stringify(payload) });
        alert('Transaksi Berhasil Tercatat di Google Sheets!');
        cart = [];
        document.getElementById('pos-cash-input').value = '';
        updateCartUI();
        await syncDataFromSheets();
    } catch(e) {
        alert("Gagal mengirim data penjualan ke awan.");
    }
    showLoading(false);
}

// STOK BARANG 
function calculateProfitMargin() {
    const cost = parseFloat(document.getElementById('prod-cost').value) || 0;
    const price = parseFloat(document.getElementById('prod-price').value) || 0;
    const marginText = document.getElementById('prod-margin-preview');
    const diff = price - cost;
    marginText.innerText = `Rp ${diff.toLocaleString('id-ID')}`;
    marginText.className = diff >= 0 ? "font-bold text-emerald-600 dark:text-emerald-400 font-mono" : "font-bold text-rose-500 font-mono";
}

// TAMBAH & EDIT KE GOOGLE SHEETS
async function saveProduct() {
    const idInput = document.getElementById('edit-product-id').value;
    const name = document.getElementById('prod-name').value.trim();
    const cost = parseFloat(document.getElementById('prod-cost').value) || 0;
    const price = parseFloat(document.getElementById('prod-price').value) || 0;
    const stock = parseInt(document.getElementById('prod-stock').value) || 0;

    if(!name) return alert('Nama barang wajib diisi!');
    
    showLoading(true);
    let finalId = idInput ? parseInt(idInput) : (products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1);

    let payload = {
        action: "saveProduct",
        product: { id: finalId, name, cost, price, stock }
    };

    try {
        await fetch(SCRIPT_URL, { method: "POST", body: JSON.stringify(payload) });
        cancelEdit();
        await syncDataFromSheets();
        switchTab('stok');
    } catch(e) {
        alert("Gagal memperbarui produk ke Google Sheets.");
    }
    showLoading(false);
}

function renderStockTable() {
    const tbody = document.getElementById('stock-table-rows');
    tbody.innerHTML = '';
    products.forEach(p => {
        const margin = p.price - p.cost;
        tbody.innerHTML += `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300">
                <td class="p-3 font-semibold text-slate-900 dark:text-white">${p.name}</td>
                <td class="p-3 text-right font-mono">Rp ${p.cost.toLocaleString('id-ID')}</td>
                <td class="p-3 text-right font-mono">Rp ${p.price.toLocaleString('id-ID')}</td>
                <td class="p-3 text-right font-mono font-bold ${margin >= 0 ? 'text-emerald-600 dark:text-emerald-400':'text-rose-500'}">Rp ${margin.toLocaleString('id-ID')}</td>
                <td class="p-3 text-center font-mono font-bold">${p.stock}</td>
                <td class="p-3 text-center">
                    <button onclick="startEdit(${p.id})" class="p-1.5 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-lg cursor-pointer"><i data-lucide="edit-3" class="w-4 h-4"></i></button>
                </td>
            </tr>
        `;
    });
    lucide.createIcons();
}

function startEdit(id) {
    const p = products.find(prod => prod.id === id);
    if(!p) return;
    document.getElementById('edit-product-id').value = p.id;
    document.getElementById('prod-name').value = p.name;
    document.getElementById('prod-cost').value = p.cost;
    document.getElementById('prod-price').value = p.price;
    document.getElementById('prod-stock').value = p.stock;
    document.getElementById('form-stok-title').innerHTML = `<i data-lucide="edit" class="text-amber-500"></i> Ubah Data Produk`;
    document.getElementById('btn-cancel-edit').classList.remove('hidden');
    calculateProfitMargin();
    lucide.createIcons();
}

function cancelEdit() {
    document.getElementById('edit-product-id').value = '';
    document.getElementById('prod-name').value = '';
    document.getElementById('prod-cost').value = '';
    document.getElementById('prod-price').value = '';
    document.getElementById('prod-stock').value = '';
    document.getElementById('form-stok-title').innerHTML = `<i data-lucide="plus-circle" class="text-indigo-500"></i> Tambah Produk Baru`;
    document.getElementById('btn-cancel-edit').classList.add('hidden');
    calculateProfitMargin();
    lucide.createIcons();
}

// LAPORAN DATA
function renderLaporanData() {
    const tbody = document.getElementById('report-table-rows');
    tbody.innerHTML = '';
    let totalOmzet = 0; let totalProfit = 0;

    sales.forEach((sale, index) => { // Tambahkan parameter index di sini
        totalOmzet += sale.total;
        totalProfit += sale.profit;
        tbody.innerHTML += `
            <tr class="text-slate-700 dark:text-slate-300 border-b border-slate-800/40">
                <td class="p-3 text-xs text-slate-400 font-mono">${sale.time}</td>
                <td class="p-3 font-medium text-slate-900 dark:text-white max-w-xs truncate">${sale.items}</td>
                <td class="p-3 text-right font-mono font-semibold">Rp ${sale.total.toLocaleString('id-ID')}</td>
                <td class="p-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">Rp ${sale.profit.toLocaleString('id-ID')}</td>
                <td class="p-3 text-center">
                    <button onclick="printNotaLangsung(${index})" class="p-1.5 text-indigo-400 hover:text-indigo-300 hover:bg-slate-800 rounded-lg cursor-pointer transition" title="Cetak Nota">
                        <i data-lucide="printer" class="w-4 h-4"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    document.getElementById('report-omzet').innerText = `Rp ${totalOmzet.toLocaleString('id-ID')}`;
    document.getElementById('report-profit').innerText = `Rp ${totalProfit.toLocaleString('id-ID')}`;
    document.getElementById('report-count').innerText = `${sales.length} Transaksi`;

    if(sales.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-slate-400">Belum ada transaksi di cloud.</td></tr>`;
    }
    lucide.createIcons(); // Memastikan icon printer ter-render sempurna
}

// RUNNER
window.onload = async function() {
    initTheme();
    await syncDataFromSheets();
};

//Print nota langsung dari laporan
function printNotaLangsung(index) {
    const sale = sales[index];
    if (!sale) return;

    const printArea = document.getElementById('print-nota-area');
    
    // Pecah rincian barang belanjaan untuk format struk vertikal
    // Mengubah "Kopi Arabika (2x), Kopi Luwak (1x)" menjadi baris terpisah
    const itemsArray = sale.items.split(', ');
    let itemsRows = '';
    itemsArray.forEach(item => {
        itemsRows += `<div style="display: flex; justify-content: space-between; margin: 2px 0;"><span>${item}</span></div>`;
    });

    printArea.innerHTML = `
        <div style="text-align: center; font-weight: bold; font-size: 16px;">SMARTKASIR CLOUD</div>
        <div style="text-align: center; font-size: 11px; color: #555;">Nota Riwayat Penjualan resmi</div>
        <div style="text-align: center;">--------------------------------</div>
        <div style="font-size: 12px; margin: 5px 0;">
            ID Nota : ${sale.id}<br>
            Waktu   : ${sale.time}<br>
            Status  : LUNAS / SELESAI
        </div>
        <div style="text-align: center;">--------------------------------</div>
        <div style="font-size: 12px;">
            ${itemsRows}
        </div>
        <div style="text-align: center;">--------------------------------</div>
        <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 14px; margin-top: 5px;">
            <span>TOTAL BAYAR:</span>
            <span>Rp ${sale.total.toLocaleString('id-ID')}</span>
        </div>
        <div style="text-align: center; margin-top: 15px; font-size: 11px;">
            Terima kasih telah berbelanja!
        </div>
    `;

    // Jalankan perintah print bawaan browser/sistem OS
    window.print();
}