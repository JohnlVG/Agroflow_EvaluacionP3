-- Esquema para Billing Service (MySQL)

-- Tabla de facturas
CREATE TABLE IF NOT EXISTS facturas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    factura_id VARCHAR(36) UNIQUE NOT NULL,
    cosecha_id VARCHAR(36) NOT NULL,
    agricultor_id VARCHAR(36) NOT NULL,
    producto VARCHAR(100) NOT NULL,
    toneladas DECIMAL(10,2) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    pagado BOOLEAN DEFAULT FALSE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Índices para mejorar rendimiento
CREATE INDEX idx_factura_cosecha ON facturas(cosecha_id);
CREATE INDEX idx_factura_agricultor ON facturas(agricultor_id);
CREATE INDEX idx_factura_fecha ON facturas(fecha_creacion); 