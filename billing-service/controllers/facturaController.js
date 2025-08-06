const pool = require('../db/mysql');
const { publish } = require('../utils/rabbitmq');

// GET /facturacion - Obtener todas las facturas
const getFacturas = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM facturas ORDER BY fecha_creacion DESC');
    res.json({
      success: true,
      data: rows,
      count: rows.length
    });
  } catch (error) {
    console.error('Error al obtener facturas:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// GET /facturacion/:id - Obtener factura por ID
const getFacturaById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT * FROM facturas WHERE id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Factura no encontrada'
      });
    }
    
    res.json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error al obtener factura:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// POST /facturacion - Crear nueva factura
const createFactura = async (req, res) => {
  try {
    const { cosecha_id, agricultor_id, producto, toneladas, precio_por_tonelada } = req.body;
    
    // Validaciones
    if (!cosecha_id || !agricultor_id || !producto || !toneladas) {
      return res.status(400).json({
        success: false,
        message: 'cosecha_id, agricultor_id, producto y toneladas son requeridos'
      });
    }
    
    if (toneladas <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Las toneladas deben ser mayores a 0'
      });
    }
    
    // Calcular monto total
    const precioUnitario = precio_por_tonelada || getPrecioPorProducto(producto);
    const montoTotal = toneladas * precioUnitario;
    
    // Generar número de factura
    const numeroFactura = generarNumeroFactura();
    
    // Insertar en base de datos
    const [result] = await pool.execute(
      'INSERT INTO facturas (numero_factura, cosecha_id, agricultor_id, producto, toneladas, precio_por_tonelada, monto_total, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [numeroFactura, cosecha_id, agricultor_id, producto, toneladas, precioUnitario, montoTotal, 'PENDIENTE']
    );
    
    const [newFactura] = await pool.execute('SELECT * FROM facturas WHERE id = ?', [result.insertId]);
    
    // Publicar evento en RabbitMQ
    const evento = {
      tipo: 'FACTURA_CREADA',
      factura_id: result.insertId,
      numero_factura: numeroFactura,
      cosecha_id: cosecha_id,
      agricultor_id: agricultor_id,
      producto: producto,
      toneladas: toneladas,
      monto_total: montoTotal,
      timestamp: new Date().toISOString()
    };
    
    publish('agroflow_exchange', 'factura.creada', evento);
    
    res.status(201).json({
      success: true,
      message: 'Factura creada exitosamente',
      data: newFactura[0]
    });
    
  } catch (error) {
    console.error('Error al crear factura:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// PUT /facturacion/:id - Actualizar factura
const updateFactura = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, monto_pagado, fecha_pago } = req.body;
    
    const [result] = await pool.execute(
      'UPDATE facturas SET estado = COALESCE(?, estado), monto_pagado = COALESCE(?, monto_pagado), fecha_pago = COALESCE(?, fecha_pago), fecha_actualizacion = NOW() WHERE id = ?',
      [estado, monto_pagado, fecha_pago, id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Factura no encontrada'
      });
    }
    
    const [updatedFactura] = await pool.execute('SELECT * FROM facturas WHERE id = ?', [id]);
    
    res.json({
      success: true,
      message: 'Factura actualizada exitosamente',
      data: updatedFactura[0]
    });
    
  } catch (error) {
    console.error('Error al actualizar factura:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// DELETE /facturacion/:id - Eliminar factura
const deleteFactura = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [result] = await pool.execute('DELETE FROM facturas WHERE id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Factura no encontrada'
      });
    }
    
    res.json({
      success: true,
      message: 'Factura eliminada exitosamente'
    });
    
  } catch (error) {
    console.error('Error al eliminar factura:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// POST /facturacion/procesar-cosecha - Procesar facturación automática
const procesarFacturacionCosecha = async (req, res) => {
  try {
    const { cosecha_id, agricultor_id, producto, toneladas } = req.body;
    
    // Calcular monto según el flujo especificado
    const precios = { "Arroz Oro": 120 };
    const monto = toneladas * (precios[producto] || 100);
    
    // Generar UUID para factura_id
    const factura_id = require('crypto').randomUUID();
    
    // Insertar factura
    const [result] = await pool.execute(
      'INSERT INTO facturas (factura_id, cosecha_id, agricultor_id, producto, toneladas, monto, pagado, fecha_creacion) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
      [factura_id, cosecha_id, agricultor_id, producto, toneladas, monto, false]
    );
    
    const [newFactura] = await pool.execute('SELECT * FROM facturas WHERE factura_id = ?', [factura_id]);
    
    // Enviar PUT al microservicio central para actualizar estado
    try {
      const axios = require('axios');
      const centralServiceUrl = process.env.CENTRAL_SERVICE_URL || 'http://central-service:3000';
      
      await axios.put(`${centralServiceUrl}/cosechas/${cosecha_id}/estado`, {
        estado: 'FACTURADA',
        factura_id: factura_id
      });
      
      console.log(`Estado de cosecha ${cosecha_id} actualizado a FACTURADA`);
    } catch (error) {
      console.error('Error al actualizar estado en central service:', error);
    }
    
    res.json({
      success: true,
      message: 'Facturación procesada exitosamente',
      data: {
        factura: newFactura[0],
        resumen: {
          producto,
          toneladas,
          precio_por_tonelada: precios[producto] || 100,
          monto_total: monto
        }
      }
    });
    
  } catch (error) {
    console.error('Error al procesar facturación:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// Funciones auxiliares
function getPrecioPorProducto(producto) {
  const precios = {
    'Arroz': 120,
    'Maíz': 95,
    'Frijoles': 180,
    'Café': 250,
    'Caña de Azúcar': 85,
    'Plátanos': 110
  };
  
  return precios[producto] || 100; // Precio por defecto
}

function generarNumeroFactura() {
  const fecha = new Date();
  const año = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const numero = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  
  return `F-${año}-${mes}-${numero}`;
}

module.exports = {
  getFacturas,
  getFacturaById,
  createFactura,
  updateFactura,
  deleteFactura,
  procesarFacturacionCosecha
}; 