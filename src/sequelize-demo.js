const { sequelize, User, Post } = require('./models');

async function runSequelizeDemo() {
  await sequelize.authenticate();
  await sequelize.sync();

  const [user] = await User.findOrCreate({
    where: { email: 'sakura@example.com' },
    defaults: {
      name: 'Sakura Guide'
    }
  });

  const post = await Post.create({
    title: 'Kyoto spring route',
    content: 'Visit Fushimi Inari, Gion, and Kiyomizu-dera.',
    userId: user.id
  });

  await post.update({
    title: 'Updated Kyoto spring route'
  });

  const temporaryPost = await Post.create({
    title: 'Temporary Sequelize post',
    content: 'This row is created only to show destroy().',
    userId: user.id
  });

  await temporaryPost.destroy();

  const usersWithPosts = await User.findAll({
    include: {
      model: Post,
      as: 'posts'
    },
    order: [
      ['id', 'ASC'],
      [{ model: Post, as: 'posts' }, 'id', 'DESC']
    ]
  });

  const result = usersWithPosts.map((currentUser) => ({
    id: currentUser.id,
    name: currentUser.name,
    email: currentUser.email,
    posts: currentUser.posts.map((post) => ({
      id: post.id,
      title: post.title
    }))
  }));

  console.dir(result, { depth: null });
}

runSequelizeDemo()
  .catch((error) => {
    console.error('Sequelize error:', error.message);
  })
  .finally(async () => {
    await sequelize.close();
  });
