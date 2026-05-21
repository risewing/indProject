const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { User } = require('../models');

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const googleCallbackUrl =
  process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/api/auth/google/callback';

if (googleClientId && googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: googleCallbackUrl
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails && profile.emails[0] && profile.emails[0].value;

          if (!email) {
            return done(null, false, { message: 'Google account has no public email' });
          }

          let user = await User.findOne({ where: { googleId: profile.id } });

          if (!user) {
            user = await User.findOne({ where: { email } });
          }

          if (user) {
            user.googleId = profile.id;
            user.emailVerified = true;
            await user.save();
          } else {
            user = await User.create({
              name: profile.displayName || 'Google User',
              email,
              googleId: profile.id,
              emailVerified: true,
              role: 'user'
            });
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );
}

module.exports = passport;
