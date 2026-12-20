import { useState } from 'react';
import { apiRequest } from '@/lib/api';
import { isValidEmail, isValidPhone } from '@/lib/contactValidation';

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];
const PROGRAMS = [
  'General Fund',
  'Remedial Learning',
  'Skills Awareness',
  'Vocational Training',
  'Social Needs',
];

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function DonateForm() {
  const [amount, setAmount] = useState(1000);
  const [program, setProgram] = useState(PROGRAMS[0]);
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  async function handleDonate(event) {
    event.preventDefault();
    if (!isValidEmail(donorEmail)) {
      setStatus({ type: 'error', text: 'Enter a valid email address.' });
      return;
    }
    if (donorPhone && !isValidPhone(donorPhone)) {
      setStatus({ type: 'error', text: 'Enter a valid phone number or leave it blank.' });
      return;
    }
    setLoading(true);
    setStatus({ type: '', text: 'Creating payment order…' });

    try {
      const payload = await apiRequest('/api/payments/create-order/', {
        method: 'POST',
        body: {
          amountInRupees: Number(amount),
          program,
          donorName,
          donorEmail,
          donorPhone,
        },
      });

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setStatus({
          type: 'error',
          text: 'Failed to load Razorpay Checkout SDK.',
        });
        return;
      }

      const rzp = new window.Razorpay({
        key: payload.keyId,
        amount: payload.amountPaise,
        currency: payload.currency,
        name: 'Bharatiya Trustful Sansthan',
        description: `Donation — ${program}`,
        order_id: payload.orderId,
        prefill: {
          name: donorName,
          email: donorEmail,
          contact: donorPhone,
        },
        handler: async function (rzpResponse) {
          setStatus({ type: '', text: 'Verifying payment signature…' });
          try {
            const verifyData = await apiRequest('/api/payments/verify/', {
              method: 'POST',
              body: {
                orderId: rzpResponse.razorpay_order_id,
                paymentId: rzpResponse.razorpay_payment_id,
                signature: rzpResponse.razorpay_signature,
              },
            });
            setStatus({
              type: 'success',
              text: `Thank you! Payment verified (Ref: ${verifyData.paymentId}).`,
            });
          } catch (verifyErr) {
            setStatus({
              type: 'error',
              text: verifyErr.message || 'Payment verification failed.',
            });
          }
        },
      });

      rzp.open();
      setStatus({
        type: '',
        text: 'Complete the payment in the checkout window.',
      });
    } catch (err) {
      console.error(err);
      setStatus({
        type: 'error',
        text: err.message || 'Unable to initiate payment.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="form-box wide" onSubmit={handleDonate}>
      <div className="field">
        <span>Choose amount (INR)</span>
        <div className="preset-row">
          {PRESET_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`preset-btn ${Number(amount) === preset ? 'active' : ''}`}
              onClick={() => setAmount(preset)}
            >
              ₹{preset.toLocaleString('en-IN')}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        Custom amount (INR)
        <input
          type="number"
          min={50}
          step={1}
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>

      <label className="field">
        Support a program
        <select
          value={program}
          onChange={(e) => setProgram(e.target.value)}
        >
          {PROGRAMS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Full Name
        <input
          required
          maxLength={100}
          value={donorName}
          onChange={(e) => setDonorName(e.target.value)}
        />
      </label>

      <label className="field">
        Email
        <input
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={120}
          value={donorEmail}
          onChange={(e) => setDonorEmail(e.target.value)}
        />
      </label>

      <label className="field">
        Phone (optional)
        <input
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="+91 98765 43210"
          maxLength={20}
          value={donorPhone}
          onChange={(e) => setDonorPhone(e.target.value)}
        />
      </label>

      <div>
        <button className="btn" type="submit" disabled={loading}>
          {loading
            ? 'Preparing checkout…'
            : `Donate ₹${Number(amount || 0).toLocaleString('en-IN')} →`}
        </button>
      </div>

      {status.text && (
        <p className={`status-text ${status.type}`}>{status.text}</p>
      )}
    </form>
  );
}
