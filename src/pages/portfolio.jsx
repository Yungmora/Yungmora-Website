
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const getYear = (value) => {
  if (!value) return ''
  return String(value).slice(0, 4)
}

const formatPeriod = (start, end, isCurrent = false) => {
  const startYear = getYear(start)
  const endYear = isCurrent ? 'Present' : getYear(end)

  if (startYear && endYear) return `${startYear} – ${endYear}`
  return startYear || endYear || ''
}

const Portfolio = () => {
  const [profile, setProfile] = useState(null)
  const [experience, setExperience] = useState([])
  const [projects, setProjects] = useState([])
  const [credits, setCredits] = useState([])
  const [education, setEducation] = useState([])
  const [certifications, setCertifications] = useState([])
  const [recognition, setRecognition] = useState([])
  const [competencies, setCompetencies] = useState([])

  useEffect(() => {
    let active = true

    async function loadPortfolio() {
      const results = await Promise.all([
        supabase
          .from('portfolio_profile')
          .select('*')
          .eq('id', true)
          .eq('status', 'published')
          .maybeSingle(),

        supabase
          .from('professional_experience')
          .select('*')
          .eq('status', 'published')
          .order('start_date', { ascending: false }),

        supabase
          .from('portfolio_projects')
          .select('*')
          .eq('status', 'published')
          .order('project_date', { ascending: false }),

        supabase
          .from('education')
          .select('*')
          .eq('status', 'published')
          .order('display_order', { ascending: true }),

        supabase
          .from('certifications')
          .select('*')
          .eq('status', 'published')
          .order('display_order', { ascending: true }),

        supabase
          .from('recognition')
          .select('*')
          .eq('status', 'published')
          .order('display_order', { ascending: true }),

        supabase
          .from('competencies')
          .select('*')
          .eq('status', 'published')
          .order('display_order', { ascending: true }),
      ])

      if (!active) return

      const [
        profileResult,
        experienceResult,
        projectsResult,
        educationResult,
        certificationsResult,
        recognitionResult,
        competenciesResult,
      ] = results

      const resultGroups = [
        ['profile', profileResult],
        ['experience', experienceResult],
        ['projects', projectsResult],
        ['education', educationResult],
        ['certifications', certificationsResult],
        ['recognition', recognitionResult],
        ['competencies', competenciesResult],
      ]

      resultGroups.forEach(([section, result]) => {
        if (result.error) {
          console.error(`Unable to load portfolio ${section}:`, result.error)
        }
      })

      setProfile(profileResult.data || null)
      setExperience(experienceResult.data || [])
      setProjects(projectsResult.data || [])
      setEducation(educationResult.data || [])
      setCertifications(certificationsResult.data || [])
      setRecognition(recognitionResult.data || [])
      setCompetencies(competenciesResult.data || [])
      const projectIds = (projectsResult.data || []).map((project) => project.id)
      if (projectIds.length > 0) {
        const { data, error } = await supabase
          .from('production_credits')
          .select('id, project_id, artist_name, role, contribution')
          .in('project_id', projectIds)

        if (!active) return
        if (error) {
          console.error('Unable to load portfolio credits:', error)
        } else {
          setCredits(data || [])
        }
      }
    }

    loadPortfolio()

    return () => {
      active = false
    }
  }, [])

  return (
    <main className="portfolio-page cv-page">

      {/* CV HEADER */}
      <header className="cv-header">
        <span className="music-eyebrow">PROFESSIONAL PORTFOLIO</span>

        <h1>
          {profile?.full_name || 'Chikezie Samuel Emeka'}
        </h1>

        <h2>
          {profile?.professional_title ||
            'Music Producer · Beatmaker · Sound Engineer · Programmer'}
        </h2>

        <p className="cv-location">
          {profile?.location || 'Lagos, Nigeria'}
        </p>

        <div className="cv-divider"></div>

        {profile?.summary && (
          <p className="cv-summary">
            {profile.summary}
          </p>
        )}
      </header>

      {/* PROFESSIONAL JOURNEY */}
      {experience.length > 0 && (
        <section className="cv-section">
          <span className="music-eyebrow">CAREER & EXPERIENCE</span>
          <h2>Professional Journey</h2>

          <div className="cv-timeline">
            {experience.map((item) => (
              <article className="cv-entry" key={item.id}>
                <div className="cv-entry-heading">
                  <h3>{item.organisation}</h3>
                  <h4>{item.position}</h4>

                  {formatPeriod(
                    item.start_date,
                    item.end_date,
                    item.is_current
                  ) && (
                    <span className="cv-period">
                      {formatPeriod(
                        item.start_date,
                        item.end_date,
                        item.is_current
                      )}
                    </span>
                  )}
                </div>

                {item.description && (
                  Array.isArray(item.description) ? (
                    <ul>
                      {item.description.map((detail, index) => (
                        <li key={index}>{detail}</li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ whiteSpace: 'pre-line' }}>
                      {item.description}
                    </p>
                  )
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* CREATIVE WORK */}
      {projects.length > 0 && (
        <section className="cv-section">
          <span className="music-eyebrow">DISCOGRAPHY & CREATIVE WORK</span>
          <h2>Instrumentals & Music Projects</h2>

          <p className="cv-section-intro">
            A selection of released music, instrumental projects and
            creative work.
          </p>

          <div className="cv-project-list">
            {projects.map((project) => (
              <article className="cv-project" key={project.id}>
                {project.project_type && (
                  <span className="tag">{project.project_type}</span>
                )}

                <h3>{project.title}</h3>

{project.display_status && (
  <span className="portfolio-status">
    {project.display_status
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')}
  </span>
)}

                {project.description && (
                  <p>{project.description}</p>
                )}
                {credits.filter((credit) => credit.project_id === project.id).map((credit) => (
                  <p key={credit.id}>
                    <strong>{credit.role || 'Production credit'}</strong>
                    {credit.artist_name ? ' · ' + credit.artist_name : ''}
                    {credit.contribution ? ' — ' + credit.contribution : ''}
                  </p>
                ))}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* EDUCATION */}
      {education.length > 0 && (
        <section className="cv-section">
          <span className="music-eyebrow">ACADEMIC BACKGROUND</span>
          <h2>Education</h2>

          {education.map((item) => (
            <article className="cv-entry" key={item.id}>
              <h3>{item.institution}</h3>

              <h4>
                {item.qualification}
                {item.field_of_study
                  ? ` · ${item.field_of_study}`
                  : ''}
              </h4>

              {formatPeriod(item.start_year, item.end_year) && (
                <span className="cv-period">
                  {formatPeriod(item.start_year, item.end_year)}
                </span>
              )}

              {item.description && <p>{item.description}</p>}
            </article>
          ))}
        </section>
      )}

      {/* CERTIFICATIONS */}
      {certifications.length > 0 && (
        <section className="cv-section">
          <span className="music-eyebrow">PROFESSIONAL DEVELOPMENT</span>
          <h2>Training & Certifications</h2>

          <div className="cv-certifications">
            {certifications.map((item) => (
              <article className="cv-entry" key={item.id}>
                <h3>{item.provider}</h3>
                <h4>{item.title}</h4>

                {item.description && <p>{item.description}</p>}

                {item.issue_date && (
                  <span className="cv-period">
                    {getYear(item.issue_date)}
                  </span>
                )}

                {item.credential_url && (
                  <p>
                    <a
                      href={item.credential_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View credential
                    </a>
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* RECOGNITION */}
      {recognition.length > 0 && (
        <section className="cv-section">
          <span className="music-eyebrow">RECOGNITION</span>
          <h2>Achievements</h2>

          {recognition.map((item) => (
            <article className="cv-entry cv-award" key={item.id}>
              <h3>{item.issuer}</h3>
              <h4>{item.title}</h4>

              {item.award_year && (
                <span className="cv-period">
                  {getYear(item.award_year)}
                </span>
              )}

              {item.description && <p>{item.description}</p>}
            </article>
          ))}
        </section>
      )}

      {/* SKILLS */}
      {competencies.length > 0 && (
        <section className="cv-section">
          <span className="music-eyebrow">AREAS OF COMPETENCE</span>
          <h2>Skills & Competencies</h2>

          <div className="cv-skills">
            {competencies.map((skill) => (
              <span key={skill.id}>{skill.name}</span>
            ))}
          </div>
        </section>
      )}

      {/* ABOUT THE PRODUCER */}
      {profile?.biography && (
        <section className="cv-section cv-about">
          <span className="music-eyebrow">ABOUT THE PRODUCER</span>
          <h2>The Story Behind the Sound</h2>

          <p style={{ whiteSpace: 'pre-line' }}>
            {profile.biography}
          </p>

          <p className="cv-about-signature">
            {profile.full_name || 'Chikezie Samuel Emeka'}
            <br />
            <span>Yung Mora</span>
          </p>
        </section>
      )}

    </main>
  )
}

export default Portfolio
