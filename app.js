const STORAGE_PROD = "glamourvault_productos_v1";
const STORAGE_PED = "glamourvault_pedidos_v1";

const CATALOGO_INICIAL = [
    { id: 1, codigo: "GV-001", nombre: "Base Liquida Cobertura Mate", categoria: "Rostro", tono: "Beige Natural 03", precio: 18.50, stock: 14, vencimiento: "2027-08" },
    { id: 2, codigo: "GV-002", nombre: "Labial Velvet Larga Duracion", categoria: "Labios", tono: "Rosa Nude 12", precio: 9.00, stock: 22, vencimiento: "2027-05" },
    { id: 3, codigo: "GV-003", nombre: "Paleta de Sombras Sunset Glow", categoria: "Ojos", tono: "12 Tonos Calidos", precio: 24.00, stock: 8, vencimiento: "2028-01" },
    { id: 4, codigo: "GV-004", nombre: "Rubor Compacto Sedoso", categoria: "Rostro", tono: "Durazno Suave 02", precio: 11.50, stock: 16, vencimiento: "2027-11" },
    { id: 5, codigo: "GV-005", nombre: "Mascara de Pestanas Volumen Extremo", categoria: "Ojos", tono: "Negro Intenso", precio: 13.00, stock: 19, vencimiento: "2027-04" },
    { id: 6, codigo: "GV-006", nombre: "Serum Hidratante Acido Hialuronico", categoria: "Skincare", tono: "30 ml", precio: 21.00, stock: 10, vencimiento: "2027-09" },
    { id: 7, codigo: "GV-007", nombre: "Set de Brochas Profesionales x8", categoria: "Accesorios", tono: "Rose Gold", precio: 26.50, stock: 6, vencimiento: "N/A" },
    { id: 8, codigo: "GV-008", nombre: "Brillo Labial Hidratante Glossy", categoria: "Labios", tono: "Cristal Shimmer", precio: 8.50, stock: 25, vencimiento: "2027-06" }
];

let productos = [];
let carrito = [];
let pedidos = [];

document.addEventListener("DOMContentLoaded", async () => {
    await inicializarDatos();
    configurarNavegacion();
    configurarEventos();
    renderizarTodo();
});

async function inicializarDatos() {
    const guardados = localStorage.getItem(STORAGE_PROD);
    if (guardados) {
        productos = JSON.parse(guardados);
    } else {
        try {
            const resp = await fetch("data.json");
            productos = resp.ok ? await resp.json() : structuredClone(CATALOGO_INICIAL);
        } catch {
            productos = structuredClone(CATALOGO_INICIAL);
        }
        guardarProductos();
    }
    pedidos = JSON.parse(localStorage.getItem(STORAGE_PED) || "[]");
}

function guardarProductos() {
    localStorage.setItem(STORAGE_PROD, JSON.stringify(productos));
}

function guardarPedidos() {
    localStorage.setItem(STORAGE_PED, JSON.stringify(pedidos));
}

function configurarNavegacion() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
            btn.classList.add("active");
            document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
        });
    });
}

function configurarEventos() {
    document.getElementById("buscador").addEventListener("input", renderizarCatalogo);
    document.getElementById("filtro-categoria").addEventListener("change", renderizarCatalogo);

    document.getElementById("form-pedido").addEventListener("submit", e => {
        e.preventDefault();
        procesarPedido();
    });

    document.getElementById("form-producto").addEventListener("submit", e => {
        e.preventDefault();
        guardarFormularioProducto();
    });

    document.getElementById("btn-cancelar-edicion").addEventListener("click", limpiarFormularioProducto);

    document.getElementById("btn-restaurar-datos").addEventListener("click", () => {
        productos = structuredClone(CATALOGO_INICIAL);
        carrito = [];
        guardarProductos();
        renderizarTodo();
        mostrarAviso("Catálogo base restaurado.");
    });

    document.getElementById("btn-limpiar-pedidos").addEventListener("click", () => {
        pedidos = [];
        guardarPedidos();
        renderizarPedidos();
        mostrarAviso("Historial de pedidos eliminado.");
    });
}

function renderizarTodo() {
    renderizarCatalogo();
    renderizarCarrito();
    renderizarPedidos();
    renderizarInventario();
}

