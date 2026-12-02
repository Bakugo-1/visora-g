import Link from "next/link";
import { ArrowRight, BookOpen, Check, ClipboardCheck, Sparkles, UsersRound } from "lucide-react";
import { LandingAuthLink } from "../components/LandingAuthLink";
import "./page.css";

const landingIcons = {
  book: BookOpen,
  practice: ClipboardCheck,
  ai: Sparkles,
  community: UsersRound,
  arrow: ArrowRight,
  check: Check,
} as const;

function Icon({ type }: { type: keyof typeof landingIcons }) {
  const LucideIcon = landingIcons[type];
  return <LucideIcon size={24} strokeWidth={1.8} aria-hidden="true" />;
}

const universities = ["University of Benin", "University of Lagos", "University of Ibadan", "Ahmadu Bello University", "University of Nigeria", "Other universities"];

export default function HomePage() {
  return (
    <>
      <header className="landing-header">
        <div className="landing-container landing-header-inner">
          <Link className="landing-wordmark" href="/" aria-label="Visora home">
            <span className="landing-mark"><img src="/assets/images/visora.png" alt="" /></span>
            <span>Visora</span>
          </Link>
          <nav className="landing-nav" aria-label="Primary navigation">
            <a href="#platform">Platform</a>
            <a href="#how-it-works">How it works</a>
            <a href="#community">Community</a>
          </nav>
          <div className="landing-actions">
            <LandingAuthLink className="landing-button landing-button-outline" signedOutHref="/login" hideWhenSignedIn>Sign in</LandingAuthLink>
            <LandingAuthLink className="landing-button landing-button-primary" signedOutHref="/register" signedInLabel={<>Continue <Icon type="arrow" /></>}>Register <Icon type="arrow" /></LandingAuthLink>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero" id="platform">
          <div className="landing-hero-decoration decoration-left" aria-hidden="true"><span /><span /><span /></div>
          <div className="landing-hero-decoration decoration-right" aria-hidden="true"><span /><span /><span /></div>
          <div className="landing-container landing-hero-grid">
            <div className="landing-hero-copy">
              <div className="hero-kicker"><span /> One academic space. Every study need.</div>
              <h1>Connect, Learn<br />and <span>Grow</span> with Visora</h1>
              <p className="hero-lead">A clearer way to find course resources, prepare for exams and learn alongside students across your university.</p>
              <div className="landing-hero-actions">
                <LandingAuthLink className="landing-button landing-button-primary" signedOutHref="/register" signedInLabel={<>Go to my dashboard <Icon type="arrow" /></>}>Start learning <Icon type="arrow" /></LandingAuthLink>
                <a className="landing-button landing-button-outline" href="#platform">Explore Visora</a>
              </div>
              <div className="hero-proof">
                <div className="proof-avatars"><span>IO</span><span>AM</span><span>UE</span></div>
                <p><strong>Built for the academic journey</strong><br />Learning resources · Practice · Community</p>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section feature-section">
          <div className="landing-container">
            <div className="premium-section-heading">
              <div><span className="section-eyebrow">The Visora platform</span><h2>Everything you need to move forward.</h2></div>
              <p>Organised around real academic needs, Visora brings learning, preparation and student connection into one focused experience.</p>
            </div>

            <div className="feature-mosaic">
              <article className="premium-feature feature-peach">
                <div className="feature-top"><span className="feature-index">01</span><span className="feature-icon"><Icon type="book" /></span></div>
                <div><h3>Learning resources</h3><p>Find course notes, lecture slides and study materials organised by university, level and semester.</p></div>
                <div className="feature-mini-preview resource-preview"><span /><span /><span /></div>
              </article>

              <article className="premium-feature feature-mint">
                <div className="feature-top"><span className="feature-index">02</span><span className="feature-icon"><Icon type="practice" /></span></div>
                <div><h3>Practice & assessments</h3><p>Prepare with past questions, timed tests, theory prompts and clear performance feedback.</p></div>
                <div className="feature-mini-preview practice-preview"><b /><b /><b /></div>
              </article>

              <article className="premium-feature feature-lavender">
                <div className="feature-top"><span className="feature-index">03</span><span className="feature-icon"><Icon type="ai" /></span></div>
                <div><h3>Ask Visora AI</h3><p>Get thoughtful explanations and academic support when a difficult concept needs another perspective.</p></div>
                <div className="feature-mini-preview ai-preview"><span /><span /></div>
              </article>

              <article className="premium-feature feature-yellow">
                <div className="feature-top"><span className="feature-index">04</span><span className="feature-icon"><Icon type="community" /></span></div>
                <div><h3>Student community</h3><p>Ask questions, share useful resources and grow alongside students in your academic community.</p></div>
                <div className="feature-mini-preview community-preview"><span /><span /><span /></div>
              </article>
            </div>
          </div>
        </section>

        <section className="landing-section how-section" id="how-it-works">
          <div className="landing-container">
            <div className="premium-section-heading centred">
              <div><span className="section-eyebrow">How Visora works</span><h2>Three steps from setup to study.</h2></div>
            </div>
            <div className="process-grid">
              {[['01','Create your account','Set up your student profile and academic details.'],['02','Enter your academic space','Choose your university, programme and current level.'],['03','Learn, practice and connect','Access resources, prepare for tests and join discussions.']].map(([number,title,copy]) => (
                <article className="process-card" key={number}><span>{number}</span><div className="process-line"/><h3>{title}</h3><p>{copy}</p></article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section showcase-section">
          <div className="landing-container showcase-grid">
            <div className="showcase-copy">
              <span className="section-eyebrow">Designed for focused learning</span>
              <h2>Your academic week, finally in context.</h2>
              <p>Move from course discovery to study resources and practice without losing direction.</p>
              <ul>
                <li><Icon type="check" /> Personalised academic context</li>
                <li><Icon type="check" /> Clearly organised course materials</li>
                <li><Icon type="check" /> Practical exam preparation</li>
              </ul>
              <LandingAuthLink className="landing-button landing-button-primary" signedOutHref="/register" signedInLabel={<>Continue learning <Icon type="arrow" /></>}>Explore the experience <Icon type="arrow" /></LandingAuthLink>
            </div>

            <div className="product-window">
              <div className="window-bar"><div><i/><i/><i/></div><span>visora.app/home</span></div>
              <div className="product-body">
                <aside><b>V</b><i/><i/><i/><i/><i/></aside>
                <div className="product-content">
                  <div className="product-heading"><div><small>300 Level · First Semester</small><h3>Good morning, Ifeoma</h3></div><div className="product-avatar">IO</div></div>
                  <div className="product-course-row"><article><span>Continue learning</span><h4>Visual Optics</h4><div><i/></div></article><article><span>Practice</span><h4>Clinical Optics</h4><strong>18 questions</strong></article></div>
                  <div className="product-resource"><span>PDF</span><div><b>Accommodation and presbyopia</b><small>Lecture note · OPT 301</small></div><em>View</em></div>
                  <div className="product-resource"><span>PDF</span><div><b>Binocular vision assessment</b><small>Clinical slide · OPT 307</small></div><em>View</em></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section university-section">
          <div className="landing-container">
            <div className="premium-section-heading">
              <div><span className="section-eyebrow">University communities</span><h2>Find your academic circle.</h2></div>
              <p>Designed to grow across Nigerian universities, beginning with a focused Optometry experience.</p>
            </div>
            <div className="university-pills">{universities.map((university,index)=><button className={index===0?'selected':''} key={university}>{university}</button>)}</div>
          </div>
        </section>

        <section className="community-section" id="community">
          <div className="landing-container community-grid">
            <div className="community-copy">
              <span className="section-eyebrow">Learn together</span>
              <h2>Knowledge feels lighter when it is shared.</h2>
              <p>Ask questions, exchange resources and follow conversations that help you understand more.</p>
              <div className="community-actions"><LandingAuthLink className="landing-button landing-button-primary" signedOutHref="/register" signedInHref="/community" signedInLabel={<>Open community <Icon type="arrow" /></>}>Join Visora <Icon type="arrow" /></LandingAuthLink><LandingAuthLink className="landing-button landing-button-outline" signedOutHref="/login" signedInHref="/community" signedInLabel="Learn more">Learn more</LandingAuthLink></div>
            </div>
            <div className="community-visual" aria-hidden="true"><div className="community-card card-a"><span>AM</span><p><b>Visual Optics</b><small>Shared a study note</small></p></div><div className="community-card card-b"><span>IO</span><p><b>Clinical Optics</b><small>Started a discussion</small></p></div><div className="community-card card-c"><span>UE</span><p><b>Ocular Anatomy</b><small>Saved a resource</small></p></div><Sparkles className="community-spark" size={58} strokeWidth={1.5} /></div>
          </div>
        </section>

        <section className="final-cta">
          <div className="landing-container final-cta-inner">
            <div><span className="section-eyebrow">Start with Visora</span><h2>Make your next study<br />session feel clearer.</h2></div>
            <div><p>Create your academic space and bring everything you need into one place.</p><LandingAuthLink className="landing-button landing-button-light" signedOutHref="/register" signedInLabel={<>Continue to Visora <Icon type="arrow" /></>}>Get started <Icon type="arrow" /></LandingAuthLink></div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <div><Link className="landing-wordmark" href="/"><span className="landing-mark"><img src="/assets/images/visora.png" alt="" /></span><span>Visora</span></Link><p>Learning, preparation and community for university students.</p></div>
          <nav aria-label="Footer navigation"><Link href="#platform">Platform</Link><Link href="#how-it-works">How it works</Link><Link href="#community">Community</Link><Link href="/login">Sign in</Link></nav>
          <div className="footer-meta"><span>© 2026 Visora</span><a href="#">Privacy</a><a href="#">Terms</a></div>
        </div>
      </footer>
    </>
  );
}
