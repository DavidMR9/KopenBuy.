// public/script.js

document.addEventListener('DOMContentLoaded', () => {
    const productContainer = document.getElementById('product-container');

    // Función asíncrona para obtener y mostrar los productos
    async function fetchProducts() {
        try {
            // La URL de tu API en el backend de Node.js
            const response = await fetch('http://localhost:8000/api/products'); 
            const products = await response.json();

            // Mapeamos los productos para generar el HTML dinámicamente
            const productsHtml = products.map(product => {
                // Usamos los campos y virtuales de tu modelo:
                // product.enStock, product.precioConDescuento, product.titulo, etc.
                const stockBadgeClass = product.enStock ? 'bg-success' : 'bg-danger';
                const stockText = product.enStock ? 'En Stock' : 'Agotado';
                const priceFormatted = product.precioConDescuento.toLocaleString('es-CO');

                return `
                    <div class="col-md-6 col-lg-3">
                        <div class="card product-card fade-in-scroll">
                            <img src="${product.imagen}" class="card-img-top product-image" alt="${product.titulo}" loading="lazy">
                            <div class="card-body">
                                <h5 class="card-title">${product.titulo}</h5>
                                <p class="card-text text-muted">${product.descripcion}</p>
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="badge ${stockBadgeClass}">${stockText}</span>
                                    <span class="fw-bold">$${priceFormatted}</span>
                                </div>
                            </div>
                            <div class="card-footer bg-white border-0">
                                <button class="btn btn-primary w-100" onclick="verDetalles('${product._id}')">Ver Detalles</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join(''); // Unimos todos los HTML de los productos en una sola cadena

            productContainer.innerHTML = productsHtml; // Inyectamos el HTML en la página

        } catch (error) {
            console.error('Error al obtener los productos:', error);
            productContainer.innerHTML = '<p>No se pudieron cargar los productos.</p>';
        }
    }

    // Llamamos a la función cuando la página se carga
    fetchProducts();
});

// Nota: La función 'verDetalles' debe ser definida si planeas usarla.
function verDetalles(productId) {
    console.log(`Ver detalles del producto con ID: ${productId}`);
    // Aquí puedes añadir la lógica para redirigir a una página de producto específica
}