function renderizarCatalogo() {
    const texto = document.getElementById("buscador").value.toLowerCase().trim();
    const categoria = document.getElementById("filtro-categoria").value;
    const grid = document.getElementById("grid-productos");

    const filtrados = productos.filter(p => {
        const coincideCat = categoria === "TODAS" || p.categoria === categoria;
        const coincideTxt = p.nombre.toLowerCase().includes(texto) ||
                            p.codigo.toLowerCase().includes(texto) ||
                            p.tono.toLowerCase().includes(texto);
        return coincideCat && coincideTxt;
    });

    grid.innerHTML = filtrados.map(p => {
        let claseStock = "stock-ok";
        let textoStock = "Disponible: " + p.stock;
        if (p.stock === 0) {
            claseStock = "stock-out";
            textoStock = "Agotado";
        } else if (p.stock <= 5) {
            claseStock = "stock-low";
            textoStock = "Pocas unidades: " + p.stock;
        }

        return `
            <article class="card">
                <div>
                    <span class="badge">${p.categoria} · ${p.codigo}</span>
                    <h3>${p.nombre}</h3>
                    <p class="meta">Tono/Pres.: ${p.tono}</p>
                    <p class="meta">Vencimiento: ${p.vencimiento}</p>
                </div>
                <div>
                    <div class="price-row">
                        <span class="price">$${p.precio.toFixed(2)}</span>
                        <span class="${claseStock}">${textoStock}</span>
                    </div>
                    <button class="btn-primary" style="margin-top:10px" ${p.stock === 0 ? "disabled" : ""} onclick="agregarAlCarrito(${p.id})">
                        ${p.stock === 0 ? "Sin Stock" : "Agregar al Pedido"}
                    </button>
                </div>
            </article>
        `;
    }).join("");
}

function agregarAlCarrito(idProducto) {
    const prod = productos.find(p => p.id === idProducto);
    if (!prod || prod.stock <= 0) return;

    const existente = carrito.find(item => item.id === idProducto);
    if (existente) {
        if (existente.cantidad >= prod.stock) {
            mostrarAviso("No hay más unidades disponibles en stock.");
            return;
        }
        existente.cantidad++;
    } else {
        carrito.push({ id: prod.id, codigo: prod.codigo, nombre: prod.nombre, precio: prod.precio, cantidad: 1 });
    }
    renderizarCarrito();
}

function cambiarCantidad(idProducto, delta) {
    const idx = carrito.findIndex(i => i.id === idProducto);
    if (idx === -1) return;

    const prod = productos.find(p => p.id === idProducto);
    const nueva = carrito[idx].cantidad + delta;

    if (nueva <= 0) {
        carrito.splice(idx, 1);
    } else if (prod && nueva <= prod.stock) {
        carrito[idx].cantidad = nueva;
    } else {
        mostrarAviso("Supera el inventario disponible.");
    }
    renderizarCarrito();
}

function renderizarCarrito() {
    const contenedor = document.getElementById("lista-carrito");
    if (carrito.length === 0) {
        contenedor.innerHTML = "<p class='meta'>Aún no hay productos agregados.</p>";
    } else {
        contenedor.innerHTML = carrito.map(item => `
            <div class="cart-item">
                <div>
                    <strong>${item.nombre}</strong><br>
                    <span>$${item.precio.toFixed(2)} c/u</span>
                </div>
                <div class="qty-controls">
                    <button class="qty-btn" onclick="cambiarCantidad(${item.id}, -1)">-</button>
                    <span>${item.cantidad}</span>
                    <button class="qty-btn" onclick="cambiarCantidad(${item.id}, 1)">+</button>
                </div>
            </div>
        `).join("");
    }

    const subtotal = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
    const iva = subtotal * 0.16;
    const total = subtotal + iva;

    document.getElementById("subtotal-txt").textContent = "$" + subtotal.toFixed(2);
    document.getElementById("iva-txt").textContent = "$" + iva.toFixed(2);
    document.getElementById("total-txt").textContent = "$" + total.toFixed(2);
}

function procesarPedido() {
    if (carrito.length === 0) {
        mostrarAviso("Agrega al menos un producto al pedido.");
        return;
    }

    const cliente = document.getElementById("cliente-nombre").value.trim();
    const telefono = document.getElementById("cliente-telefono").value.trim();
    const metodo = document.getElementById("metodo-pago").value;

    for (const item of carrito) {
        const prod = productos.find(p => p.id === item.id);
        if (!prod || prod.stock < item.cantidad) {
            mostrarAviso("Stock insuficiente para " + item.nombre);
            return;
        }
    }

    carrito.forEach(item => {
        const prod = productos.find(p => p.id === item.id);
        prod.stock -= item.cantidad;
    });

    const subtotal = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
    const iva = subtotal * 0.16;
    const total = subtotal + iva;

    const nuevoPedido = {
        numero: "PED-" + String(pedidos.length + 1).padStart(4, "0"),
        fecha: new Date().toLocaleString("es-VE"),
        cliente,
        telefono,
        metodo,
        items: structuredClone(carrito),
        subtotal,
        iva,
        total
    };

    pedidos.unshift(nuevoPedido);
    guardarProductos();
    guardarPedidos();
    descargarReciboTxt(nuevoPedido);

    carrito = [];
    document.getElementById("form-pedido").reset();
    renderizarTodo();
    mostrarAviso("Pedido confirmado y recibo descargado.");
}

