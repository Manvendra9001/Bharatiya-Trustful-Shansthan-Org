import EncryptedMessageForm from '@/components/EncryptedMessageForm';
import { ORGANIZATION_CONTACT } from '@/data/siteContent';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function ContactPage() {
  useDocumentTitle('Contact');

  return (
    <main>
      <section>
        <div className="wrap">
          <h1>Contact us</h1>
          <p className="lead">
            Have a question or want to partner with Bharatiya Trustful Sansthan?
            Reach us directly or send an encrypted message below.
          </p>

          <div className="grid two">
            <article className="card">
              <h2>Visit &amp; Direct Contact</h2>
              <p>
                <strong>Address:</strong>
                <br />
                {ORGANIZATION_CONTACT.address}
              </p>
              <p>
                <strong>Phone:</strong>{' '}
                <a href={`tel:${ORGANIZATION_CONTACT.landline}`}>
                  {ORGANIZATION_CONTACT.landline}
                </a>
                <br />
                <strong>Mobile:</strong>{' '}
                <a href={`tel:${ORGANIZATION_CONTACT.mobile}`}>
                  {ORGANIZATION_CONTACT.mobile}
                </a>
                <br />
                <strong>{ORGANIZATION_CONTACT.outreachContactName}:</strong>{' '}
                <a href={`tel:${ORGANIZATION_CONTACT.outreachPhone}`}>
                  {ORGANIZATION_CONTACT.outreachPhone}
                </a>
              </p>
              <p>
                <strong>Email:</strong>{' '}
                <a href={`mailto:${ORGANIZATION_CONTACT.email}`}>
                  {ORGANIZATION_CONTACT.email}
                </a>
                <br />
                <strong>Website:</strong>{' '}
                <a
                  href={ORGANIZATION_CONTACT.website}
                  target="_blank"
                  rel="noreferrer"
                >
                  {ORGANIZATION_CONTACT.websiteLabel}
                </a>
              </p>
            </article>

            <div>
              <h2>Send a Secure Message</h2>
              <p>Your message is encrypted before it leaves your device.</p>
              <EncryptedMessageForm
                sourceLabel="Contact Page"
                messageLabel="Message"
                wide
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
