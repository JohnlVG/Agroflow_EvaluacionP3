const amqp = require('amqplib');
const { ajustarInventario } = require('../controllers/inventarioController');

let channel;
let connection;

async function connect() {
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    
    // Declarar exchange
    await channel.assertExchange('cosechas', 'topic', { durable: true });
    
    // Declarar cola
    const queueResult = await channel.assertQueue('cola.inventario', { durable: true });
    
    // Vincular cola con exchange
    await channel.bindQueue(queueResult.queue, 'cosechas', 'nueva');
    
    console.log('✅ Inventory Service - Conectado a RabbitMQ');
    
    // Consumir mensajes
    await consumeMessages();
    
  } catch (error) {
    console.error('❌ Error conectando a RabbitMQ:', error);
    setTimeout(connect, 5000); // Reintentar en 5 segundos
  }
}

async function consumeMessages() {
  try {
    await channel.consume('cola.inventario', async (msg) => {
      if (msg) {
        try {
          const eventData = JSON.parse(msg.content.toString());
          console.log('📨 Evento recibido en Inventory Service:', eventData);
          
          if (eventData.event_type === 'nueva_cosecha') {
            const { cosecha_id, producto, toneladas, requiere_insumos } = eventData.payload;
            
            // Simular llamada al controlador
            console.log(`🔄 Procesando ajuste de inventario para cosecha ${cosecha_id}`);
            console.log(`📦 Producto: ${producto}, Toneladas: ${toneladas}`);
            console.log(`🔧 Insumos requeridos: ${requiere_insumos.join(', ')}`);
            
            // Aquí se ejecutaría la lógica de ajuste de inventario
            // Por ahora solo simulamos el procesamiento
            console.log('✅ Inventario ajustado exitosamente');
            
            // Publicar evento de confirmación
            const confirmacionEvento = {
              evento: "inventario_ajustado",
              cosecha_id: cosecha_id,
              status: "OK"
            };
            
            channel.publish('cosechas', 'inventario_ajustado', Buffer.from(JSON.stringify(confirmacionEvento)));
            console.log('📤 Evento de confirmación enviado');
          }
          
          // Confirmar mensaje procesado
          channel.ack(msg);
          
        } catch (error) {
          console.error('❌ Error procesando mensaje:', error);
          channel.nack(msg, false, true); // Reencolar mensaje
        }
      }
    });
    
    console.log('👂 Inventory Service - Escuchando eventos...');
    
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