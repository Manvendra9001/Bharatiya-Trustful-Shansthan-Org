import { useCallback, useEffect, useState } from 'react';
import * as openpgp from 'openpgp';
import {
  apiRequest,
  getCurrentUser,
  loginWithPassword,
  logout,
} from '@/lib/api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function AdminPage() {
  useDocumentTitle("Founders' Portal");

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [lockedKey, setLockedKey] = useState(null);
  const [activeTab, setActiveTab] = useState('messages');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [newPass1, setNewPass1] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [unlockPass, setUnlockPass] = useState('');

  const [messages, setMessages] = useState([]);
  const [donations, setDonations] = useState([]);
  const [donationsNote, setDonationsNote] = useState('');
  const [status, setStatus] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const isFounder = Boolean(user?.is_founder);

  const hydrateAccount = useCallback(async (currentUser) => {
    if (!currentUser) {
      setUser(null);
      setLockedKey(null);
      setMessages([]);
      setDonations([]);
      return;
    }

    setUser(currentUser);

    if (currentUser.is_founder) {
      try {
        const keyRes = await apiRequest('/api/keys/me/');
        setLockedKey(keyRes.private_key ?? null);
      } catch (err) {
        setStatus({ type: 'error', text: 'Error: ' + err.message });
      }
    } else {
      setLockedKey(null);
    }

    try {
      const donationRes = await apiRequest('/api/donations/');
      setDonationsNote('');
      setDonations(donationRes.donations || []);
    } catch (err) {
      setDonationsNote(err.message || 'Unable to load donations right now.');
      setDonations([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser().then(async (currentUser) => {
      if (!active) return;
      await hydrateAccount(currentUser);
      setAuthLoading(false);
    });
    return () => {
      active = false;
    };
  }, [hydrateAccount]);

  async function handleLogin(event) {
    event.preventDefault();
    setBusy(true);
    setStatus({ type: '', text: 'Logging in…' });

    try {
      const signedInUser = await loginWithPassword(loginEmail, loginPassword);
      await hydrateAccount(signedInUser);
      setLoginPassword('');
      setStatus({ type: '', text: '' });
    } catch (err) {
      setStatus({ type: 'error', text: 'Login failed: ' + err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateKey(event) {
    event.preventDefault();
    if (newPass1 !== newPass2) {
      setStatus({ type: 'error', text: 'The two passwords do not match.' });
      return;
    }

    setBusy(true);
    setStatus({ type: '', text: 'Creating your key…' });

    try {
      const { privateKey, publicKey } = await openpgp.generateKey({
        userIDs: [{ name: 'Founder' }],
        passphrase: newPass1,
      });

      await apiRequest('/api/keys/me/', {
        method: 'POST',
        body: {
          public_key: publicKey,
          private_key: privateKey,
        },
      });

      setLockedKey(privateKey);
      setNewPass1('');
      setNewPass2('');
      setStatus({
        type: 'success',
        text: 'Key created. Enter your unlock password.',
      });
    } catch (err) {
      setStatus({ type: 'error', text: 'Error: ' + err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleUnlock(event) {
    event.preventDefault();
    setBusy(true);
    setStatus({ type: '', text: 'Unlocking…' });

    try {
      let privateKey;
      try {
        privateKey = await openpgp.decryptKey({
          privateKey: await openpgp.readPrivateKey({ armoredKey: lockedKey }),
          passphrase: unlockPass,
        });
      } catch {
        setStatus({ type: 'error', text: 'Wrong unlock password.' });
        return;
      }

      const { messages: rows } = await apiRequest('/api/messages/');
      const decrypted = [];
      for (const row of rows) {
        let text;
        try {
          const message = await openpgp.readMessage({
            armoredMessage: row.secret,
          });
          text = (await openpgp.decrypt({ message, decryptionKeys: privateKey }))
            .data;
        } catch {
          text = 'This message could not be opened with your key.';
        }
        decrypted.push({
          id: row.id || row.created_at,
          createdAt: row.created_at,
          text,
        });
      }

      setMessages(decrypted);
      setUnlockPass('');
      setStatus({ type: 'success', text: `${decrypted.length} message(s)` });
    } catch (err) {
      setStatus({ type: 'error', text: 'Error: ' + err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteMessage(message) {
    if (!window.confirm('Permanently delete this message? This cannot be undone.')) {
      return;
    }
    setBusy(true);
    setStatus({ type: '', text: 'Deleting message…' });
    try {
      await apiRequest(`/api/messages/${message.id}/`, { method: 'DELETE' });
      setMessages((current) => current.filter((item) => item.id !== message.id));
      setStatus({ type: 'success', text: 'Message deleted.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'Unable to delete this message.' });
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    logout();
    setUser(null);
    setLockedKey(null);
    setMessages([]);
    setDonations([]);
    setStatus({ type: '', text: '' });
  }

  if (authLoading) {
    return (
      <main>
        <section>
          <div className="wrap">
            <div className="panel">
              <h1>Portal</h1>
              <p>Checking session…</p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <section>
        <div className="wrap">
          <div className="panel">
            <h1>Founders&apos; Portal</h1>

            {status.text && (
              <p className={`status-text ${status.type}`}>{status.text}</p>
            )}

            {!user ? (
              <form className="form-box wide" onSubmit={handleLogin}>
                <label className="field">
                  Email or username
                  <input
                    type="text"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                </label>
                <label className="field">
                  Login password
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </label>
                <div>
                  <button className="btn" type="submit" disabled={busy}>
                    {busy ? 'Logging in…' : 'Log in'}
                  </button>
                </div>
              </form>
            ) : !isFounder ? (
              <div>
                <p>
                  Signed in as <strong>{user.email}</strong>. Founder access is
                  required for this portal.
                </p>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </div>
            ) : (
              <div>
                <p>
                  Signed in as <strong>{user.email}</strong>{' '}
                  {isFounder ? '(Founder)' : '(Member)'}
                </p>

                <div className="tab-row">
                  {isFounder && (
                    <button
                      type="button"
                      className={`preset-btn ${
                        activeTab === 'messages' ? 'active' : ''
                      }`}
                      onClick={() => setActiveTab('messages')}
                    >
                      Encrypted Messages
                    </button>
                  )}
                  <button
                    type="button"
                    className={`preset-btn ${
                      !isFounder || activeTab === 'donations' ? 'active' : ''
                    }`}
                    onClick={() => setActiveTab('donations')}
                  >
                    {isFounder ? 'All Donations' : 'My Donations'}
                  </button>
                  <button
                    type="button"
                    className="preset-btn"
                    onClick={handleLogout}
                  >
                    Log out
                  </button>
                  {user.is_staff && (
                    <a
                      className="preset-btn"
                      href="/django-admin/"
                      style={{ textDecoration: 'none' }}
                    >
                      Django Admin ↗
                    </a>
                  )}
                </div>

                {isFounder && activeTab === 'messages' && (
                  <div>
                    {!lockedKey ? (
                      <form
                        className="form-box wide"
                        onSubmit={handleCreateKey}
                      >
                        <h2>First time: create your unlock password</h2>
                        <p>
                          At least 12 characters, different from your login
                          password.{' '}
                          <strong>
                            If you forget it, your messages cannot be recovered.
                          </strong>
                        </p>
                        <label className="field">
                          Unlock password
                          <input
                            type="password"
                            minLength={12}
                            required
                            value={newPass1}
                            onChange={(e) => setNewPass1(e.target.value)}
                          />
                        </label>
                        <label className="field">
                          Type it again
                          <input
                            type="password"
                            minLength={12}
                            required
                            value={newPass2}
                            onChange={(e) => setNewPass2(e.target.value)}
                          />
                        </label>
                        <div>
                          <button className="btn" type="submit" disabled={busy}>
                            Create key
                          </button>
                        </div>
                      </form>
                    ) : !isFounder ? (
              <div>
                <p>
                  Signed in as <strong>{user.email}</strong>. Founder access is
                  required for this portal.
                </p>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </div>
            ) : (
                      <form className="form-box wide" onSubmit={handleUnlock}>
                        <label className="field">
                          Unlock password
                          <input
                            type="password"
                            required
                            value={unlockPass}
                            onChange={(e) => setUnlockPass(e.target.value)}
                          />
                        </label>
                        <div>
                          <button className="btn" type="submit" disabled={busy}>
                            {busy ? 'Unlocking…' : 'Show messages'}
                          </button>
                        </div>
                      </form>
                    )}

                    {messages.map((msg) => (
                      <div key={msg.id} className="msg-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                          <div className="msg-meta">
                            {new Date(msg.createdAt).toLocaleString()}
                          </div>
                          <button
                            type="button"
                            className="preset-btn"
                            disabled={busy}
                            onClick={() => handleDeleteMessage(msg)}
                          >
                            Delete
                          </button>
                        </div>
                        {msg.text}
                      </div>
                    ))}
                  </div>
                )}

                {(!isFounder || activeTab === 'donations') && (
                  <div>
                    {donationsNote ? (
                      <div className="note-box">{donationsNote}</div>
                    ) : donations.length === 0 ? (
                      <p>No donations recorded yet.</p>
                    ) : !isFounder ? (
              <div>
                <p>
                  Signed in as <strong>{user.email}</strong>. Founder access is
                  required for this portal.
                </p>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </div>
            ) : (
                      donations.map((d) => (
                        <div key={d.id} className="msg-card">
                          <div className="msg-meta">
                            {new Date(d.created_at).toLocaleString()} ·{' '}
                            {d.provider} · {d.status.toUpperCase()}
                          </div>
                          <strong>
                            {d.currency} {(d.amount_paise / 100).toFixed(2)}
                          </strong>{' '}
                          — {d.program}
                          <br />
                          {d.donor_name} ({d.donor_email})
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
