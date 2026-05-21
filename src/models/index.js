const { Sequelize } = require('sequelize');
const databaseConfig = require('../config/database');
const createUserModel = require('./User');
const createPostModel = require('./Post');

const sequelize = new Sequelize(
  databaseConfig.database,
  databaseConfig.user,
  databaseConfig.password,
  {
    host: databaseConfig.host,
    port: databaseConfig.port,
    dialect: 'mysql',
    logging: false
  }
);

const User = createUserModel(sequelize);
const Post = createPostModel(sequelize);

User.hasMany(Post, {
  foreignKey: {
    name: 'userId',
    allowNull: false
  },
  as: 'posts',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});

Post.belongsTo(User, {
  foreignKey: {
    name: 'userId',
    allowNull: false
  },
  as: 'author'
});

module.exports = {
  sequelize,
  User,
  Post
};
