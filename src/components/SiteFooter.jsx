import { ORGANIZATION_CONTACT } from '@/data/siteContent';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <strong className="footer-title">{ORGANIZATION_CONTACT.name}</strong>
        <p className="footer-summary">
          Empowering underprivileged children through education and skills,
          building futures rooted in dignity, purpose and hope.
        </p>
        <p className="footer-address">{ORGANIZATION_CONTACT.address}</p>
        <p className="footer-contact">
          <a href={`tel:${ORGANIZATION_CONTACT.landline}`}>
            Ph. {ORGANIZATION_CONTACT.landline}
          </a>
          <a href={`tel:${ORGANIZATION_CONTACT.mobile}`}>
            M. {ORGANIZATION_CONTACT.mobile}
          </a>
          <a href={`tel:${ORGANIZATION_CONTACT.outreachPhone}`}>
            {ORGANIZATION_CONTACT.outreachContactName}:{' '}
            {ORGANIZATION_CONTACT.outreachPhone}
          </a>
          <a href={`mailto:${ORGANIZATION_CONTACT.email}`}>
            {ORGANIZATION_CONTACT.email}
          </a>
        </p>
        <p className="tag">© 2026 · Knowledge. Skills. Dignity.</p>
      </div>
    </footer>
  );
}
