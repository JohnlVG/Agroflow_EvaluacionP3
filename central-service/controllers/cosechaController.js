const pool = require('../db/postgres');
const { publish } = require('../utils/rabbitmq');

// GET /cosechas - Obtener todas las cosechas
const getCosechas = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM cosechas ORDER BY fecha_registro DESC');
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error al obtener cosechas:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// GET /cosechas/:id - Obtener cosecha por ID
const getCosechaById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM cosechas WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cosecha no encontrada'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error al obtener cosecha:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// POST /cosechas - Crear nueva cosecha
const createCosecha = async (req, res) => {
  try {
    const { agricultor_id, producto, toneladas, ubicacion } = req.body;
    
    // Validaciones
    if (!agricultor_id || !producto || !toneladas) {
      return res.status(400).json({
        success: false,
        message: 'agricultor_id, producto y toneladas son requeridos'
      });
    }
    
    if (toneladas <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Las toneladas deben ser mayores a 0'
      });
    }
    
    // Verificar existencia del agricultor en PostgreSQL
    const agricultorResult = await pool.query(
      'SELECT id FROM agricultores WHERE id = $1',
      [agricultor_id]
    );
    
    if (agricultorResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Agricultor no encontrado'
      });
    }
    
    // Generar UUID para cosecha_id
    const cosecha_id = require('crypto').randomUUID();
    
    // Insertar en tabla cosechas
    const result = await pool.query(
      'INSERT INTO cosechas (cosecha_id, agricultor_id, producto, toneladas, ubicacion, estado, fecha_registro) VALUES ($1, $2, $3, $4, $5, $6, NOW()) RETURNING *',
      [cosecha_id, agricultor_id, producto, toneladas, ubicacion || null, 'REGISTRADA']
    );
    
    const nuevaCosecha = result.rows[0];
    
    // Determinar insumos requeridos según el producto
    const insumosRequeridos = getInsumosRequeridos(producto);
    
    // Publicar evento en RabbitMQ (Exchange: cosechas, Routing Key: nueva)
    const evento = {
      event_id: require('crypto').randomUUID(),
      event_type: "nueva_cosecha",
      timestamp: new Date().toISOString(),
      payload: {
        cosecha_id: cosecha_id,
        producto: producto,
        toneladas: toneladas,
        requiere_insumos: insumosRequeridos
      }
    };
    
    publish('cosechas', 'nueva', evento);
    
    res.status(201).json({
      success: true,
      message: 'Cosecha registrada exitosamente',
      data: nuevaCosecha
    });
    
  } catch (error) {
    console.error('Error al crear cosecha:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// PUT /cosechas/:id/estado - Actualizar estado de cosecha
const updateCosechaEstado = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, factura_id } = req.body;
    
    const result = await pool.query(
      'UPDATE cosechas SET estado = $1, factura_id = $2, fecha_actualizacion = NOW() WHERE cosecha_id = $3 RETURNING *',
      [estado, factura_id, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cosecha no encontrada'
      });
    }
    
    // Si el estado es FACTURADA, notificar al agricultor
    if (estado === 'FACTURADA') {
      const cosecha = result.rows[0];
      const notificacion = {
        mensaje: `Cosecha registrada: ${cosecha.toneladas}t ${cosecha.producto}. Factura #${factura_id} pendiente de pago`
      };
      
      // Aquí se enviaría la notificación al agricultor
      console.log('Notificación al agricultor:', notificacion);
    }
    
    res.json({
      success: true,
      message: 'Estado de cosecha actualizado exitosamente',
      data: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error al actualizar estado de cosecha:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// Función auxiliar para determinar insumos requeridos
function getInsumosRequeridos(producto) {
  const insumosPorProducto = {
    'Arroz Oro': ['Semilla Arroz L-23', 'Fertilizante N-PK'],
    'Maíz': ['Semilla Maíz Híbrido', 'Fertilizante N-PK'],
    'Frijoles': ['Semilla Frijol Negro', 'Fertilizante Orgánico'],
    'Café': ['Semilla Café Arábica', 'Fertilizante Especial'],
    'Caña de Azúcar': ['Semilla Caña', 'Fertilizante N-PK'],
    'Plátanos': ['Semilla Plátano', 'Fertilizante Potásico']
  };
  
  return insumosPorProducto[producto] || ['Semilla Genérica', 'Fertilizante N-PK'];
}

// PUT /cosechas/:id - Actualizar cosecha
const updateCosecha = async (req, res) => {
  try {
    const { id } = req.params;
    const { producto, toneladas, ubicacion, estado } = req.body;
    
    const result = await pool.query(
      'UPDATE cosechas SET producto = COALESCE($1, producto), toneladas = COALESCE($2, toneladas), ubicacion = COALESCE($3, ubicacion), estado = COALESCE($4, estado), fecha_actualizacion = NOW() WHERE id = $5 RETURNING *',
      [producto, toneladas, ubicacion, estado, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cosecha no encontrada'
      });
    }
    
    res.json({
      success: true,
      message: 'Cosecha actualizada exitosamente',
      data: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error al actualizar cosecha:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// DELETE /cosechas/:id - Eliminar cosecha
const deleteCosecha = async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query('DELETE FROM cosechas WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Cosecha no encontrada'
      });
    }
    
    res.json({
      success: true,
      message: 'Cosecha eliminada exitosamente',
      data: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error al eliminar cosecha:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

module.exports = {
  getCosechas,
  getCosechaById,
  createCosecha,
  updateCosecha,
  deleteCosecha,
  updateCosechaEstado
}; 