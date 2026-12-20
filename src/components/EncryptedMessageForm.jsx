import { useState } from 'react';
import * as openpgp from 'openpgp';
import { apiRequest } from '@/lib/api';
import { isValidPhoneOrEmail } from '@/lib/contactValidation';

export default function EncryptedMessageForm({
  sourceLabel = 'Volunteer Form',
  messageLabel = 'Your message',
  wide = false,
}) {
  const [name, setName] = useState('');
  const [reach, setReach] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isValidPhoneOrEmail(reach)) {
      setStatus({ type: 'error', text: 'Enter a valid email address or phone number.' });
      return;
    }
    setSubmitting(true);
    setStatus({ type: '', text: 'Loading encryption key…' });

    try {
      const { public_keys: publicKeys } = await apiRequest('/api/keys/public/', {
        signal: AbortSignal.timeout(20000),
      });
      if (!publicKeys?.length) {
        throw new Error('No founder public key is available right now.');
      }

      setStatus({ type: '', text: 'Encrypting your message…' });
      const encryptionKeys = await Promise.all(
        publicKeys.map((armoredKey) => openpgp.readKey({ armoredKey }))
      );

      const text = `[${sourceLabel}]\nName: ${name}\nContact: ${reach}\n\n${message}`;
      const secret = await openpgp.encrypt({
        message: await openpgp.createMessage({ text }),
        encryptionKeys,
      });

      setStatus({ type: '', text: 'Sending encrypted message…' });
      await apiRequest('/api/messages/', {
        method: 'POST',
        body: { secret },
        signal: AbortSignal.timeout(20000),
      });

      setName('');
      setReach('');
      setMessage('');
      setStatus({
        type: 'success',
        text: 'Thank you! Your message was encrypted and sent securely.',
      });
    } catch (err) {
      console.error(err);
      setStatus({
        type: 'error',
        text: err.name === 'TimeoutError' || err.name === 'AbortError'
          ? 'The server took too long to respond. Check your connection and try again.'
          : err.message || 'Not sent. Please try again later.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className={`form-box ${wide ? 'wide' : ''}`}
      onSubmit={handleSubmit}
    >
      <label className="field">
        Name
        <input
          name="name"
          maxLength={100}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <label className="field">
        Phone or email
        <input
          name="reach"
          type="text"
          autoComplete="email"
          placeholder="name@example.com or +91 98765 43210"
          maxLength={100}
          required
          value={reach}
          onChange={(e) => setReach(e.target.value)}
        />
      </label>
      <small>Enter a valid email address or phone number.</small>

      <label className="field">
        {messageLabel}
        <textarea
          name="message"
          rows={5}
          maxLength={3000}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>

      <div>
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Sending…' : 'Send'}
        </button>
      </div>

      {status.text && (
        <p className={`status-text ${status.type}`}>{status.text}</p>
      )}
    </form>
  );
}
