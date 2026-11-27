'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle, Loader2, Send, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { hasErrors, validateContact, type ContactErrors, type ContactFields } from '@/lib/contact';
import { submitContactForm } from '@/lib/db';

type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

const EMPTY_FIELDS: ContactFields = { name: '', email: '', message: '' };

const fieldClass = (hasError: boolean) =>
  `bg-transparent border-gray-600 text-white placeholder-gray-400 ${hasError ? 'border-red-500' : 'focus:border-brand'}`;

const errorId = (field: keyof ContactFields) => `contact-${field}-error`;

const errorLink = (field: keyof ContactFields, error?: string) => ({
  'aria-invalid': Boolean(error),
  'aria-describedby': error ? errorId(field) : undefined,
});

const FieldError = ({ field, message }: { field: keyof ContactFields; message?: string }) =>
  message ? (
    <p id={errorId(field)} className="text-red-500 text-sm mt-1">
      {message}
    </p>
  ) : null;

const SentConfirmation = ({ onReset }: { onReset: () => void }) => (
  <div className="text-center space-y-4 p-6">
    <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
    <h3 className="text-lg font-semibold text-white">Message Sent!</h3>
    <p className="text-gray-300">
      Thanks for reaching out. I&apos;ll get back to you as soon as possible.
    </p>
    <Button onClick={onReset} variant="brand">
      Send Another Message
    </Button>
  </div>
);

export const ContactForm = () => {
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const submitting = status === 'submitting';

  const update = (field: keyof ContactFields, value: string) => {
    setFields((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateContact(fields);
    setErrors(found);
    if (hasErrors(found)) return;
    setStatus('submitting');
    try {
      await submitContactForm(fields);
      setFields(EMPTY_FIELDS);
      setStatus('success');
    } catch {
      setStatus('error');
    }
  };

  if (status === 'success') return <SentConfirmation onReset={() => setStatus('idle')} />;

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4 p-6" noValidate>
      <div>
        <Input
          type="text"
          placeholder="Your Name"
          aria-label="Your Name"
          {...errorLink('name', errors.name)}
          value={fields.name}
          onChange={(event) => update('name', event.target.value)}
          className={fieldClass(!!errors.name)}
          disabled={submitting}
        />
        <FieldError field="name" message={errors.name} />
      </div>
      <div>
        <Input
          type="email"
          placeholder="Your Email"
          aria-label="Your Email"
          {...errorLink('email', errors.email)}
          value={fields.email}
          onChange={(event) => update('email', event.target.value)}
          className={fieldClass(!!errors.email)}
          disabled={submitting}
        />
        <FieldError field="email" message={errors.email} />
      </div>
      <div>
        <Textarea
          placeholder="Your Message"
          aria-label="Your Message"
          {...errorLink('message', errors.message)}
          value={fields.message}
          onChange={(event) => update('message', event.target.value)}
          className={`${fieldClass(!!errors.message)} min-h-[100px]`}
          disabled={submitting}
        />
        <FieldError field="message" message={errors.message} />
      </div>
      {status === 'error' && (
        <div className="flex items-center space-x-2 text-red-500 text-sm" role="alert">
          <XCircle className="h-4 w-4" />
          <span>Failed to send message. Please try again.</span>
        </div>
      )}
      <Button
        type="submit"
        disabled={submitting}
        variant="brand"
        className="w-full hover:scale-100"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {submitting ? 'Sending...' : 'Send Message'}
      </Button>
    </form>
  );
};
