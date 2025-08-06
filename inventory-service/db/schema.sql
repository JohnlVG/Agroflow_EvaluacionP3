-- Esquema para Inventory Service (MySQL)

-- Tabla de insumos
CREATE TABLE IF NOT EXISTS insumos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre_insumo VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    stock DECIMAL(10,2) DEFAULT 0,
    unidad VARCHAR(20) DEFAULT 'kg',
    precio_unitario DECIMAL(10,2) DEFAULT 0,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Datos de ejemplo
INSERT INTO insumos (nombre_insumo, tipo, stock, unidad, precio_unitario) VALUES
('Semilla Arroz L-23', 'Semilla', 1000.00, 'kg', 5.50),
('Semilla Maíz Híbrido', 'Semilla', 800.00, 'kg', 8.00),
('Semilla Frijol Negro', 'Semilla', 500.00, 'kg', 12.00),
('Semilla Café Arábica', 'Semilla', 300.00, 'kg', 25.00),
('Semilla Caña', 'Semilla', 2000.00, 'kg', 3.50),
('Semilla Plátano', 'Semilla', 400.00, 'kg', 15.00),
('Fertilizante N-PK', 'Fertilizante', 2000.00, 'kg', 2.50),
('Fertilizante Orgánico', 'Fertilizante', 1500.00, 'kg', 4.00),
('Fertilizante Especial', 'Fertilizante', 1000.00, 'kg', 6.50),
('Fertilizante Potásico', 'Fertilizante', 1200.00, 'kg', 3.00)
ON DUPLICATE KEY UPDATE stock = VALUES(stock); 