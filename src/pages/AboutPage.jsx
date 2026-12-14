import { Link } from 'react-router-dom';
import { TEAM_MEMBERS } from '@/data/siteContent';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function AboutPage() {
  useDocumentTitle('About');

  return (
    <main>
      <section>
        <div className="wrap">
          <h1>Rooted in Purpose, Driven by People</h1>
          <p className="lead">
            Bharatiya Trustful Sansthan was born from a simple belief: every
            child, wherever they are born, deserves the tools to build a
            dignified life.
          </p>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <h2>How we began</h2>
          <p>
            Bharatiya Trustful Sansthan was founded with the conviction that
            education is not merely the transfer of knowledge; it is the most
            powerful instrument of social transformation. Our founders saw how
            entire communities remained trapped in poverty, not for lack of
            intelligence or will, but for lack of access and opportunity.
          </p>
          <p>
            Starting with a single learning center and a handful of volunteers,
            we reached out to children who had never seen the inside of a
            classroom. We taught them to read, to write and to dream, and then
            equipped them with practical skills.
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="grid two">
            <article className="card">
              <h3>Our Mission</h3>
              <p>
                To provide underprivileged children with education and skills
                that earn them social recognition, respect and the ability to
                lead lives of dignity.
              </p>
            </article>
            <article className="card">
              <h3>Our Vision</h3>
              <p>
                A society where every child has equal access to quality
                education, meaningful skills and the opportunity to thrive in
                their community.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <h2>Meet our team</h2>
          <div className="grid three">
            {TEAM_MEMBERS.map((member) => (
              <article key={member.name} className="card">
                <h3>{member.name}</h3>
                <p>
                  <strong>{member.role}</strong>
                </p>
                <p>{member.fullBio}</p>
                {member.phone && (
                  <p>
                    <a href={`tel:${member.phone}`}>📞 {member.phone}</a>
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="wrap">
          <h2>Be Part of the Change</h2>
          <p>
            Donate, volunteer or spread the word. Your support helps us reach
            more children.
          </p>
          <Link className="btn" to="/get-involved">
            Donate Today
          </Link>
          <Link className="btn ghost" to="/get-involved#volunteer">
            Volunteer With Us
          </Link>
        </div>
      </section>
    </main>
  );
}
