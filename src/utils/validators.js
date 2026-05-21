function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateRegisterData({ name, email, password, confirmPassword }) {
  if (!name || !email || !password || !confirmPassword) {
    return 'All fields are required';
  }

  if (!isValidEmail(email)) {
    return 'Invalid email';
  }

  if (password.length < 6) {
    return 'Password must contain at least 6 characters';
  }

  if (password !== confirmPassword) {
    return 'Password confirmation does not match';
  }

  return null;
}

function validatePasswordChange({ oldPassword, newPassword, confirmNewPassword }) {
  if (!oldPassword || !newPassword || !confirmNewPassword) {
    return 'All password fields are required';
  }

  if (newPassword.length < 6) {
    return 'New password must contain at least 6 characters';
  }

  if (newPassword !== confirmNewPassword) {
    return 'New password confirmation does not match';
  }

  return null;
}

module.exports = {
  isValidEmail,
  validateRegisterData,
  validatePasswordChange
};
