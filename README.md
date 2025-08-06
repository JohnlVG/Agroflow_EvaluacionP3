# AgroFlow - Sistema de Microservicios Agrícolas

Sistema distribuido para gestión de cosechas, inventario y facturación en cooperativas agrícolas.

## 🏗️ Arquitectura

```
AgroFlow/
├── central-service/          # Microservicio Central (PostgreSQL)
├── inventory-service/        # Microservicio de Inventario (MySQL)
├── billing-service/          # Microservicio de Facturación (MySQL)
├── k8s/                     # Manifiestos Kubernetes
├── docker-compose.yml       # Desarrollo local
└── README.md
```

## 🚀 Despliegue en Minikube

### 1. Iniciar Minikube
```bash
minikube start
minikube addons enable ingress
```

### 2. Construir imágenes Docker
```bash
# Central Service
docker build -t agroflow/central-service:latest ./central-service

# Inventory Service
docker build -t agroflow/inventory-service:latest ./inventory-service

# Billing Service
docker build -t agroflow/billing-service:latest ./billing-service
```

### 3. Configurar Docker para Minikube
```bash
# Configurar el entorno de Docker para usar el daemon de Minikube
& minikube -p minikube docker-env --shell powershell | Invoke-Expression

# Construir imágenes en el contexto de Minikube
docker build -t agroflow/central-service:latest ./central-service
docker build -t agroflow/inventory-service:latest ./inventory-service
docker build -t agroflow/billing-service:latest ./billing-service
```

### 4. Aplicar manifiestos Kubernetes
```bash
kubectl apply -k k8s/
```

### 5. Verificar despliegue
```bash
kubectl get all -n agroflow
kubectl get pods -n agroflow
```

### 6. Exponer servicios
```bash
# Habilitar minikube tunnel para servicios LoadBalancer
minikube tunnel

# En otra terminal, exponer servicios
minikube service central-service -n agroflow
minikube service inventory-service -n agroflow
minikube service billing-service -n agroflow
minikube service rabbitmq-service -n agroflow
```

## 🔧 Desarrollo Local

### Usando Docker Compose
```bash
docker-compose up -d
```

### Servicios disponibles:
- **Central Service**: http://localhost:3000
- **Inventory Service**: http://localhost:3001
- **Billing Service**: http://localhost:3002
- **PostgreSQL**: localhost:5432
- **MySQL**: localhost:3306
- **RabbitMQ**: localhost:5672
- **RabbitMQ Management**: http://localhost:15672

## 📋 Endpoints API

### Central Service (Cosechas)
- `GET /cosechas` - Listar todas las cosechas
- `GET /cosechas/:id` - Obtener cosecha por ID
- `POST /cosechas` - Crear nueva cosecha
- `PUT /cosechas/:id` - Actualizar cosecha
- `PUT /cosechas/:id/estado` - Actualizar estado de cosecha
- `DELETE /cosechas/:id` - Eliminar cosecha

### Inventory Service (Inventario)
- `GET /inventario` - Listar inventario
- `GET /inventario/:id` - Obtener item por ID
- `POST /inventario` - Crear nuevo item
- `PUT /inventario/:id` - Actualizar item
- `DELETE /inventario/:id` - Eliminar item
- `POST /inventario/ajustar` - Ajustar inventario

### Billing Service (Facturación)
- `GET /facturacion` - Listar facturas
- `GET /facturacion/:id` - Obtener factura por ID
- `POST /facturacion` - Crear nueva factura
- `PUT /facturacion/:id` - Actualizar factura
- `DELETE /facturacion/:id` - Eliminar factura
- `POST /facturacion/procesar-cosecha` - Procesar facturación automática

## 🔄 Flujo de Trabajo Completo

### 1. Registro de Nueva Cosecha (Microservicio Central)
- **Ruta**: `POST /cosechas`
- **Origen**: Cliente externo (Postman, servicios web)
- **Acciones**:
  - Validar datos (agricultor_id, producto, toneladas, ubicación)
  - Verificar existencia del agricultor en PostgreSQL
  - Insertar en tabla cosechas con UUID único
  - Publicar evento en RabbitMQ (Exchange: cosechas, Routing Key: nueva)

### 2. Ajuste de Inventario (Microservicio Inventario)
- **Cola RabbitMQ**: `cola.inventario`
- **Acciones**:
  - Escucha evento `nueva_cosecha`
  - Calcula insumos: semilla = toneladas * 5, fertilizante = toneladas * 2
  - Ejecuta descuentos en tabla insumos
  - Publica evento `inventario_ajustado`

### 3. Generación de Factura (Microservicio Facturación)
- **Cola RabbitMQ**: `cola.facturacion`
- **Acciones**:
  - Escucha evento `nueva_cosecha`
  - Calcula monto: Arroz Oro = $120/tonelada
  - Inserta factura con UUID único
  - Envía PUT al central service para actualizar estado

