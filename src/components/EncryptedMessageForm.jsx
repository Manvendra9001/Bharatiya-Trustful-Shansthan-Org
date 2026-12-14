import { useState } from 'react';
import * as openpgp from 'openpgp';
import { apiRequest } from '@/lib/api';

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
    setSubmitting(true);
    setStatus({ type: '', text: 'Encrypting…' });

    try {
      const { public_keys: publicKeys } = await apiRequest('/api/keys/public/');
      if (!publicKeys?.length) {
        throw new Error('No founder public key is available right now.');
      }

      const encryptionKeys = await Promise.all(
        publicKeys.map((armoredKey) => openpgp.readKey({ armoredKey }))
      );

      const text = `[${sourceLabel}]\nName: ${name}\nContact: ${reach}\n\n${message}`;
      const secret = await openpgp.encrypt({
        message: await openpgp.createMessage({ text }),
        encryptionKeys,
      });

      await apiRequest('/api/messages/', {
        method: 'POST',
        body: { secret },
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
        text: err.message || 'Not sent. Please try again later.',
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
          maxLength={100}
          required
          value={reach}
          onChange={(e) => setReach(e.target.value)}
        />
      </label>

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
