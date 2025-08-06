const express = require('express');
const app = express();
const facturacionRouter = require('./routes/facturacion');
const { connect: connectRabbitMQ } = require('./utils/eventConsumer');
require('dotenv').config();

app.use(express.json());
app.use('/facturacion', facturacionRouter);

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Billing Service running on port ${PORT}`);
  
  // Conectar a RabbitMQ después de iniciar el servidor
  setTimeout(() => {
    connectRabbitMQ();
  }, 2000);
}); 