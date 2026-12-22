const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function isValidEmail(email) {
  return EMAIL_REGEX.test(email);
}

function isValidPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function validateRegisterInput({ name, email, phone, password, confirm_password }) {
  if (!name || !email || !phone || !password || !confirm_password) {
    return "All fields are required.";
  }
  if (!isValidEmail(email)) {
    return "Please enter a valid email address.";
  }
  if (!isValidPhone(phone)) {
    return "Please enter a valid phone number.";
  }
  if (password.length < 6) {
    return "Password must be at least 6 characters.";
  }
  if (password !== confirm_password) {
    return "Passwords do not match.";
  }
  return null;
}

function validateLoginInput({ email, password }) {
  if (!email || !password) {
    return "Please enter both email and password.";
  }
  return null;
}

module.exports = {
  isValidEmail,
  isValidPhone,
  validateRegisterInput,
  validateLoginInput,
};
