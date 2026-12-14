import { useSearchParams } from 'react-router-dom';
import DonateForm from '@/components/DonateForm';
import EncryptedMessageForm from '@/components/EncryptedMessageForm';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function GetInvolvedPage() {
  useDocumentTitle('Get Involved');
  const [searchParams] = useSearchParams();
  const paymentStatus = searchParams.get('status');

  return (
    <main>
      <section>
        <div className="wrap">
          <h1>Get Involved</h1>
          <h2>Donate</h2>
          <p className="lead">
            Every contribution supports remedial education, digital literacy,
            and community care.
          </p>
          {paymentStatus === 'success' && (
            <p className="status-text success">
              Thank you! Your donation checkout completed.
            </p>
          )}
          {paymentStatus === 'cancelled' && (
            <p className="status-text error">
              Donation checkout was cancelled. You can try again anytime.
            </p>
          )}
          <DonateForm />
        </div>
      </section>

      <section className="alt" id="volunteer">
        <div className="wrap">
          <h2>Volunteer with us</h2>
          <p>
            Your message is end-to-end encrypted with OpenPGP before it is sent
            to our founders.
          </p>
          <EncryptedMessageForm
            sourceLabel="Get Involved Volunteer Form"
            messageLabel="How would you like to help?"
            wide
          />
        </div>
      </section>
    </main>
  );
}
