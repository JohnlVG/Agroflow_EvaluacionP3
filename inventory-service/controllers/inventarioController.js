const pool = require('../db/mysql');
const { publish } = require('../utils/rabbitmq');

// GET /inventario - Obtener todo el inventario
const getInventario = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM insumos ORDER BY fecha_actualizacion DESC');
    res.json({
      success: true,
      data: rows,
      count: rows.length
    });
  } catch (error) {
    console.error('Error al obtener inventario:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// GET /inventario/:id - Obtener item por ID
const getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT * FROM insumos WHERE id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item no encontrado'
      });
    }
    
    res.json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error al obtener item:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// POST /inventario - Crear nuevo item
const createItem = async (req, res) => {
  try {
    const { nombre, cantidad, unidad, tipo, precio_unitario } = req.body;
    
    // Validaciones
    if (!nombre || !cantidad || !unidad || !tipo) {
      return res.status(400).json({
        success: false,
        message: 'nombre, cantidad, unidad y tipo son requeridos'
      });
    }
    
    if (cantidad < 0) {
      return res.status(400).json({
        success: false,
        message: 'La cantidad no puede ser negativa'
      });
    }
    
    // Insertar en base de datos
    const [result] = await pool.execute(
      'INSERT INTO insumos (nombre_insumo, stock, unidad, tipo, precio_unitario) VALUES (?, ?, ?, ?, ?)',
      [nombre, cantidad, unidad, tipo, precio_unitario || 0]
    );
    
    const [newItem] = await pool.execute('SELECT * FROM insumos WHERE id = ?', [result.insertId]);
    
    res.status(201).json({
      success: true,
      message: 'Item creado exitosamente',
      data: newItem[0]
    });
    
  } catch (error) {
    console.error('Error al crear item:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// PUT /inventario/:id - Actualizar item
const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, cantidad, unidad, tipo, precio_unitario } = req.body;
    
    const [result] = await pool.execute(
      'UPDATE insumos SET nombre_insumo = COALESCE(?, nombre_insumo), stock = COALESCE(?, stock), unidad = COALESCE(?, unidad), tipo = COALESCE(?, tipo), precio_unitario = COALESCE(?, precio_unitario), fecha_actualizacion = NOW() WHERE id = ?',
      [nombre, cantidad, unidad, tipo, precio_unitario, id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item no encontrado'
      });
    }
    
    const [updatedItem] = await pool.execute('SELECT * FROM insumos WHERE id = ?', [id]);
    
    res.json({
      success: true,
      message: 'Item actualizado exitosamente',
      data: updatedItem[0]
    });
    
  } catch (error) {
    console.error('Error al actualizar item:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// DELETE /inventario/:id - Eliminar item
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [result] = await pool.execute('DELETE FROM insumos WHERE id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item no encontrado'
      });
    }
    
    res.json({
      success: true,
      message: 'Item eliminado exitosamente'
    });
    
  } catch (error) {
    console.error('Error al eliminar item:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// POST /inventario/ajustar - Ajustar inventario basado en cosecha
const ajustarInventario = async (req, res) => {
  try {
    const { cosecha_id, producto, toneladas, requiere_insumos } = req.body;
    
    // Calcular insumos necesarios según el flujo especificado
    const semilla = toneladas * 5; // 5kg de semilla por tonelada
    const fertilizante = toneladas * 2; // 2kg de fertilizante por tonelada
    
    // Ejecutar descuentos en el inventario
    if (requiere_insumos && requiere_insumos.length > 0) {
      for (const insumo of requiere_insumos) {
        if (insumo.includes('Semilla')) {
          await pool.execute(
            'UPDATE insumos SET stock = stock - ? WHERE nombre_insumo = ? AND stock >= ?',
            [semilla, insumo, semilla]
          );
        } else if (insumo.includes('Fertilizante')) {
          await pool.execute(
            'UPDATE insumos SET stock = stock - ? WHERE nombre_insumo = ? AND stock >= ?',
            [fertilizante, insumo, fertilizante]
          );
        }
      }
    }
    
    // Publicar evento inventario_ajustado en RabbitMQ
    const evento = {
      evento: "inventario_ajustado",
      cosecha_id: cosecha_id,
      status: "OK"
    };
    
    publish('cosechas', 'inventario_ajustado', evento);
    
    res.json({
      success: true,
      message: 'Inventario ajustado exitosamente',
      data: {
        cosecha_id,
        producto,
        toneladas,
        semilla_utilizada: semilla,
        fertilizante_utilizado: fertilizante,
        insumos_procesados: requiere_insumos
      }
    });
    
  } catch (error) {
    console.error('Error al ajustar inventario:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

module.exports = {
  getInventario,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  ajustarInventario
}; 