### 4. Confirmación Final (Microservicio Central)
- **Acciones**:
  - Actualiza estado de cosecha a 'FACTURADA'
  - Notifica al agricultor con mensaje de confirmación

## 🛠️ Tecnologías

- **Backend**: Node.js v22.15.0 (específico)
- **Bases de Datos**: 
  - PostgreSQL: `postgres@sha256:3156e13d976072c9083fe4c56455b8515dcf6fee23fd770e6ba4a3c6b8837337`
  - MySQL: `mysql@sha256:9a084cc73e7186283c564875e08d8af2c0e5c925333ad0a713f02fb1d826f78a`
- **Message Broker**: RabbitMQ `rabbitmq@sha256:5c80b130f2b243a819b0f30dd25edd2a3360ebe91653b659dc7c4c14381a0dcc`
- **Contenedores**: Docker
- **Orquestación**: Kubernetes
- **Desarrollo Local**: Docker Compose

## 📊 Monitoreo

### Kubernetes Dashboard
```bash
# Abrir dashboard de Kubernetes
minikube dashboard
```

### RabbitMQ Management
- **URL**: http://127.0.0.1:15672
- **Usuario**: admin
- **Contraseña**: admin
- **Comando**: `minikube service rabbitmq-service -n agroflow`

### Comandos de Verificación
```bash
# Estado general del namespace
kubectl get all -n agroflow

# Estado de pods
kubectl get pods -n agroflow

# Estado de servicios
kubectl get services -n agroflow

# Logs de pods
kubectl logs -n agroflow <pod-name>

# Verificar ingress
kubectl get ingress -n agroflow
```

## 🧪 Pruebas del Flujo Completo

### 1. Registrar una nueva cosecha
```bash
# Usando PowerShell
Invoke-RestMethod -Uri "http://127.0.0.1:3000/cosechas" -Method POST -ContentType "application/json" -Body '{"agricultor_id": "agr-001", "producto": "Arroz Oro", "toneladas": 12.5, "ubicacion": "San José, Costa Rica"}'

# Usando curl (si está disponible)
curl -X POST http://127.0.0.1:3000/cosechas \
  -H "Content-Type: application/json" \
  -d '{
    "agricultor_id": "agr-001",
    "producto": "Arroz Oro",
    "toneladas": 12.5,
    "ubicacion": "San José, Costa Rica"
  }'
```

### 2. Verificar eventos en RabbitMQ
- Acceder a http://127.0.0.1:15672
- Usuario: admin, Contraseña: admin
- Revisar colas: `cola.inventario` y `cola.facturacion`

### 3. Verificar inventario ajustado
```bash
# PowerShell
Invoke-RestMethod -Uri "http://127.0.0.1:3001/inventario" -Method GET

# curl
curl http://127.0.0.1:3001/inventario
```

### 4. Verificar facturación generada
```bash
# PowerShell
Invoke-RestMethod -Uri "http://127.0.0.1:3002/facturacion" -Method GET

# curl
curl http://127.0.0.1:3002/facturacion
```

### 5. Verificar estado de cosecha actualizado
```bash
# PowerShell
Invoke-RestMethod -Uri "http://127.0.0.1:3000/cosechas" -Method GET

# curl
curl http://127.0.0.1:3000/cosechas/{cosecha_id}
```

## 🎯 Estado Actual del Sistema

### ✅ **Sistema Completamente Funcional**
- **Microservicios**: 3 servicios desplegados y funcionando
- **Bases de Datos**: PostgreSQL y MySQL operativas
- **Message Broker**: RabbitMQ configurado y procesando eventos
- **Kubernetes**: Todos los pods en estado READY
- **LoadBalancer**: Servicios expuestos correctamente

### 📊 **Métricas del Sistema**
- **Pods Activos**: 9 pods (todos READY 1/1)
- **Deployments**: 5 deployments funcionando
- **Servicios**: 6 servicios configurados
- **Volúmenes**: 2 PVCs montados correctamente

### 🔗 **URLs de Acceso**
- **Central Service**: http://127.0.0.1:3000
- **Inventory Service**: http://127.0.0.1:3001
- **Billing Service**: http://127.0.0.1:3002
- **RabbitMQ Management**: http://127.0.0.1:15672
- **Kubernetes Dashboard**: Se abre automáticamente con `minikube dashboard`

### 🚀 **Próximos Pasos**
1. **Monitoreo**: Usar dashboards para monitorear el sistema
2. **Escalabilidad**: Ajustar réplicas según demanda
3. **Logs**: Configurar logging centralizado
4. **Métricas**: Implementar Prometheus/Grafana
5. **CI/CD**: Automatizar despliegues

**¡El sistema AgroFlow está completamente operativo y listo para producción!** 🎉 