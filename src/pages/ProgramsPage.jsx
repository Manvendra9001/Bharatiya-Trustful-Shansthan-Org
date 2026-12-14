import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function ProgramsPage() {
  useDocumentTitle('Programs');

  return (
    <main>
      <section>
        <div className="wrap">
          <h1>A Holistic Approach to Empowerment</h1>
          <p className="lead">
            Our programs combine foundational education, practical skills,
            digital literacy, health awareness and community support.
          </p>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <h2>1. Remedial Learning</h2>
          <p>
            <em>Every child deserves to read, write, and count.</em>
          </p>
          <p>
            Our flagship literacy program reaches children who have never had
            access to formal schooling or who have learning gaps. Trained
            educators use structured, child-friendly curricula to build strong
            reading, writing and numeracy foundations.
          </p>
          <ul className="styled-list">
            <li>Structured learning for ages 5–14</li>
            <li>Trained community educators in every center</li>
            <li>Bilingual instruction (Hindi + regional languages)</li>
            <li>Regular assessments and progress tracking</li>
          </ul>
        </div>
      </section>

      <section>
        <div className="wrap">
          <h2>2. Vocational Skills Awareness</h2>
          <p>
            <em>Skills that earn respect and independence.</em>
          </p>

          <h4>Computer Awareness &amp; Digital Literacy</h4>
          <p>
            Awareness sessions and practical training that introduce children
            and youth to basic computer operations, digital tools and the
            importance of technology in education, employment and everyday life.
          </p>

          <h4>Cyber Safety &amp; Security Awareness</h4>
          <p>
            Campaigns on safe internet usage, online privacy, data protection,
            cybercrime prevention, digital fraud, social media safety and
            responsible digital behavior.
          </p>

          <h4>Financial Literacy &amp; Awareness</h4>
          <p>
            Sessions for youth, women and underserved communities on budgeting,
            saving, banking services, digital payments, financial fraud
            prevention and responsible money management.
          </p>
        </div>
      </section>

      <section className="alt">
        <div className="wrap">
          <h2>3. Vocational Training for Employability</h2>
          <p>
            Education and skills reach their full potential when they lead to
            sustainable livelihoods.
          </p>
          <p>
            <strong>Hands-on training:</strong> we equip youth and adults with
            job-ready, industry-relevant trade skills.
          </p>
          <p>
            <strong>Career pathways:</strong> we bridge the gap between
            training and employment, helping people secure dignified jobs or
            start small self-employment ventures.
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <h2>4. Social Needs Program</h2>
          <p>
            Strong communities are built when no one is left behind in times of
            need.
          </p>
          <p>
            <strong>Community support:</strong> we respond to local challenges,
            from health and hygiene awareness drives to essential resource
            distribution and crisis support for vulnerable families.
          </p>
        </div>
      </section>

      <section className="cta">
        <div className="wrap">
          <h2>Support a Program Today</h2>
          <p>
            Your support directly funds a child&apos;s education, a meal or a
            skill that changes their life.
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
