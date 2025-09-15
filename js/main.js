
// main.js - Entregable 2
// Uso de módulos, DOM, eventos, localStorage, objetos y arrays.
// Evitar alert/prompt/confirm: todos los mensajes se muestran en el DOM.

const DATA_PATH = './data/products.json';
const LS_KEY = 'simulador_carrito_v1';

// Estado en memoria
let productos = [];
let carrito = [];

// Utilidades
function formatoMoneda(num) {
  return `$${Number(num).toFixed(2)}`;
}

function guardarCarrito() {
  localStorage.setItem(LS_KEY, JSON.stringify(carrito));
}

function cargarCarrito() {
  const raw = localStorage.getItem(LS_KEY);
  carrito = raw ? JSON.parse(raw) : [];
}

// Carga inicial de productos desde JSON (simula archivo estático)
async function cargarProductosDesdeJSON() {
  try {
    const resp = await fetch(DATA_PATH);
    if (!resp.ok) throw new Error('No se pudo cargar products.json');
    productos = await resp.json();
  } catch (e) {
    // Si falla la carga, cargamos productos por defecto en memoria
    productos = [
      {id: 101, nombre: 'Producto fallback A', precio: 1000, descripcion: 'Producto por defecto'},
      {id: 102, nombre: 'Producto fallback B', precio: 2000, descripcion: 'Producto por defecto'},
    ];
  } finally {
    renderProductos();
  }
}

// Renderizado
function renderProductos() {
  const list = document.getElementById('productos-list');
  list.innerHTML = '';
  productos.forEach(p => {
    const card = document.createElement('article');
    card.className = 'product';
    card.innerHTML = `
      <h4>${p.nombre}</h4>
      <p>${p.descripcion || ''}</p>
      <div class="price">${formatoMoneda(p.precio)}</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="button add-btn" data-id="${p.id}">Agregar</button>
        <button class="button" data-id="${p.id}" style="background:#6b7280">Ver</button>
      </div>
    `;
    list.appendChild(card);
  });
  // Delegación de eventos para botones de agregar
  list.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      agregarAlCarritoPorId(id);
    });
  });
}

function renderCarrito() {
  const ul = document.getElementById('carrito-list');
  const totalEl = document.getElementById('total');
  ul.innerHTML = '';
  if (carrito.length === 0) {
    ul.innerHTML = '<li>El carrito está vacío</li>';
    totalEl.textContent = 'Total: $0.00';
    return;
  }
  carrito.forEach((item, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${item.nombre} <small style="color:#666">x${item.cantidad}</small></span>
      <span>
        ${formatoMoneda(item.precio * item.cantidad)}
        <button class="button" data-idx="${idx}" style="margin-left:8px;background:#c92a2a">Quitar</button>
      </span>
    `;
    ul.appendChild(li);
  });
  const total = carrito.reduce((s, it) => s + it.precio * it.cantidad, 0);
  totalEl.textContent = 'Total: ' + formatoMoneda(total);
  // attach quitar handlers
  ul.querySelectorAll('button[data-idx]').forEach(b => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.idx);
      quitarDelCarrito(idx);
    });
  });
}

// Lógica del carrito (funciones con parámetros para escalabilidad)
function agregarAlCarritoPorId(id, cantidad = 1) {
  const p = productos.find(x => Number(x.id) === Number(id));
  if (!p) return mostrarStatus('Producto no encontrado', true);
  agregarAlCarritoObjeto({id: p.id, nombre: p.nombre, precio: p.precio}, cantidad);
}

function agregarAlCarritoObjeto(productoObj, cantidad = 1) {
  // Buscar si ya existe
  const index = carrito.findIndex(it => it.id === productoObj.id);
  if (index >= 0) {
    carrito[index].cantidad += cantidad;
  } else {
    carrito.push({...productoObj, cantidad});
  }
  guardarCarrito();
  renderCarrito();
  mostrarStatus(`${productoObj.nombre} agregado al carrito`, false);
}

function quitarDelCarrito(idx) {
  if (idx < 0 || idx >= carrito.length) return;
  const removed = carrito.splice(idx, 1)[0];
  guardarCarrito();
  renderCarrito();
  mostrarStatus(`${removed.nombre} fue removido del carrito`, false);
}

function vaciarCarrito() {
  carrito = [];
  guardarCarrito();
  renderCarrito();
  mostrarStatus('Carrito vaciado', false);
}

function finalizarCompra() {
  if (carrito.length === 0) return mostrarStatus('No hay productos en el carrito', true);
  // Aquí se simula el procesamiento (sin alert ni prompt)
  const total = carrito.reduce((s, it) => s + it.precio * it.cantidad, 0);
  mostrarStatus(`Compra finalizada. Total pagado: ${formatoMoneda(total)}. Gracias!`, false);
  // Guardamos una copia en localStorage para historial si se quiere
  const historial = JSON.parse(localStorage.getItem(LS_KEY + '_historial') || '[]');
  historial.push({fecha: new Date().toISOString(), total, items: carrito});
  localStorage.setItem(LS_KEY + '_historial', JSON.stringify(historial));
  vaciarCarrito();
}

// Mensajes en DOM
function mostrarStatus(text, esError = false) {
  const st = document.getElementById('status');
  st.textContent = text;
  st.style.color = esError ? 'var(--danger)' : 'var(--success)';
  // desaparecer despues de 4s
  setTimeout(() => {
    st.textContent = '';
  }, 4000);
}

// Form: agregar producto personalizado al catálogo (y persistir en localStorage de catálogo)
function initNuevoProductoForm() {
  const form = document.getElementById('nuevo-producto-form');
  const nombre = document.getElementById('prod-nombre');
  const precio = document.getElementById('prod-precio');
  const msg = document.getElementById('form-mensaje');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    msg.textContent = '';
    const n = nombre.value.trim();
    const p = Number(precio.value);
    if (!n || !Number.isFinite(p) || p <= 0) {
      msg.textContent = 'Por favor ingresá un nombre válido y un precio mayor a 0.';
      return;
    }
    // crear objeto con id único
    const id = Date.now();
    const nuevo = {id, nombre: n, precio: p, descripcion: 'Producto añadido por el usuario'};
    productos.push(nuevo);
    // opcional: persistir catálogo en localStorage
    localStorage.setItem('simulador_catalogo', JSON.stringify(productos));
    renderProductos();
    mostrarStatus(`${n} agregado al catálogo`, false);
    form.reset();
  });
}

function cargarCatalogoDesdeLSsiExiste() {
  const raw = localStorage.getItem('simulador_catalogo');
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) productos = parsed;
    } catch (e) { /* ignore */ }
  }
}

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
  cargarCarrito();
  await cargarProductosDesdeJSON();
  cargarCatalogoDesdeLSsiExiste();
  renderProductos();
  renderCarrito();
  initNuevoProductoForm();

  // botones globales
  document.getElementById('vaciar-carrito').addEventListener('click', vaciarCarrito);
  document.getElementById('finalizar-compra').addEventListener('click', finalizarCompra);
});
