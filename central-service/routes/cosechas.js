const express = require('express');
const router = express.Router();
const {
  getCosechas,
  getCosechaById,
  createCosecha,
  updateCosecha,
  deleteCosecha,
  updateCosechaEstado
} = require('../controllers/cosechaController');

// GET /cosechas - Obtener todas las cosechas
router.get('/', getCosechas);

// GET /cosechas/:id - Obtener cosecha por ID
router.get('/:id', getCosechaById);

// POST /cosechas - Crear nueva cosecha
router.post('/', createCosecha);

// PUT /cosechas/:id - Actualizar cosecha
router.put('/:id', updateCosecha);

// PUT /cosechas/:id/estado - Actualizar estado de cosecha
router.put('/:id/estado', updateCosechaEstado);

// DELETE /cosechas/:id - Eliminar cosecha
router.delete('/:id', deleteCosecha);

module.exports = router; 