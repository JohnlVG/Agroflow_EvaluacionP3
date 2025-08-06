const amqp = require('amqplib');
let channel;

async function connect() {
  const connection = await amqp.connect(process.env.RABBITMQ_URL);
  channel = await connection.createChannel();
}

function publish(exchange, routingKey, message) {
  channel.publish(exchange, routingKey, Buffer.from(JSON.stringify(message)));
}

module.exports = { connect, publish }; 