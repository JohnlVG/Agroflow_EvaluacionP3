const express = require('express');
const app = express();
const cosechasRouter = require('./routes/cosechas');
const { connect: connectRabbitMQ } = require('./utils/rabbitmq');
require('dotenv').config();

app.use(express.json());
app.use('/cosechas', cosechasRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Central Service running on port ${PORT}`);
  setTimeout(() => {
    connectRabbitMQ();
  }, 2000);
}); 