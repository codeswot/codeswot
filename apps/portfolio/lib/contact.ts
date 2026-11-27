export interface ContactFields {
  name: string;
  email: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactFields, string>>;

export const MINIMUM_MESSAGE_LENGTH = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const nameError = (name: string) => (name.trim() ? undefined : 'Name is required');

const emailError = (email: string) => {
  if (!email.trim()) return 'Email is required';
  return EMAIL_PATTERN.test(email) ? undefined : 'Please enter a valid email address';
};

const messageError = (message: string) => {
  const trimmed = message.trim();
  if (!trimmed) return 'Message is required';
  return trimmed.length < MINIMUM_MESSAGE_LENGTH
    ? `Message must be at least ${MINIMUM_MESSAGE_LENGTH} characters long`
    : undefined;
};

export const validateContact = (fields: ContactFields): ContactErrors => {
  const errors: ContactErrors = {
    name: nameError(fields.name),
    email: emailError(fields.email),
    message: messageError(fields.message),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error !== undefined));
};

export const hasErrors = (errors: ContactErrors) => Object.keys(errors).length > 0;
