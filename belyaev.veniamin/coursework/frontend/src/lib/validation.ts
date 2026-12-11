const PHONE_PATTERN = /^\+?[0-9()\s-]+$/;
const EMAIL_LOCAL_PATTERN = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/;
const EMAIL_DOMAIN_LABEL_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
const EMAIL_TLD_PATTERN = /^[A-Za-z]{2,63}$/;

/** Returns a user-facing validation message, or an empty string if the phone is valid. */
export function validatePhone(value: string): string {
  const phone = value.trim();
  if (!phone) {
    return 'Укажите номер телефона';
  }
  if (phone.length > 32) {
    return 'Номер телефона слишком длинный';
  }
  if (!PHONE_PATTERN.test(phone)) {
    return 'Введите корректный номер телефона';
  }

  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Введите корректный номер телефона';
  }

  const opened = (phone.match(/\(/g) ?? []).length;
  const closed = (phone.match(/\)/g) ?? []).length;
  if (opened !== closed) {
    return 'Введите корректный номер телефона';
  }

  return '';
}

/** E-mail is optional: an empty value is valid. */
export function validateEmail(value: string): string {
  const email = value.trim();
  if (!email) {
    return '';
  }
  if (email.length > 254) {
    return 'E-mail слишком длинный';
  }
  if (/\s/.test(email)) {
    return 'Введите корректный e-mail';
  }

  const at = email.indexOf('@');
  if (at <= 0 || at !== email.lastIndexOf('@') || at === email.length - 1) {
    return 'Введите корректный e-mail';
  }

  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !EMAIL_LOCAL_PATTERN.test(local)
  ) {
    return 'Введите корректный e-mail';
  }

  if (domain.length > 253) {
    return 'E-mail слишком длинный';
  }
  const labels = domain.split('.');
  if (
    labels.length < 2 ||
    labels.some((label) => !EMAIL_DOMAIN_LABEL_PATTERN.test(label))
  ) {
    return 'Введите корректный e-mail';
  }

  const tld = labels[labels.length - 1];
  if (!EMAIL_TLD_PATTERN.test(tld)) {
    return 'Введите корректный e-mail';
  }

  return '';
}
