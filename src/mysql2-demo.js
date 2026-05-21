const pool = require('./db/mysqlPool');

async function runSqlQueries() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(150) NOT NULL,
      content TEXT NOT NULL,
      userId INT NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_posts_users
        FOREIGN KEY (userId) REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
    )
  `);

  await pool.execute(
    `
      INSERT INTO users (name, email)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE name = VALUES(name)
    `,
    ['Oleg', 'oleg@example.com']
  );

  const [users] = await pool.execute('SELECT id, name, email FROM users WHERE email = ?', [
    'oleg@example.com'
  ]);
  const user = users[0];

  const [createdPost] = await pool.execute(
    `
      INSERT INTO posts (title, content, userId)
      VALUES (?, ?, ?)
    `,
    ['First Japan travel post', 'Route idea: Tokyo, Kyoto, Mount Fuji.', user.id]
  );

  await pool.execute('UPDATE posts SET title = ? WHERE id = ?', [
    'Updated Japan travel post',
    createdPost.insertId
  ]);

  const [postToDelete] = await pool.execute(
    `
      INSERT INTO posts (title, content, userId)
      VALUES (?, ?, ?)
    `,
    ['Temporary post for DELETE', 'This row is created only to show DELETE.', user.id]
  );

  await pool.execute('DELETE FROM posts WHERE id = ?', [postToDelete.insertId]);

  const [posts] = await pool.execute(
    `
      SELECT
        posts.id,
        posts.title,
        posts.content,
        users.name AS authorName,
        users.email AS authorEmail
      FROM posts
      INNER JOIN users ON users.id = posts.userId
      ORDER BY posts.id DESC
    `
  );

  console.table(posts);
}

runSqlQueries()
  .catch((error) => {
    console.error('MySQL query error:', error.message);
  })
  .finally(async () => {
    await pool.end();
  });
