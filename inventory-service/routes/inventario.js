const express = require('express');
const router = express.Router();
const {
  getInventario,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  ajustarInventario
} = require('../controllers/inventarioController');

// GET /inventario - Obtener todo el inventario
router.get('/', getInventario);

// GET /inventario/:id - Obtener item por ID
router.get('/:id', getItemById);

// POST /inventario - Crear nuevo item
router.post('/', createItem);

// PUT /inventario/:id - Actualizar item
router.put('/:id', updateItem);

// DELETE /inventario/:id - Eliminar item
router.delete('/:id', deleteItem);

// POST /inventario/ajustar - Ajustar inventario basado en cosecha
router.post('/ajustar', ajustarInventario);

module.exports = router; 