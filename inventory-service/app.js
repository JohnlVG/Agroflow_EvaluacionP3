const express = require('express');
const app = express();
const inventarioRouter = require('./routes/inventario');
const { connect: connectRabbitMQ } = require('./utils/eventConsumer');
require('dotenv').config();

app.use(express.json());
app.use('/inventario', inventarioRouter);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Inventory Service running on port ${PORT}`);
  
  // Conectar a RabbitMQ después de iniciar el servidor
  setTimeout(() => {
    connectRabbitMQ();
  }, 2000);
}); 