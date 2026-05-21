# Node.js, MySQL2 and Sequelize

This project uses the existing XAMPP MySQL database:

```text
japan_travel
```

## Setup

1. Install Node.js.
2. Start MySQL in XAMPP.
3. Create a local environment file:

```bash
copy .env.example .env
```

4. Install dependencies:

```bash
npm install
```

## Run raw SQL queries with mysql2

```bash
npm run sql
```

The script in `src/mysql2-demo.js` connects to MySQL through `mysql2`, creates `users` and `posts` tables if needed, inserts example rows, and runs a `JOIN` query.

## Run Sequelize ORM example

```bash
npm run sequelize
```

Sequelize files:

- `src/models/User.js` - User model.
- `src/models/Post.js` - Post model.
- `src/models/index.js` - Sequelize connection and relations.

The One-to-Many relation is:

```js
User.hasMany(Post, { as: 'posts', foreignKey: 'userId' });
Post.belongsTo(User, { as: 'author', foreignKey: 'userId' });
```
