// ====================================================================
// 1. VARIABLES GLOBALES Y ELEMENTOS DEL DOM
// ====================================================================

// Almacena la lista de todos los productos cargados del JSON
let productos = []; 
// Carrito: Intenta cargar el estado desde el almacenamiento local, si no existe, inicia como un array vacío.
let carrito = JSON.parse(localStorage.getItem('changarinCarrito')) || []; 

// Categorías definidas que deben aparecer en el sidebar
const categoriasPermitidas = ["Verduras", "Frutas", "Hortalizas", "Pollo"];

// Referencias a elementos del DOM
const listaProductosDOM = document.getElementById('listaProductos');
const categoriasListaDOM = document.getElementById('categoriasLista');
const contadorCarritoDOM = document.getElementById('contadorCarrito');


// ====================================================================
// 2. FUNCIONES DE INICIALIZACIÓN Y CARGA DE DATOS
// ====================================================================

/**
 * Carga los productos desde el archivo JSON (`data/productos.json`).
 * Esta es la primera función que se ejecuta al cargar la página.
 */
async function cargarProductos() {
    try {
        const response = await fetch('data/productos.json');
        if (!response.ok) {
            throw new Error(`Error ${response.status}: No se pudo acceder a 'data/productos.json'.`);
        }
        productos = await response.json();
        
        // Inicializar la interfaz una vez que los datos están cargados
        renderizarCategorias();
        renderizarProductos('Todos'); // Mostrar todos los productos al inicio
        actualizarContadorCarrito(); // Asegurar que el contador muestre el estado guardado
    } catch (error) {
        console.error("Hubo un problema con la carga de productos:", error);
        listaProductosDOM.innerHTML = '<div class="alert alert-danger" role="alert">Error crítico: No se pudieron cargar los datos de productos.</div>';
    }
}

/**
 * Renderiza los enlaces de categorías en el Sidebar y añade sus Event Listeners.
 */
function renderizarCategorias() {
    // Definimos la categoría "Todos" como inicial
    const categoriasBase = [{ nombre: 'Todos' }];
    const categoriasUnicas = categoriasPermitidas.map(nombre => ({ nombre: nombre }));

    const categoriasParaRenderizar = [...categoriasBase, ...categoriasUnicas];
    
    categoriasListaDOM.innerHTML = ''; // Limpiar el contenedor del sidebar

    categoriasParaRenderizar.forEach(cat => {
        const link = document.createElement('a');
        link.href = '#';
        link.classList.add('list-group-item', 'list-group-item-action');
        
        // La categoría "Todos" estará activa al inicio
        if (cat.nombre === 'Todos') {
            link.classList.add('active');
        }
        
        link.textContent = cat.nombre;
        link.dataset.categoria = cat.nombre;

        // Añadir el Event Listener para filtrar
        link.addEventListener('click', (e) => {
            e.preventDefault();
            // 1. Manejar la clase 'active' para resaltado
            document.querySelectorAll('#categoriasLista .list-group-item').forEach(item => item.classList.remove('active'));
            link.classList.add('active');
            
            // 2. Renderizar los productos filtrados
            renderizarProductos(cat.nombre);
        });

        categoriasListaDOM.appendChild(link);
    });
}

// ====================================================================
// 3. FUNCIONES DE RENDERIZADO DE PRODUCTOS
// ====================================================================

/**
 * Renderiza las tarjetas de productos en el contenido principal, aplicando un filtro.
 * @param {string} categoria - La categoría a filtrar. Usa 'Todos' para mostrar todos.
 */
function renderizarProductos(categoria) {
    // 1. Filtrar productos
    const productosFiltrados = categoria === 'Todos' 
        ? productos 
        : productos.filter(p => p.categoria.toLowerCase() === categoria.toLowerCase());
    
    listaProductosDOM.innerHTML = ''; // Limpiar el contenedor
    
    if (productosFiltrados.length === 0) {
        listaProductosDOM.innerHTML = `<div class="col-12"><p class="alert alert-info">No hay productos en la categoría "${categoria}".</p></div>`;
        return;
    }
    
    // 2. Generar el HTML de las tarjetas
    productosFiltrados.forEach(producto => {
        // Formatear el precio a moneda local para mejor visualización
        const precioFormateado = producto.precio.toLocaleString('es-ES', { 
            minimumFractionDigits: 0 
        });

        const productoCard = document.createElement('div');
        productoCard.classList.add('col');
        productoCard.innerHTML = `
            <div class="card h-100 shadow-sm border-0">
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title fw-bold text-success">${producto.nombre}</h5>
                    <p class="card-text text-muted">Cat: ${producto.categoria}</p>
                    <p class="card-text fs-3 fw-bolder mt-auto text-primary">$${precioFormateado}</p> 
                    <button class="btn btn-primary mt-3" onclick="agregarAlCarrito(${producto.id})">
                        <i class="bi bi-cart-plus-fill me-1">➕</i> Añadir
                    </button>
                </div>
            </div>
        `;
        listaProductosDOM.appendChild(productoCard);
    });
}




