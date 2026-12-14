import { Link } from 'react-router-dom';
import EncryptedMessageForm from '@/components/EncryptedMessageForm';
import {
  COLLAGE_IMAGES,
  PROJECTS,
  TEAM_MEMBERS,
  WHAT_WE_DO,
} from '@/data/siteContent';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function HomePage() {
  useDocumentTitle();

  return (
    <main>
      <section className="hero" id="home">
        <div>
          <h1>
            Give Every Child A <span className="mark">Brighter Future</span>
          </h1>
          <p>
            We strengthen foundational learning and skills so that
            underprivileged children can live with dignity.
          </p>
          <Link className="btn" to="/get-involved">
            Donate Now →
          </Link>
          <Link className="btn outline" to="/programs">
            Our Programs →
          </Link>
          <ul className="values">
            <li>
              ❤️<span>Care</span>
            </li>
            <li>
              🌱<span>Growth</span>
            </li>
            <li>
              🎓<span>Education</span>
            </li>
          </ul>
        </div>
        <div>
          <img
            className="illustration"
            src="/hero.png"
            alt="Two children reading above an open book, with gears and rising arrows"
          />
        </div>
      </section>

      <section className="who" id="about">
        <div className="collage">
          {COLLAGE_IMAGES.map((img) => (
            <img
              key={img.src}
              src={img.src}
              alt={img.alt}
              className={img.tall ? 'tall' : undefined}
            />
          ))}
          <div className="badge">
            <strong>5–14</strong>Age group for learning
          </div>
        </div>
        <div>
          <h2>
            <span className="mark">Who We Are</span>
          </h2>
          <p>
            <strong>Bharatiya Trustful Sansthan</strong> believes every child
            deserves quality education, equal opportunities and the confidence
            to dream beyond their circumstances.
          </p>
          <p>
            <strong>Our vision:</strong> a society where every child can learn,
            gain meaningful skills and thrive in their community.
          </p>
          <Link className="btn outline" to="/about">
            Learn More →
          </Link>
        </div>
      </section>

      <section className="center" id="programs">
        <h2>
          <span className="mark">What We Do</span>
        </h2>
        <p>Programs that work together to build brighter futures.</p>
        <div className="grid four">
          {WHAT_WE_DO.map((item) => (
            <div key={item.title} className={`tile ${item.tone}`}>
              <i>{item.icon}</i>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="soft">
        <div className="wrap">
          <h2>
            <span className="mark">Our Projects</span>
          </h2>
          <div className="grid three">
            {PROJECTS.map((project) => (
              <article key={project.title} className="card">
                <img src={project.image} alt={project.alt} />
                <h3>{project.title}</h3>
                <p>{project.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="center" id="team">
        <h2>
          <span className="mark">Meet Our Team</span>
        </h2>
        <p>The people behind the mission.</p>
        <div className="grid three">
          {TEAM_MEMBERS.map((member) => (
            <article key={member.name} className="card member">
              <b>{member.initials}</b>
              <h3>{member.name}</h3>
              <p>
                <strong>{member.role}</strong>
              </p>
              <p>{member.shortBio}</p>
              {member.phone && (
                <p>
                  <a href={`tel:${member.phone}`}>📞 {member.phone}</a>
                </p>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="center soft" id="volunteer">
        <h2>
          <span className="mark">Volunteer With Us</span>
        </h2>
        <p>Your message is encrypted before it leaves your device.</p>
        <EncryptedMessageForm sourceLabel="Home Volunteer Form" />
      </section>

      <section className="cta" id="donate">
        <h2>Help a child build their future</h2>
        <p>
          Support education, digital literacy and vocational training for
          children and youth.
        </p>
        <Link className="btn" to="/get-involved">
          Donate Today →
        </Link>
      </section>
    </main>
  );
}
