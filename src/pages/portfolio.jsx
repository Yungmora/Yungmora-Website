
const experience = [
  {
    organization: "Independent Music Production",
    role: "Music Producer, Beatmaker & Sound Engineer",
    period: "2019 – Present",
    details: [
      "Developed hands-on experience in music production, beatmaking and audio engineering.",
      "Worked across instrumental creation, recording, editing, mixing and mastering.",
      "Built an extensive catalogue of over 10,000 released and unreleased beats and instrumentals.",
      "Explored multiple musical styles, including Afrobeats, Amapiano, Trap and Hip-Hop.",
    ],
  },
  {
    organization: "Triumph Edu Radio",
    role: "Sound Engineer",
    period: "2020 – 2023",
    details: [
      "Worked in radio sound engineering and audio production.",
      "Supported sound operations and audio delivery in a broadcast environment.",
    ],
  },
  {
    organization: "Radio Lagos",
    role: "Industrial Trainee",
    period: "2021",
    details: [
      "Gained practical exposure to radio broadcasting operations.",
      "Undertook industrial training within the English Department and automation room.",
    ],
  },
  {
    organization: "Gold Nation Entertainment",
    role: "Music Production Training",
    period: "2014 – 2018",
    details: [
      "Developed foundational music production and sound engineering knowledge.",
      "Strengthened practical understanding of instrumental creation and audio production.",
    ],
  },
];

const projects = [
  {
    name: "PACE SETTER",
    type: "Upcoming Album",
    status: "In Development",
    description:
      "An upcoming album project representing an evolving musical direction, creative growth and the journey of Yung Mora as a producer and artist.",
  },
  {
    name: "SILENT SPEECH",
    type: "Instrumental Collection",
    status: "Project",
    description:
      "A five-track instrumental collection exploring different moods, musical expressions and storytelling through sound without words.",
  },
  {
    name: "Bad Habit EP",
    type: "Released Music Project",
    status: "Released",
    description:
      "An EP released in 2023 and revisited through a remaster in 2025.",
  },
  {
    name: "Sunergos",
    type: "Instrumental Release",
    status: "Released",
    description:
      "An original instrumental production released in 2022, representing part of my journey in developing and sharing my sound.",
  },
];

const competencies = [
  "Music Production",
  "Beatmaking",
  "Composition",
  "Audio Recording",
  "Sound Engineering",
  "Audio Editing",
  "Mixing & Mastering",
  "Afrobeats",
  "Amapiano",
  "Trap & Hip-Hop",
  "Frontend Development",
  "HTML & CSS",
  "JavaScript",
  "React",
  "Git & GitHub",
];