// ====================================================================
// 4. LÓGICA DEL CARRITO (Funciones de soporte) - COMPLETO
// ====================================================================

// (Mantener agregarAlCarrito, actualizarContadorCarrito y guardarCarrito aquí)

function agregarAlCarrito(productoId) {
    const productoExistente = carrito.find(item => item.id === productoId);
    
    if (productoExistente) {
        productoExistente.cantidad++;
    } else {
        const productoAAgregar = productos.find(p => p.id === productoId);
        if (productoAAgregar) {
            carrito.push({
                ...productoAAgregar,
                cantidad: 1
            });
        }
    }

    guardarCarrito();
    actualizarContadorCarrito();
    renderizarCarrito(); // Renderizar el contenido del modal del carrito
}

/**
 * Actualiza el contador numérico del carrito en el header.
 */
function actualizarContadorCarrito() {
    const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
    contadorCarritoDOM.textContent = totalItems;
    
    // Controlar el botón de "Continuar Pedido" en el modal
    const btnContinuar = document.getElementById('btnContinuarPedido');
    if (btnContinuar) {
        btnContinuar.disabled = carrito.length === 0;
    }
}

/**
 * Guarda el estado actual del carrito en localStorage.
 */
function guardarCarrito() {
    localStorage.setItem('changarinCarrito', JSON.stringify(carrito));
}


/**
 * Renderiza el contenido del carrito (ítems y total) en el modal.
 */
function renderizarCarrito() {
    const itemsCarritoDOM = document.getElementById('itemsCarrito');
    const totalCarritoDOM = document.getElementById('totalCarrito');
    const btnContinuar = document.getElementById('btnContinuarPedido'); // Referencia al botón de continuar

    // Limpiamos el contenedor antes de inyectar el nuevo contenido
    itemsCarritoDOM.innerHTML = '';
    
    // Si el carrito está vacío, inyectamos el mensaje de vacío
    if (carrito.length === 0) {
        itemsCarritoDOM.innerHTML = `
            <p class="text-center text-muted mt-3 mb-3">El carrito está vacío.</p>
        `;
        totalCarritoDOM.textContent = '$0';
        btnContinuar.disabled = true; // Deshabilitar el botón si no hay nada
        return;
    } 
    
    // Si el carrito NO está vacío, inyectamos la tabla
    
    let tablaHTML = `
        <table class="table table-striped align-middle">
            <thead>
                <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" class="text-center">Cantidad</th>
                    <th scope="col" class="text-end">Precio U.</th>
                    <th scope="col" class="text-end">Subtotal</th>
                    <th scope="col"></th>
                </tr>
            </thead>
            <tbody>
    `;

    carrito.forEach(item => {
        const subtotal = item.precio * item.cantidad;
        const precioUnitarioFormateado = item.precio.toLocaleString('es-ES', { minimumFractionDigits: 0 });
        const subtotalFormateado = subtotal.toLocaleString('es-ES', { minimumFractionDigits: 0 });

        tablaHTML += `
            <tr>
                <td>${item.nombre}</td>
                <td class="text-center">
                    <div class="input-group input-group-sm justify-content-center">
                        <button class="btn btn-outline-danger" type="button" onclick="cambiarCantidad(${item.id}, -1)">-</button>
                        <span class="input-group-text">${item.cantidad}</span>
                        <button class="btn btn-outline-success" type="button" onclick="cambiarCantidad(${item.id}, 1)">+</button>
                    </div>
                </td>
                <td class="text-end">$${precioUnitarioFormateado}</td>
                <td class="text-end fw-bold">$${subtotalFormateado}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarDelCarrito(${item.id})">
                        &times;
                    </button>
                </td>
            </tr>
        `;
    });

    tablaHTML += `
            </tbody>
        </table>
    `;

    itemsCarritoDOM.innerHTML = tablaHTML; // Inyectar la tabla completa
    btnContinuar.disabled = false; // Habilitar el botón si hay ítems
    
    actualizarTotalCarrito(); // Asegurar que el total esté actualizado
}