function descargarReciboTxt(pedido) {
    const lineas = [
        "==========================================",
        "       GLAMOURVAULT - RECIBO DE VENTA     ",
        "==========================================",
        "Pedido:   " + pedido.numero,
        "Fecha:    " + pedido.fecha,
        "Clienta:  " + pedido.cliente,
        "Telefono: " + pedido.telefono,
        "Pago:     " + pedido.metodo,
        "------------------------------------------",
        "DETALLE:"
    ];

    pedido.items.forEach(i => {
        lineas.push(`${i.codigo} | ${i.nombre} x${i.cantidad} -> $${(i.precio * i.cantidad).toFixed(2)}`);
    });

    lineas.push("------------------------------------------");
    lineas.push("Subtotal: $" + pedido.subtotal.toFixed(2));
    lineas.push("IVA 16%:  $" + pedido.iva.toFixed(2));
    lineas.push("TOTAL:    $" + pedido.total.toFixed(2));
    lineas.push("==========================================");

    const blob = new Blob([lineas.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = pedido.numero + "_GlamourVault.txt";
    a.click();
    URL.revokeObjectURL(url);
}

function renderizarPedidos() {
    document.getElementById("count-pedidos").textContent = pedidos.length;
    const tbody = document.getElementById("tabla-pedidos");

    if (pedidos.length === 0) {
        tbody.innerHTML = "<tr><td colspan='8'>No hay pedidos registrados todavía.</td></tr>";
        return;
    }

    tbody.innerHTML = pedidos.map((p, index) => `
        <tr>
            <td><strong>${p.numero}</strong></td>
            <td>${p.fecha}</td>
            <td>${p.cliente}</td>
            <td>${p.telefono}</td>
            <td>${p.metodo}</td>
            <td>${p.items.map(i => i.nombre + " (x" + i.cantidad + ")").join(", ")}</td>
            <td><strong>$${p.total.toFixed(2)}</strong></td>
            <td><button class="btn-outline" onclick="descargarReciboTxt(pedidos[${index}])">Recibo</button></td>
        </tr>
    `).join("");
}

function renderizarInventario() {
    const tbody = document.getElementById("tabla-inventario");
    tbody.innerHTML = productos.map(p => `
        <tr>
            <td>${p.codigo}</td>
            <td>${p.nombre}</td>
            <td>${p.categoria}</td>
            <td>${p.tono}</td>
            <td>$${p.precio.toFixed(2)}</td>
            <td><strong>${p.stock}</strong></td>
            <td>${p.vencimiento}</td>
            <td>
                <button class="btn-edit" onclick="editarProducto(${p.id})">Editar</button>
                <button class="btn-danger" onclick="eliminarProducto(${p.id})">Eliminar</button>
            </td>
        </tr>
    `).join("");
}

function guardarFormularioProducto() {
    const idEdit = document.getElementById("prod-id").value;
    const codigo = document.getElementById("prod-codigo").value.trim();
    const nombre = document.getElementById("prod-nombre").value.trim();
    const categoria = document.getElementById("prod-categoria").value;
    const tono = document.getElementById("prod-tono").value.trim();
    const precio = parseFloat(document.getElementById("prod-precio").value);
    const stock = parseInt(document.getElementById("prod-stock").value, 10);
    const vencimiento = document.getElementById("prod-vencimiento").value.trim();

    if (idEdit) {
        const prod = productos.find(p => p.id === Number(idEdit));
        if (prod) {
            Object.assign(prod, { codigo, nombre, categoria, tono, precio, stock, vencimiento });
        }
        mostrarAviso("Producto actualizado.");
    } else {
        const nuevoId = productos.length ? Math.max(...productos.map(p => p.id)) + 1 : 1;
        productos.push({ id: nuevoId, codigo, nombre, categoria, tono, precio, stock, vencimiento });
        mostrarAviso("Producto agregado al catálogo.");
    }

    guardarProductos();
    limpiarFormularioProducto();
    renderizarTodo();
}

function editarProducto(id) {
    const prod = productos.find(p => p.id === id);
    if (!prod) return;

    document.getElementById("titulo-form-prod").textContent = "Editar Producto";
    document.getElementById("prod-id").value = prod.id;
    document.getElementById("prod-codigo").value = prod.codigo;
    document.getElementById("prod-nombre").value = prod.nombre;
    document.getElementById("prod-categoria").value = prod.categoria;
    document.getElementById("prod-tono").value = prod.tono;
    document.getElementById("prod-precio").value = prod.precio;
    document.getElementById("prod-stock").value = prod.stock;
    document.getElementById("prod-vencimiento").value = prod.vencimiento;
}

function eliminarProducto(id) {
    productos = productos.filter(p => p.id !== id);
    carrito = carrito.filter(c => c.id !== id);
    guardarProductos();
    renderizarTodo();
    mostrarAviso("Producto eliminado.");
}

function limpiarFormularioProducto() {
    document.getElementById("titulo-form-prod").textContent = "Registrar Nuevo Producto";
    document.getElementById("form-producto").reset();
    document.getElementById("prod-id").value = "";
}

function mostrarAviso(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2600);
}