const Portfolio = () => {
  return (
    <main className="portfolio-page cv-page">

      {/* CV HEADER */}
      <header className="cv-header">
        <span className="music-eyebrow">PROFESSIONAL PORTFOLIO</span>

        <h1>Chikezie Samuel Emeka</h1>

        <h2>
          Music Producer · Beatmaker · Sound Engineer · Programmer
        </h2>

        <p className="cv-location">Lagos, Nigeria</p>

        <div className="cv-divider"></div>

        <p className="cv-summary">
          A creative professional with a background in music production,
          sound engineering, radio operations and computer science.
          Combining years of musical development with practical
          production experience and technical skills.
        </p>
      </header>

      {/* PROFESSIONAL JOURNEY */}
      <section className="cv-section">
        <span className="music-eyebrow">CAREER & EXPERIENCE</span>
        <h2>Professional Journey</h2>

        <div className="cv-timeline">
          {experience.map((item) => (
            <article className="cv-entry" key={item.organization}>
              <div className="cv-entry-heading">
                <h3>{item.organization}</h3>
                <h4>{item.role}</h4>
                <span className="cv-period">{item.period}</span>
              </div>

              <ul>
                {item.details.map((detail, index) => (
                  <li key={index}>{detail}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* CREATIVE WORK */}
      <section className="cv-section">
        <span className="music-eyebrow">DISCOGRAPHY & CREATIVE WORK</span>
        <h2>Instrumentals & Music Projects</h2>

        <p className="cv-section-intro">
          A selection of released music, instrumental projects and
          creative work currently in development.
        </p>

        <div className="cv-project-list">
          {projects.map((project) => (
            <article className="cv-project" key={project.name}>
              <span className="tag">{project.type}</span>

              <h3>{project.name}</h3>

              <span className="portfolio-status">{project.status}</span>

              <p>{project.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* EDUCATION */}
      <section className="cv-section">
        <span className="music-eyebrow">ACADEMIC BACKGROUND</span>
        <h2>Education</h2>

        <article className="cv-entry">
          <h3>National Open University of Nigeria (NOUN)</h3>
          <h4>B.Sc. Computer Science</h4>
          <span className="cv-period">2016 – 2021</span>
        </article>

        <article className="cv-entry">
          <h3>Kinos Computer Institute</h3>
          <h4>Computer Engineering Training</h4>
          <span className="cv-period">2015 – 2016</span>
        </article>
      </section>

      {/* CERTIFICATIONS */}
      <section className="cv-section">
        <span className="music-eyebrow">PROFESSIONAL DEVELOPMENT</span>
        <h2>Training & Certifications</h2>

        <div className="cv-certifications">
          <article className="cv-entry">
            <h3>TS Academy</h3>
            <p>Frontend Development</p>
          </article>

          <article className="cv-entry">
            <h3>freeCodeCamp</h3>
            <p>Responsive Web Design</p>
            <p>HTML & CSS</p>
            <p>JavaScript</p>
          </article>

          <article className="cv-entry">
            <h3>Mercor</h3>
            <p>AI Agent Training & Certification</p>
          </article>
        </div>
      </section>

      {/* RECOGNITION */}
      <section className="cv-section">
        <span className="music-eyebrow">RECOGNITION</span>
        <h2>Achievement</h2>

        <article className="cv-entry cv-award">
          <h3>Tarstar S1</h3>
          <h4>Best Sound Engineer</h4>
          <p>Recognition received for sound engineering work.</p>
        </article>
      </section>

      {/* SKILLS */}
      <section className="cv-section">
        <span className="music-eyebrow">AREAS OF COMPETENCE</span>
        <h2>Skills & Competencies</h2>

        <div className="cv-skills">
          {competencies.map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
      </section>

      {/* ABOUT THE PRODUCER - LAST SECTION */}
      <section className="cv-section cv-about">
        <span className="music-eyebrow">ABOUT THE PRODUCER</span>
        <h2>The Story Behind the Sound</h2>

        <p>
          My journey into music production began in 2011, driven by
          curiosity, creativity and a growing fascination with how
          music is made. What started as an exploration gradually
          became a serious pursuit, opening my eyes to the art,
          technical discipline and creative possibilities behind
          sound.
        </p>

        <p>
          By 2014, I had begun developing a deeper understanding of
          music production and sound engineering. Through training
          and continued practice, particularly during my time with
          Gold Nation Entertainment between 2014 and 2018, I started
          building the foundation that would shape my musical journey.
        </p>

        <p>
          Around 2019, my journey entered a more hands-on phase.
          I began developing practical experience in creating beats,
          producing music, recording audio and working through the
          different stages of sound production. Over time, my work
          expanded into editing, mixing, mastering and sound
          engineering, allowing me to understand music beyond
          composition alone.
        </p>

        <p>
          My professional experience also took me into radio
          environments, including my work at Triumph Edu Radio
          between 2020 and 2023 and industrial training at Radio
          Lagos in 2021. These experiences broadened my understanding
          of audio, broadcast operations and the importance of
          precision and consistency in sound.
        </p>

        <p>
          As Yung Mora, I continue to create instrumentals, develop
          original music and explore different musical directions.
          My projects include Sunergos, Bad Habit EP, SILENT SPEECH
          and the upcoming PACE SETTER album. Alongside my creative
          work, my background in Computer Science and frontend
          development reflects another side of me: a passion for
          technology, problem-solving and building things.
        </p>

        <p>
          My journey is still unfolding. Every beat, every recording,
          every project and every new skill adds another chapter to
          the work I am building. Music remains the foundation of
          my creative identity, while technology and sound continue
          to shape how I think, create and grow.
        </p>

        <p className="cv-about-signature">
          Chikezie Samuel Emeka
          <br />
          <span>Yung Mora</span>
        </p>
      </section>

    </main>
  );
};

export default Portfolio;