/**
 * Aumenta o disminuye la cantidad de un producto en el carrito.
 * @param {number} productoId - ID del producto a modificar.
 * @param {number} delta - +1 para aumentar, -1 para disminuir.
 */
function cambiarCantidad(productoId, delta) {
    const itemIndex = carrito.findIndex(item => item.id === productoId);

    if (itemIndex !== -1) {
        carrito[itemIndex].cantidad += delta;

        // Si la cantidad llega a 0, eliminar el producto del carrito
        if (carrito[itemIndex].cantidad <= 0) {
            eliminarDelCarrito(productoId);
            return; 
        }

        guardarCarrito();
        actualizarContadorCarrito();
        renderizarCarrito();
    }
}

/**
 * Elimina un producto completamente del carrito.
 * @param {number} productoId - ID del producto a eliminar.
 */
function eliminarDelCarrito(productoId) {
    // Filtrar el carrito para mantener solo los ítems que NO coincidan con el ID
    carrito = carrito.filter(item => item.id !== productoId);

    guardarCarrito();
    actualizarContadorCarrito();
    renderizarCarrito();
}

/**
 * Calcula y actualiza el monto total del pedido en el modal.
 */
function actualizarTotalCarrito() {
    const total = carrito.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
    const totalFormateado = total.toLocaleString('es-ES', { minimumFractionDigits: 0 });
    
    document.getElementById('totalCarrito').textContent = `$${totalFormateado}`;
}

// ====================================================================
// 5. LÓGICA DE WHATSAPP Y DATOS DEL CLIENTE
// ====================================================================

// Aseguramos que el carrito se renderice cada vez que se abre el modal
document.getElementById('carritoModal').addEventListener('show.bs.modal', renderizarCarrito);


/**
 * Captura los datos del formulario, genera el mensaje y abre WhatsApp.
 */
document.getElementById('btnEnviarWhatsApp').addEventListener('click', function(e) {
    // Prevenir el envío por defecto del formulario
    e.preventDefault(); 
    
    const clienteNombre = document.getElementById('clienteNombre').value.trim();
    const clienteDireccion = document.getElementById('clienteDireccion').value.trim();
    
    // Validación simple
    if (!clienteNombre || !clienteDireccion) {
        alert("Por favor, complete su nombre y dirección para continuar.");
        return;
    }
    
    // 1. Generar el cuerpo del mensaje
    let mensaje = `*PEDIDO CHANGARINES - Nuevo!*%0A%0A`;
    mensaje += `*Cliente:* ${clienteNombre}%0A`;
    mensaje += `*Dirección:* ${clienteDireccion}%0A`;
    mensaje += `------------------------------------------%0A`;
    mensaje += `*Detalle del Pedido:*%0A`;

    let totalPedido = 0;
    
    carrito.forEach(item => {
        const subtotal = item.precio * item.cantidad;
        totalPedido += subtotal;
        
        // Ejemplo de formato: 2x Papa ($400) = $800
        mensaje += `- ${item.cantidad}x ${item.nombre} = $${subtotal.toLocaleString('es-ES', { minimumFractionDigits: 0 })}%0A`;
    });
    
    mensaje += `------------------------------------------%0A`;
    mensaje += `*TOTAL FINAL:* $${totalPedido.toLocaleString('es-ES', { minimumFractionDigits: 0 })}%0A`;
    mensaje += `------------------------------------------%0A`;
    mensaje += `¡Gracias por tu compra!`;
    
    // 2. Definir el número de WhatsApp
    // REEMPLAZAR '549381...' con el número real de destino (código de país + área + número)
    const numeroWhatsApp = '+5493863525412'; 
    
    // 3. Crear el enlace final
    const enlaceWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensaje}`;
    
    // 4. Abrir el enlace en una nueva pestaña/ventana
    window.open(enlaceWhatsApp, '_blank');
    
    // 5. Opcional: Limpiar carrito y cerrar modales después del envío
    carrito = []; // Vaciar el carrito
    guardarCarrito();
    actualizarContadorCarrito();
    
    // Cierre manual de los modales (solo necesario si el cierre automático falla)
    // bootstrap.Modal.getInstance(document.getElementById('clienteModal')).hide();
    // bootstrap.Modal.getInstance(document.getElementById('carritoModal')).hide();

    // Recargar la lista de productos (opcional, pero limpio)
    renderizarProductos('Todos');
});

// ====================================================================
// 6. INICIO DE LA APLICACIÓN
// ====================================================================
document.addEventListener('DOMContentLoaded', cargarProductos);