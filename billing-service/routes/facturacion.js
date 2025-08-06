const express = require('express');
const router = express.Router();
const {
  getFacturas,
  getFacturaById,
  createFactura,
  updateFactura,
  deleteFactura,
  procesarFacturacionCosecha
} = require('../controllers/facturaController');

// GET /facturacion - Obtener todas las facturas
router.get('/', getFacturas);

// GET /facturacion/:id - Obtener factura por ID
router.get('/:id', getFacturaById);

// POST /facturacion - Crear nueva factura
router.post('/', createFactura);

// PUT /facturacion/:id - Actualizar factura
router.put('/:id', updateFactura);

// DELETE /facturacion/:id - Eliminar factura
router.delete('/:id', deleteFactura);

// POST /facturacion/procesar-cosecha - Procesar facturación automática
router.post('/procesar-cosecha', procesarFacturacionCosecha);

module.exports = router; 