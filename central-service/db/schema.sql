-- Esquema para Central Service (PostgreSQL)

-- Tabla de agricultores
CREATE TABLE IF NOT EXISTS agricultores (
    id VARCHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    telefono VARCHAR(20),
    ubicacion TEXT,
    fecha_registro TIMESTAMP DEFAULT NOW()
);

-- Tabla de cosechas
CREATE TABLE IF NOT EXISTS cosechas (
    cosecha_id VARCHAR(36) PRIMARY KEY,
    agricultor_id VARCHAR(36) NOT NULL,
    producto VARCHAR(100) NOT NULL,
    toneladas DECIMAL(10,2) NOT NULL,
    ubicacion TEXT,
    estado VARCHAR(20) DEFAULT 'REGISTRADA',
    factura_id VARCHAR(36),
    fecha_registro TIMESTAMP DEFAULT NOW(),
    fecha_actualizacion TIMESTAMP DEFAULT NOW(),
    FOREIGN KEY (agricultor_id) REFERENCES agricultores(id)
);

-- Datos de ejemplo
INSERT INTO agricultores (id, nombre, email, telefono, ubicacion) VALUES
('agr-001', 'Juan Pérez', 'juan.perez@email.com', '+506 8888-8888', 'San José, Costa Rica'),
('agr-002', 'María González', 'maria.gonzalez@email.com', '+506 7777-7777', 'Alajuela, Costa Rica'),
('agr-003', 'Carlos Rodríguez', 'carlos.rodriguez@email.com', '+506 6666-6666', 'Cartago, Costa Rica')
ON CONFLICT (id) DO NOTHING; 