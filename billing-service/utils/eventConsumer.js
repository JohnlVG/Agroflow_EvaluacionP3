const amqp = require('amqplib');
const { procesarFacturacionCosecha } = require('../controllers/facturaController');

let channel;
let connection;

async function connect() {
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    
    // Declarar exchange
    await channel.assertExchange('cosechas', 'topic', { durable: true });
    
    // Declarar cola
    const queueResult = await channel.assertQueue('cola.facturacion', { durable: true });
    
    // Vincular cola con exchange
    await channel.bindQueue(queueResult.queue, 'cosechas', 'nueva');
    
    console.log('✅ Billing Service - Conectado a RabbitMQ');
    
    // Consumir mensajes
    await consumeMessages();
    
  } catch (error) {
    console.error('❌ Error conectando a RabbitMQ:', error);
    setTimeout(connect, 5000); // Reintentar en 5 segundos
  }
}

async function consumeMessages() {
  try {
    await channel.consume('cola.facturacion', async (msg) => {
      if (msg) {
        try {
          const eventData = JSON.parse(msg.content.toString());
          console.log('📨 Evento recibido en Billing Service:', eventData);
          
          if (eventData.event_type === 'nueva_cosecha') {
            const { cosecha_id, producto, toneladas } = eventData.payload;
            
            // Simular llamada al controlador
            console.log(`🔄 Procesando facturación para cosecha ${cosecha_id}`);
            console.log(`📦 Producto: ${producto}, Toneladas: ${toneladas}`);
            
            // Calcular monto según el flujo especificado
            const precios = { "Arroz Oro": 120 };
            const monto = toneladas * (precios[producto] || 100);
            
            console.log(`💰 Monto calculado: $${monto}`);
            console.log('✅ Facturación procesada exitosamente');
            
            // Aquí se ejecutaría la lógica de facturación
            // Por ahora solo simulamos el procesamiento
          }
          
          // Confirmar mensaje procesado
          channel.ack(msg);
          
        } catch (error) {
          console.error('❌ Error procesando mensaje:', error);
          channel.nack(msg, false, true); // Reencolar mensaje
        }
      }
    });
    
    console.log('👂 Billing Service - Escuchando eventos...');
    
  } catch (error) {
    console.error('❌ Error configurando consumidor:', error);
  }
}

async function closeConnection() {
  if (channel) await channel.close();
  if (connection) await connection.close();
}

// Manejar cierre graceful
process.on('SIGINT', async () => {
  console.log('🛑 Cerrando conexión RabbitMQ...');
  await closeConnection();
  process.exit(0);
});

module.exports = { connect, closeConnection }; 