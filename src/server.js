require('dotenv').config();

const app = require('./app');
const { sequelize } = require('./models');

const port = Number(process.env.PORT || 3000);

async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Server start error:', error);
    process.exit(1);
  }
}

startServer();
