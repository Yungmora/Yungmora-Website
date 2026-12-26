
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  uploadFile,
  getFileUrl,
  deleteFile
} from '../../lib/storage'

const sections = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'credits', label: 'Production Credits' },
  { id: 'competencies', label: 'Competencies' },
  { id: 'education', label: 'Education' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'recognition', label: 'Recognition' },
  { id: 'profile', label: 'Profile & Biography' }
]

const statusOptions = ['draft', 'published', 'archived']

function StatusSelect({ id, value, onChange }) {
  return (
    <div>
      <label htmlFor={id}>Publication status</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {statusOptions.map((status) => (
          <option key={status} value={status}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </option>
        ))}
      </select>
    </div>
  )
}

function FormActions({ onCancel, submitLabel, saving, editingId }) {
  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      <button type="submit" disabled={saving}>
        {saving ? 'Saving...' : submitLabel}
      </button>

      {editingId && (
        <button type="button" onClick={onCancel} disabled={saving}>
          Cancel Editing
        </button>
      )}
    </div>
  )
}

function PortfolioManager() {
  const [activeSection, setActiveSection] = useState('projects')

  const [projects, setProjects] = useState([])
  const [experiences, setExperiences] = useState([])
  const [credits, setCredits] = useState([])
  const [competencies, setCompetencies] = useState([])
  const [education, setEducation] = useState([])
  const [certifications, setCertifications] = useState([])
  const [recognition, setRecognition] = useState([])
  const [profile, setProfile] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)

  // Project form
  const [projectTitle, setProjectTitle] = useState('')
  const [projectType, setProjectType] = useState('')
  const [projectDescription, setProjectDescription] = useState('')
  const [projectDate, setProjectDate] = useState('')
  const [projectLinks, setProjectLinks] = useState('{}')
  const [projectStatus, setProjectStatus] = useState('draft')
  const [projectDisplayStatus, setProjectDisplayStatus] = useState('')
  const [artworkFile, setArtworkFile] = useState(null)
  const [artworkPreview, setArtworkPreview] = useState('')

  // Experience form
  const [organisation, setOrganisation] = useState('')
  const [position, setPosition] = useState('')
  const [experienceDescription, setExperienceDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [isCurrent, setIsCurrent] = useState(false)
  const [experienceStatus, setExperienceStatus] = useState('draft')

  // Production credit form
  const [creditProjectId, setCreditProjectId] = useState('')
  const [artistName, setArtistName] = useState('')
  const [creditRole, setCreditRole] = useState('')
  const [contribution, setContribution] = useState('')

  // Competency form
  const [competencyName, setCompetencyName] = useState('')
  const [competencyCategory, setCompetencyCategory] = useState('')
  const [competencyDescription, setCompetencyDescription] = useState('')
  const [competencyOrder, setCompetencyOrder] = useState('0')
  const [competencyStatus, setCompetencyStatus] = useState('published')

  // Education form
  const [institution, setInstitution] = useState('')
  const [qualification, setQualification] = useState('')
  const [fieldOfStudy, setFieldOfStudy] = useState('')
  const [educationDescription, setEducationDescription] = useState('')
  const [educationStartYear, setEducationStartYear] = useState('')
  const [educationEndYear, setEducationEndYear] = useState('')
  const [educationOrder, setEducationOrder] = useState('0')
  const [educationStatus, setEducationStatus] = useState('draft')

  // Certification form
  const [certificationProvider, setCertificationProvider] = useState('')
  const [certificationTitle, setCertificationTitle] = useState('')
  const [certificationDescription, setCertificationDescription] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [credentialUrl, setCredentialUrl] = useState('')
  const [certificationOrder, setCertificationOrder] = useState('0')
  const [certificationStatus, setCertificationStatus] = useState('draft')

  // Recognition form
  const [recognitionIssuer, setRecognitionIssuer] = useState('')
  const [recognitionTitle, setRecognitionTitle] = useState('')
  const [recognitionDescription, setRecognitionDescription] = useState('')
  const [awardYear, setAwardYear] = useState('')
  const [recognitionOrder, setRecognitionOrder] = useState('0')
  const [recognitionStatus, setRecognitionStatus] = useState('draft')

  // Profile form
  const [profileName, setProfileName] = useState('')
  const [profileTitle, setProfileTitle] = useState('')
  const [profileLocation, setProfileLocation] = useState('')
  const [profileSummary, setProfileSummary] = useState('')
  const [profileBiography, setProfileBiography] = useState('')
  const [profileStatus, setProfileStatus] = useState('draft')

  useEffect(() => {
    fetchAllData()
  }, [])

  useEffect(
    () => () => {
      if (artworkPreview.startsWith('blob:')) {
        URL.revokeObjectURL(artworkPreview)
      }
    },
    [artworkPreview]
  )

  async function fetchAllData() {
    setLoading(true)
    setError('')

    try {
      const [
        projectsResult,
        experiencesResult,
        creditsResult,
        competenciesResult,
        educationResult,
        certificationsResult,
        recognitionResult,
        profileResult
      ] = await Promise.all([
        supabase
          .from('portfolio_projects')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('professional_experience')
          .select('*')
          .order('start_date', { ascending: false }),

        supabase
          .from('production_credits')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('competencies')
          .select('*')
          .order('display_order', { ascending: true }),

        supabase
          .from('education')
          .select('*')
          .order('display_order', { ascending: true }),

        supabase
          .from('certifications')
          .select('*')
          .order('display_order', { ascending: true }),

        supabase
          .from('recognition')
          .select('*')
          .order('display_order', { ascending: true }),

        supabase
          .from('portfolio_profile')
          .select('*')
          .maybeSingle()
      ])

      const results = [
        projectsResult,
        experiencesResult,
        creditsResult,
        competenciesResult,
        educationResult,
        certificationsResult,
        recognitionResult,
        profileResult
      ]

      results.forEach((result) => {
        if (result.error) throw result.error
      })

      const projectsWithArtwork = await Promise.all(
        (projectsResult.data || []).map(async (project) => {
          if (!project.artwork) return project

          try {
            const artworkUrl = await getFileUrl(
              'portfolio-media',
              project.artwork
            )

            return { ...project, artworkUrl }
          } catch {
            return { ...project, artworkUrl: null }
          }
        })
      )

      setProjects(projectsWithArtwork)
      setExperiences(experiencesResult.data || [])
      setCredits(creditsResult.data || [])
      setCompetencies(competenciesResult.data || [])
      setEducation(educationResult.data || [])
      setCertifications(certificationsResult.data || [])
      setRecognition(recognitionResult.data || [])

      const savedProfile = profileResult.data
      setProfile(savedProfile || null)

      if (savedProfile) {
        setProfileName(savedProfile.full_name || '')
        setProfileTitle(savedProfile.professional_title || '')
        setProfileLocation(savedProfile.location || '')
        setProfileSummary(savedProfile.summary || '')
        setProfileBiography(savedProfile.biography || '')
        setProfileStatus(savedProfile.status || 'draft')
      }
    } catch (err) {
      setError(err.message || 'Unable to load portfolio data.')
    } finally {
      setLoading(false)
    }
  }

  function clearMessages() {
    setError('')
    setSuccess('')
  }

  function resetProjectForm() {
    setEditingId(null)
    setProjectTitle('')
    setProjectType('')
    setProjectDescription('')
    setProjectDate('')
    setProjectLinks('{}')
    setProjectStatus('draft')
    setProjectDisplayStatus('')
    setArtworkFile(null)
    setArtworkPreview('')

    const input = document.getElementById('portfolio-artwork')
    if (input) input.value = ''
  }

  function resetExperienceForm() {
    setEditingId(null)
    setOrganisation('')
    setPosition('')
    setExperienceDescription('')
    setStartDate('')
    setEndDate('')
    setIsCurrent(false)
    setExperienceStatus('draft')
  }

  function resetCreditForm() {
    setEditingId(null)
    setCreditProjectId('')
    setArtistName('')
    setCreditRole('')
    setContribution('')
  }

  function resetCompetencyForm() {
    setEditingId(null)
    setCompetencyName('')
    setCompetencyCategory('')
    setCompetencyDescription('')
    setCompetencyOrder('0')
    setCompetencyStatus('published')
  }

  function resetEducationForm() {
    setEditingId(null)
    setInstitution('')
    setQualification('')
    setFieldOfStudy('')
    setEducationDescription('')
    setEducationStartYear('')
    setEducationEndYear('')
    setEducationOrder('0')
    setEducationStatus('draft')
  }

  function resetCertificationForm() {
    setEditingId(null)
    setCertificationProvider('')
    setCertificationTitle('')
    setCertificationDescription('')
    setIssueDate('')
    setCredentialUrl('')
    setCertificationOrder('0')
    setCertificationStatus('draft')
  }

  function resetRecognitionForm() {
    setEditingId(null)
    setRecognitionIssuer('')
    setRecognitionTitle('')
    setRecognitionDescription('')
    setAwardYear('')
    setRecognitionOrder('0')
    setRecognitionStatus('draft')
  }

  function resetProfileForm() {
    setProfileName(profile?.full_name || '')
    setProfileTitle(profile?.professional_title || '')
    setProfileLocation(profile?.location || '')
    setProfileSummary(profile?.summary || '')
    setProfileBiography(profile?.biography || '')
    setProfileStatus(profile?.status || 'draft')
  }

  function resetCurrentForm() {
    if (activeSection === 'projects') resetProjectForm()
    if (activeSection === 'experience') resetExperienceForm()
    if (activeSection === 'credits') resetCreditForm()
    if (activeSection === 'competencies') resetCompetencyForm()
    if (activeSection === 'education') resetEducationForm()
    if (activeSection === 'certifications') resetCertificationForm()
    if (activeSection === 'recognition') resetRecognitionForm()
    if (activeSection === 'profile') resetProfileForm()

    clearMessages()
  }

  function changeSection(section) {
    setActiveSection(section)
    setEditingId(null)
    clearMessages()

    resetProjectForm()
    resetExperienceForm()
    resetCreditForm()
    resetCompetencyForm()
    resetEducationForm()
    resetCertificationForm()
    resetRecognitionForm()
    resetProfileForm()
  }

  function handleArtworkChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      setError('Please select a JPG, PNG or WebP image.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Artwork must not exceed 5 MB.')
      event.target.value = ''
      return
    }

    setArtworkFile(file)
    setArtworkPreview(URL.createObjectURL(file))
    setError('')
    setSuccess('')
  }

  function handleProjectEdit(project) {
    setEditingId(project.id)
    setProjectTitle(project.title || '')
    setProjectType(project.project_type || '')
    setProjectDescription(project.description || '')
    setProjectDate(project.project_date || '')
    setProjectLinks(JSON.stringify(project.external_links || {}, null, 2))
    setProjectStatus(project.status || 'draft')
    setProjectDisplayStatus(project.display_status || '')
    setArtworkFile(null)
    setArtworkPreview(project.artworkUrl || '')

    clearMessages()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleProjectSubmit(event) {
    event.preventDefault()

    let parsedLinks

    try {
      parsedLinks = JSON.parse(projectLinks || '{}')

      if (
        parsedLinks === null ||
        Array.isArray(parsedLinks) ||
        typeof parsedLinks !== 'object'
      ) {
        throw new Error()
      }
    } catch {
      setError('External links must be valid JSON. Use {} if there are no links.')
      return
    }

    setSaving(true)
    clearMessages()

    const projectId = editingId

    const projectData = {
      title: projectTitle.trim(),
      project_type: projectType.trim() || null,
      description: projectDescription.trim() || null,
      project_date: projectDate || null,
      external_links: parsedLinks,
      status: projectStatus,
      display_status: projectDisplayStatus || null
    }

    let oldArtworkPath = null
    let savedProjectId = projectId

    try {
      if (editingId) {
        const existing = projects.find((item) => item.id === editingId)
        oldArtworkPath = existing?.artwork || null

        const { error } = await supabase
          .from('portfolio_projects')
          .update(projectData)
          .eq('id', editingId)

        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('portfolio_projects')
          .insert(projectData)
          .select()
          .single()

        if (error) throw error
        savedProjectId = data.id
      }

      if (artworkFile) {
        const uploaded = await uploadFile(
          'portfolio-media',
          artworkFile,
          `projects/${savedProjectId}`
        )

        const newArtworkPath = uploaded.path

        const { error } = await supabase
          .from('portfolio_projects')
          .update({ artwork: newArtworkPath })
          .eq('id', savedProjectId)

        if (error) {
          try {
            await deleteFile('portfolio-media', newArtworkPath)
          } catch (cleanupError) {
            console.error('New artwork cleanup failed:', cleanupError)
          }

          throw error
        }

        if (oldArtworkPath) {
          try {
            await deleteFile('portfolio-media', oldArtworkPath)
          } catch (cleanupError) {
            console.error('Old artwork cleanup failed:', cleanupError)
          }
        }
      }

      setSuccess(
        editingId
          ? 'Portfolio project updated successfully.'
          : 'Portfolio project created successfully.'
      )

      resetProjectForm()
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save this project.')
    } finally {
      setSaving(false)
    }
  }

  async function handleProjectDelete(project) {
    const confirmed = window.confirm(
      `Delete "${project.title}"? Its production credits will also be deleted. This cannot be undone.`
    )

    if (!confirmed) return

    clearMessages()
    setSaving(true)

    try {
      const { error: creditsError } = await supabase
        .from('production_credits')
        .delete()
        .eq('project_id', project.id)

      if (creditsError) throw creditsError

      const { error } = await supabase
        .from('portfolio_projects')
        .delete()
        .eq('id', project.id)

      if (error) throw error

      if (project.artwork) {
        try {
          await deleteFile('portfolio-media', project.artwork)
        } catch (cleanupError) {
          console.error('Artwork cleanup failed:', cleanupError)
        }
      }

      if (editingId === project.id) resetProjectForm()

      setSuccess('Portfolio project deleted successfully.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to delete this project.')
    } finally {
      setSaving(false)
    }
  }

  function handleExperienceEdit(item) {
    setEditingId(item.id)
    setOrganisation(item.organisation || '')
    setPosition(item.position || '')
    setExperienceDescription(item.description || '')
    setStartDate(item.start_date || '')
    setEndDate(item.end_date || '')
    setIsCurrent(Boolean(item.is_current))
    setExperienceStatus(item.status || 'draft')

    clearMessages()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleExperienceSubmit(event) {
    event.preventDefault()

    if (startDate && endDate && endDate < startDate && !isCurrent) {
      setError('The end date cannot be earlier than the start date.')
      return
    }

    setSaving(true)
    clearMessages()

    const experienceData = {
      organisation: organisation.trim(),
      position: position.trim(),
      description: experienceDescription.trim() || null,
      start_date: startDate || null,
      end_date: isCurrent ? null : endDate || null,
      is_current: isCurrent,
      status: experienceStatus
    }

    try {
      const query = editingId
        ? supabase
            .from('professional_experience')
            .update(experienceData)
            .eq('id', editingId)
        : supabase
            .from('professional_experience')
            .insert(experienceData)

      const { error } = await query
      if (error) throw error

      setSuccess(
        editingId
          ? 'Professional experience updated successfully.'
          : 'Professional experience added successfully.'
      )

      resetExperienceForm()
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save this experience.')
    } finally {
      setSaving(false)
    }
  }

  async function handleExperienceDelete(item) {
    if (!window.confirm(`Delete your experience at "${item.organisation}"?`)) {
      return
    }

    setSaving(true)
    clearMessages()

    try {
      const { error } = await supabase
        .from('professional_experience')
        .delete()
        .eq('id', item.id)

      if (error) throw error

      if (editingId === item.id) resetExperienceForm()

      setSuccess('Professional experience deleted.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to delete this experience.')
    } finally {
      setSaving(false)
    }
  }

  function handleCreditEdit(item) {
    setEditingId(item.id)
    setCreditProjectId(item.project_id || '')
    setArtistName(item.artist_name || '')
    setCreditRole(item.role || '')
    setContribution(item.contribution || '')

    clearMessages()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleCreditSubmit(event) {
    event.preventDefault()
    setSaving(true)
    clearMessages()

    const creditData = {
      project_id: creditProjectId,
      artist_name: artistName.trim() || null,
      role: creditRole.trim(),
      contribution: contribution.trim() || null
    }

    try {
      const query = editingId
        ? supabase
            .from('production_credits')
            .update(creditData)
            .eq('id', editingId)
        : supabase
            .from('production_credits')
            .insert(creditData)

      const { error } = await query
      if (error) throw error

      setSuccess(
        editingId
          ? 'Production credit updated successfully.'
          : 'Production credit added successfully.'
      )

      resetCreditForm()
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save this production credit.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCreditDelete(item) {
    if (!window.confirm('Delete this production credit?')) return

    setSaving(true)
    clearMessages()

    try {
      const { error } = await supabase
        .from('production_credits')
        .delete()
        .eq('id', item.id)

      if (error) throw error

      if (editingId === item.id) resetCreditForm()

      setSuccess('Production credit deleted.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to delete this credit.')
    } finally {
      setSaving(false)
    }
  }

  function handleCompetencyEdit(item) {
    setEditingId(item.id)
    setCompetencyName(item.name || '')
    setCompetencyCategory(item.category || '')
    setCompetencyDescription(item.description || '')
    setCompetencyOrder(String(item.display_order ?? 0))
    setCompetencyStatus(item.status || 'published')

    clearMessages()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleCompetencySubmit(event) {
    event.preventDefault()

    const order = Number(competencyOrder)

    if (!Number.isInteger(order)) {
      setError('Display order must be a whole number.')
      return
    }

    setSaving(true)
    clearMessages()

    const data = {
      name: competencyName.trim(),
      category: competencyCategory.trim() || null,
      description: competencyDescription.trim() || null,
      display_order: order,
      status: competencyStatus
    }

    try {
      const query = editingId
        ? supabase.from('competencies').update(data).eq('id', editingId)
        : supabase.from('competencies').insert(data)

      const { error } = await query
      if (error) throw error

      setSuccess(
        editingId
          ? 'Competency updated successfully.'
          : 'Competency added successfully.'
      )

      resetCompetencyForm()
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save this competency.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCompetencyDelete(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return

    setSaving(true)
    clearMessages()

    try {
      const { error } = await supabase
        .from('competencies')
        .delete()
        .eq('id', item.id)

      if (error) throw error

      if (editingId === item.id) resetCompetencyForm()

      setSuccess('Competency deleted.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to delete this competency.')
    } finally {
      setSaving(false)
    }
  }

  function handleEducationEdit(item) {
    setEditingId(item.id)
    setInstitution(item.institution || '')
    setQualification(item.qualification || '')
    setFieldOfStudy(item.field_of_study || '')
    setEducationDescription(item.description || '')
    setEducationStartYear(item.start_year?.toString() || '')
    setEducationEndYear(item.end_year?.toString() || '')
    setEducationOrder(String(item.display_order ?? 0))
    setEducationStatus(item.status || 'draft')

    clearMessages()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleEducationSubmit(event) {
    event.preventDefault()

    const start = educationStartYear ? Number(educationStartYear) : null
    const end = educationEndYear ? Number(educationEndYear) : null
    const order = Number(educationOrder)

    if (
      (start !== null && !Number.isInteger(start)) ||
      (end !== null && !Number.isInteger(end)) ||
      !Number.isInteger(order)
    ) {
      setError('Education years and display order must be whole numbers.')
      return
    }

    if (start !== null && end !== null && end < start) {
      setError('The end year cannot be earlier than the start year.')
      return
    }

    setSaving(true)
    clearMessages()

    const data = {
      institution: institution.trim(),
      qualification: qualification.trim() || null,
      field_of_study: fieldOfStudy.trim() || null,
      description: educationDescription.trim() || null,
      start_year: start,
      end_year: end,
      display_order: order,
      status: educationStatus
    }

    try {
      const query = editingId
        ? supabase.from('education').update(data).eq('id', editingId)
        : supabase.from('education').insert(data)

      const { error } = await query
      if (error) throw error

      setSuccess(
        editingId
          ? 'Education record updated successfully.'
          : 'Education record added successfully.'
      )

      resetEducationForm()
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save this education record.')
    } finally {
      setSaving(false)
    }
  }

  async function handleEducationDelete(item) {
    if (!window.confirm(`Delete the education record for "${item.institution}"?`)) {
      return
    }

    setSaving(true)
    clearMessages()

    try {
      const { error } = await supabase
        .from('education')
        .delete()
        .eq('id', item.id)

      if (error) throw error

      if (editingId === item.id) resetEducationForm()

      setSuccess('Education record deleted.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to delete this education record.')
    } finally {
      setSaving(false)
    }
  }

  function handleCertificationEdit(item) {
    setEditingId(item.id)
    setCertificationProvider(item.provider || '')
    setCertificationTitle(item.title || '')
    setCertificationDescription(item.description || '')
    setIssueDate(item.issue_date || '')
    setCredentialUrl(item.credential_url || '')
    setCertificationOrder(String(item.display_order ?? 0))
    setCertificationStatus(item.status || 'draft')

    clearMessages()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleCertificationSubmit(event) {
    event.preventDefault()

    const order = Number(certificationOrder)

    if (!Number.isInteger(order)) {
      setError('Display order must be a whole number.')
      return
    }

    if (credentialUrl.trim()) {
      try {
        const url = new URL(credentialUrl)
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
      } catch {
        setError('Please enter a valid HTTP or HTTPS credential URL.')
        return
      }
    }

    setSaving(true)
    clearMessages()

    const data = {
      provider: certificationProvider.trim(),
      title: certificationTitle.trim(),
      description: certificationDescription.trim() || null,
      issue_date: issueDate || null,
      credential_url: credentialUrl.trim() || null,
      display_order: order,
      status: certificationStatus
    }

    try {
      const query = editingId
        ? supabase.from('certifications').update(data).eq('id', editingId)
        : supabase.from('certifications').insert(data)

      const { error } = await query
      if (error) throw error

      setSuccess(
        editingId
          ? 'Certification updated successfully.'
          : 'Certification added successfully.'
      )

      resetCertificationForm()
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save this certification.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCertificationDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return

    setSaving(true)
    clearMessages()

    try {
      const { error } = await supabase
        .from('certifications')
        .delete()
        .eq('id', item.id)

      if (error) throw error

      if (editingId === item.id) resetCertificationForm()

      setSuccess('Certification deleted.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to delete this certification.')
    } finally {
      setSaving(false)
    }
  }

  function handleRecognitionEdit(item) {
    setEditingId(item.id)
    setRecognitionIssuer(item.issuer || '')
    setRecognitionTitle(item.title || '')
    setRecognitionDescription(item.description || '')
    setAwardYear(item.award_year?.toString() || '')
    setRecognitionOrder(String(item.display_order ?? 0))
    setRecognitionStatus(item.status || 'draft')

    clearMessages()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleRecognitionSubmit(event) {
    event.preventDefault()

    const year = awardYear ? Number(awardYear) : null
    const order = Number(recognitionOrder)

    if (
      (year !== null && !Number.isInteger(year)) ||
      !Number.isInteger(order)
    ) {
      setError('Award year and display order must be whole numbers.')
      return
    }

    setSaving(true)
    clearMessages()

    const data = {
      issuer: recognitionIssuer.trim() || null,
      title: recognitionTitle.trim(),
      description: recognitionDescription.trim() || null,
      award_year: year,
      display_order: order,
      status: recognitionStatus
    }

    try {
      const query = editingId
        ? supabase.from('recognition').update(data).eq('id', editingId)
        : supabase.from('recognition').insert(data)

      const { error } = await query
      if (error) throw error

      setSuccess(
        editingId
          ? 'Recognition record updated successfully.'
          : 'Recognition record added successfully.'
      )

      resetRecognitionForm()
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save this recognition record.')
    } finally {
      setSaving(false)
    }
  }

  async function handleRecognitionDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return

    setSaving(true)
    clearMessages()

    try {
      const { error } = await supabase
        .from('recognition')
        .delete()
        .eq('id', item.id)

      if (error) throw error

      if (editingId === item.id) resetRecognitionForm()

      setSuccess('Recognition record deleted.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to delete this recognition record.')
    } finally {
      setSaving(false)
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault()

    setSaving(true)
    clearMessages()

    const data = {
      id: true,
      full_name: profileName.trim() || null,
      professional_title: profileTitle.trim() || null,
      location: profileLocation.trim() || null,
      summary: profileSummary.trim() || null,
      biography: profileBiography.trim() || null,
      status: profileStatus,
      updated_at: new Date().toISOString()
    }

    try {
      const { error } = await supabase
        .from('portfolio_profile')
        .upsert(data, { onConflict: 'id' })

      if (error) throw error

      setSuccess('Professional profile saved successfully.')
      await fetchAllData()
    } catch (err) {
      setError(err.message || 'Unable to save your professional profile.')
    } finally {
      setSaving(false)
    }
  }

  function getProjectTitle(projectId) {
    return projects.find((project) => project.id === projectId)?.title ||
      'Unknown project'
  }

  return (
    <main className="admin-dashboard">
      <header>
        <p>YUNG MORA CMS</p>
        <h1>Portfolio Manager</h1>
        <p>
          Manage projects, professional experience, production credits,
          education, certifications, recognition and your professional profile.
        </p>
      </header>

      <section className="dashboard-overview">
        <h2>Portfolio Sections</h2>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => changeSection(section.id)}
              style={{
                padding: '10px 14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                cursor: 'pointer',
                background: activeSection === section.id ? '#2563eb' : '#fff',
                color: activeSection === section.id ? '#fff' : '#171717'
              }}
            >
              {section.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <p role="alert" style={{ color: '#b91c1c', marginTop: '20px' }}>
          {error}
        </p>
      )}

      {success && (
        <p role="status" style={{ color: '#15803d', marginTop: '20px' }}>
          {success}
        </p>
      )}

      {loading ? (
        <section className="dashboard-overview">
          <p>Loading portfolio data...</p>
        </section>
      ) : (
        <>
          {activeSection === 'projects' && (
            <>
              <section className="dashboard-overview">
                <h2>{editingId ? 'Edit Project' : 'Add Portfolio Project'}</h2>

                <form onSubmit={handleProjectSubmit}>
                  <div>
                    <label htmlFor="project-title">Project title</label>
                    <input
                      id="project-title"
                      value={projectTitle}
                      onChange={(event) => setProjectTitle(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="project-type">Project type</label>
                    <input
                      id="project-type"
                      value={projectType}
                      onChange={(event) => setProjectType(event.target.value)}
                      placeholder="e.g. Album, EP, Single, Soundtrack"
                    />
                  </div>

                  <div>
                    <label htmlFor="project-description">Description</label>
                    <textarea
                      id="project-description"
                      rows="4"
                      value={projectDescription}
                      onChange={(event) => setProjectDescription(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="project-date">Project date</label>
                    <input
                      id="project-date"
                      type="date"
                      value={projectDate}
                      onChange={(event) => setProjectDate(event.target.value)}
                    />
                  </div>

                  <StatusSelect
                    id="project-status"
                    value={projectStatus}
                    onChange={setProjectStatus}
                  />

                  <div>
                    <label htmlFor="project-display-status">Project display status</label>
                    <select
                      id="project-display-status"
                      value={projectDisplayStatus}
                      onChange={(event) => setProjectDisplayStatus(event.target.value)}
                    >
                      <option value="">Not specified</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="in_development">In Development</option>
                      <option value="released">Released</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                    <p>
                      This describes the project's progress. Publication status
                      above controls whether it is visible publicly.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="project-links">External links (JSON)</label>
                    <textarea
                      id="project-links"
                      rows="5"
                      value={projectLinks}
                      onChange={(event) => setProjectLinks(event.target.value)}
                      spellCheck="false"
                    />
                    <p>
                      Example: {'{"spotify":"https://...","youtube":"https://..."}'}
                    </p>
                  </div>

                  <div>
                    <label htmlFor="portfolio-artwork">Project artwork</label>
                    <input
                      id="portfolio-artwork"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleArtworkChange}
                    />
                    <p>JPG, PNG or WebP. Maximum size: 5 MB.</p>
                  </div>

                  {artworkPreview && (
                    <div>
                      <p>Artwork preview</p>
                      <img
                        src={artworkPreview}
                        alt="Project artwork preview"
                        style={{
                          width: '180px',
                          height: '180px',
                          objectFit: 'cover',
                          borderRadius: '8px'
                        }}
                      />
                    </div>
                  )}

                  <FormActions
                    onCancel={resetCurrentForm}
                    submitLabel={editingId ? 'Update Project' : 'Add Project'}
                    saving={saving}
                    editingId={editingId}
                  />
                </form>
              </section>

              <section className="dashboard-overview">
                <h2>Your Projects ({projects.length})</h2>

                {projects.length === 0 && <p>No projects have been added yet.</p>}

                {projects.map((project) => (
                  <article
                    key={project.id}
                    style={{ padding: '16px 0', borderBottom: '1px solid #e5e7eb' }}
                  >
                    {project.artworkUrl && (
                      <img
                        src={project.artworkUrl}
                        alt={`${project.title} artwork`}
                        style={{
                          width: '130px',
                          height: '130px',
                          objectFit: 'cover',
                          borderRadius: '8px'
                        }}
                      />
                    )}

                    <h3>{project.title}</h3>
                    <p>Type: {project.project_type || 'Not specified'}</p>
                    <p>Date: {project.project_date || 'Not specified'}</p>
                    <p>Publication status: {project.status}</p>
                    <p>Display status: {project.display_status || 'Not specified'}</p>
                    <p>{project.description}</p>

                    <button type="button" onClick={() => handleProjectEdit(project)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleProjectDelete(project)}
                    >
                      Delete
                    </button>
                  </article>
                ))}
              </section>
            </>
          )}

          {activeSection === 'experience' && (
            <>
              <section className="dashboard-overview">
                <h2>{editingId ? 'Edit Experience' : 'Add Professional Experience'}</h2>

                <form onSubmit={handleExperienceSubmit}>
                  <div>
                    <label htmlFor="organisation">Organisation</label>
                    <input
                      id="organisation"
                      value={organisation}
                      onChange={(event) => setOrganisation(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="position">Position</label>
                    <input
                      id="position"
                      value={position}
                      onChange={(event) => setPosition(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="experience-description">Description</label>
                    <textarea
                      id="experience-description"
                      rows="4"
                      value={experienceDescription}
                      onChange={(event) => setExperienceDescription(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="start-date">Start date</label>
                    <input
                      id="start-date"
                      type="date"
                      value={startDate}
                      onChange={(event) => setStartDate(event.target.value)}
                    />
                  </div>

                  <div>
                    <label>
                      <input
                        type="checkbox"
                        checked={isCurrent}
                        onChange={(event) => {
                          setIsCurrent(event.target.checked)
                          if (event.target.checked) setEndDate('')
                        }}
                      />
                      This is my current role
                    </label>
                  </div>

                  {!isCurrent && (
                    <div>
                      <label htmlFor="end-date">End date</label>
                      <input
                        id="end-date"
                        type="date"
                        value={endDate}
                        onChange={(event) => setEndDate(event.target.value)}
                      />
                    </div>
                  )}

                  <StatusSelect
                    id="experience-status"
                    value={experienceStatus}
                    onChange={setExperienceStatus}
                  />

                  <FormActions
                    onCancel={resetCurrentForm}
                    submitLabel={editingId ? 'Update Experience' : 'Add Experience'}
                    saving={saving}
                    editingId={editingId}
                  />
                </form>
              </section>

              <section className="dashboard-overview">
                <h2>Professional Experience ({experiences.length})</h2>

                {experiences.map((item) => (
                  <article key={item.id} style={{ padding: '16px 0', borderBottom: '1px solid #e5e7eb' }}>
                    <h3>{item.position}</h3>
                    <p>{item.organisation}</p>
                    <p>{item.description}</p>
                    <p>
                      {item.start_date || 'Start date not set'} –{' '}
                      {item.is_current ? 'Present' : item.end_date || 'End date not set'}
                    </p>
                    <p>Status: {item.status}</p>

                    <button type="button" onClick={() => handleExperienceEdit(item)}>
                      Edit
                    </button>
                    <button type="button" disabled={saving} onClick={() => handleExperienceDelete(item)}>
                      Delete
                    </button>
                  </article>
                ))}

                {experiences.length === 0 && <p>No experience records found.</p>}
              </section>
            </>
          )}

          {activeSection === 'credits' && (
            <>
              <section className="dashboard-overview">
                <h2>{editingId ? 'Edit Production Credit' : 'Add Production Credit'}</h2>

                <form onSubmit={handleCreditSubmit}>
                  <div>
                    <label htmlFor="credit-project">Linked project</label>
                    <select
                      id="credit-project"
                      value={creditProjectId}
                      onChange={(event) => setCreditProjectId(event.target.value)}
                      required
                    >
                      <option value="">Select a project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="artist-name">Artist name</label>
                    <input
                      id="artist-name"
                      value={artistName}
                      onChange={(event) => setArtistName(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="credit-role">Role</label>
                    <input
                      id="credit-role"
                      value={creditRole}
                      onChange={(event) => setCreditRole(event.target.value)}
                      placeholder="e.g. Producer, Mixing Engineer"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="contribution">Contribution</label>
                    <textarea
                      id="contribution"
                      rows="3"
                      value={contribution}
                      onChange={(event) => setContribution(event.target.value)}
                    />
                  </div>

                  <FormActions
                    onCancel={resetCurrentForm}
                    submitLabel={editingId ? 'Update Credit' : 'Add Credit'}
                    saving={saving}
                    editingId={editingId}
                  />

                  {projects.length === 0 && (
                    <p>Add a project before creating a production credit.</p>
                  )}
                </form>
              </section>

              <section className="dashboard-overview">
                <h2>Production Credits ({credits.length})</h2>

                {credits.map((item) => (
                  <article key={item.id} style={{ padding: '16px 0', borderBottom: '1px solid #e5e7eb' }}>
                    <h3>{item.artist_name || 'Artist not specified'}</h3>
                    <p>Project: {getProjectTitle(item.project_id)}</p>
                    <p>Role: {item.role}</p>
                    <p>{item.contribution}</p>

                    <button type="button" onClick={() => handleCreditEdit(item)}>
                      Edit
                    </button>
                    <button type="button" disabled={saving} onClick={() => handleCreditDelete(item)}>
                      Delete
                    </button>
                  </article>
                ))}

                {credits.length === 0 && <p>No production credits found.</p>}
              </section>
            </>
          )}

          {activeSection === 'competencies' && (
            <>
              <section className="dashboard-overview">
                <h2>{editingId ? 'Edit Competency' : 'Add Competency'}</h2>

                <form onSubmit={handleCompetencySubmit}>
                  <div>
                    <label htmlFor="competency-name">Competency name</label>
                    <input
                      id="competency-name"
                      value={competencyName}
                      onChange={(event) => setCompetencyName(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="competency-category">Category</label>
                    <input
                      id="competency-category"
                      value={competencyCategory}
                      onChange={(event) => setCompetencyCategory(event.target.value)}
                      placeholder="e.g. Music Production, Technology"
                    />
                  </div>

                  <div>
                    <label htmlFor="competency-description">Description</label>
                    <textarea
                      id="competency-description"
                      rows="3"
                      value={competencyDescription}
                      onChange={(event) => setCompetencyDescription(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="competency-order">Display order</label>
                    <input
                      id="competency-order"
                      type="number"
                      step="1"
                      value={competencyOrder}
                      onChange={(event) => setCompetencyOrder(event.target.value)}
                    />
                  </div>

                  <StatusSelect
                    id="competency-status"
                    value={competencyStatus}
                    onChange={setCompetencyStatus}
                  />

                  <FormActions
                    onCancel={resetCurrentForm}
                    submitLabel={editingId ? 'Update Competency' : 'Add Competency'}
                    saving={saving}
                    editingId={editingId}
                  />
                </form>
              </section>

              <section className="dashboard-overview">
                <h2>Competencies ({competencies.length})</h2>

                {competencies.map((item) => (
                  <article key={item.id} style={{ padding: '16px 0', borderBottom: '1px solid #e5e7eb' }}>
                    <h3>{item.name}</h3>
                    <p>Category: {item.category || 'Uncategorised'}</p>
                    <p>{item.description}</p>
                    <p>Display order: {item.display_order}</p>
                    <p>Status: {item.status}</p>

                    <button type="button" onClick={() => handleCompetencyEdit(item)}>
                      Edit
                    </button>
                    <button type="button" disabled={saving} onClick={() => handleCompetencyDelete(item)}>
                      Delete
                    </button>
                  </article>
                ))}

                {competencies.length === 0 && <p>No competencies found.</p>}
              </section>
            </>
          )}

          {activeSection === 'education' && (
            <>
              <section className="dashboard-overview">
                <h2>{editingId ? 'Edit Education' : 'Add Education'}</h2>

                <form onSubmit={handleEducationSubmit}>
                  <div>
                    <label htmlFor="institution">Institution</label>
                    <input
                      id="institution"
                      value={institution}
                      onChange={(event) => setInstitution(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="qualification">Qualification</label>
                    <input
                      id="qualification"
                      value={qualification}
                      onChange={(event) => setQualification(event.target.value)}
                      placeholder="e.g. B.Sc."
                    />
                  </div>

                  <div>
                    <label htmlFor="field-of-study">Field of study</label>
                    <input
                      id="field-of-study"
                      value={fieldOfStudy}
                      onChange={(event) => setFieldOfStudy(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="education-description">Description</label>
                    <textarea
                      id="education-description"
                      rows="3"
                      value={educationDescription}
                      onChange={(event) => setEducationDescription(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="education-start-year">Start year</label>
                    <input
                      id="education-start-year"
                      type="number"
                      min="1900"
                      max="2200"
                      value={educationStartYear}
                      onChange={(event) => setEducationStartYear(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="education-end-year">End year</label>
                    <input
                      id="education-end-year"
                      type="number"
                      min="1900"
                      max="2200"
                      value={educationEndYear}
                      onChange={(event) => setEducationEndYear(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="education-order">Display order</label>
                    <input
                      id="education-order"
                      type="number"
                      step="1"
                      value={educationOrder}
                      onChange={(event) => setEducationOrder(event.target.value)}
                    />
                  </div>

                  <StatusSelect
                    id="education-status"
                    value={educationStatus}
                    onChange={setEducationStatus}
                  />

                  <FormActions
                    onCancel={resetCurrentForm}
                    submitLabel={editingId ? 'Update Education' : 'Add Education'}
                    saving={saving}
                    editingId={editingId}
                  />
                </form>
              </section>

              <section className="dashboard-overview">
                <h2>Education ({education.length})</h2>

                {education.map((item) => (
                  <article key={item.id} style={{ padding: '16px 0', borderBottom: '1px solid #e5e7eb' }}>
                    <h3>{item.institution}</h3>
                    <p>{item.qualification}</p>
                    <p>{item.field_of_study}</p>
                    <p>{item.start_year || 'Year not set'} – {item.end_year || 'Present / not set'}</p>
                    <p>{item.description}</p>
                    <p>Status: {item.status}</p>

                    <button type="button" onClick={() => handleEducationEdit(item)}>
                      Edit
                    </button>
                    <button type="button" disabled={saving} onClick={() => handleEducationDelete(item)}>
                      Delete
                    </button>
                  </article>
                ))}

                {education.length === 0 && <p>No education records found.</p>}
              </section>
            </>
          )}

          {activeSection === 'certifications' && (
            <>
              <section className="dashboard-overview">
                <h2>{editingId ? 'Edit Certification' : 'Add Certification'}</h2>

                <form onSubmit={handleCertificationSubmit}>
                  <div>
                    <label htmlFor="certification-provider">Provider</label>
                    <input
                      id="certification-provider"
                      value={certificationProvider}
                      onChange={(event) => setCertificationProvider(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="certification-title">Certification or training title</label>
                    <input
                      id="certification-title"
                      value={certificationTitle}
                      onChange={(event) => setCertificationTitle(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="certification-description">Description</label>
                    <textarea
                      id="certification-description"
                      rows="3"
                      value={certificationDescription}
                      onChange={(event) => setCertificationDescription(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="issue-date">Issue date</label>
                    <input
                      id="issue-date"
                      type="date"
                      value={issueDate}
                      onChange={(event) => setIssueDate(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="credential-url">Credential URL</label>
                    <input
                      id="credential-url"
                      type="url"
                      value={credentialUrl}
                      onChange={(event) => setCredentialUrl(event.target.value)}
                      placeholder="https://..."
                    />
                  </div>

                  <div>
                    <label htmlFor="certification-order">Display order</label>
                    <input
                      id="certification-order"
                      type="number"
                      step="1"
                      value={certificationOrder}
                      onChange={(event) => setCertificationOrder(event.target.value)}
                    />
                  </div>

                  <StatusSelect
                    id="certification-status"
                    value={certificationStatus}
                    onChange={setCertificationStatus}
                  />

                  <FormActions
                    onCancel={resetCurrentForm}
                    submitLabel={editingId ? 'Update Certification' : 'Add Certification'}
                    saving={saving}
                    editingId={editingId}
                  />
                </form>
              </section>

              <section className="dashboard-overview">
                <h2>Certifications ({certifications.length})</h2>

                {certifications.map((item) => (
                  <article key={item.id} style={{ padding: '16px 0', borderBottom: '1px solid #e5e7eb' }}>
                    <h3>{item.title}</h3>
                    <p>Provider: {item.provider}</p>
                    <p>Issue date: {item.issue_date || 'Not specified'}</p>
                    <p>{item.description}</p>
                    {item.credential_url && (
                      <p>
                        <a href={item.credential_url} target="_blank" rel="noreferrer">
                          View credential
                        </a>
                      </p>
                    )}
                    <p>Status: {item.status}</p>

                    <button type="button" onClick={() => handleCertificationEdit(item)}>
                      Edit
                    </button>
                    <button type="button" disabled={saving} onClick={() => handleCertificationDelete(item)}>
                      Delete
                    </button>
                  </article>
                ))}

                {certifications.length === 0 && <p>No certifications found.</p>}
              </section>
            </>
          )}

          {activeSection === 'recognition' && (
            <>
              <section className="dashboard-overview">
                <h2>{editingId ? 'Edit Recognition' : 'Add Recognition'}</h2>

                <form onSubmit={handleRecognitionSubmit}>
                  <div>
                    <label htmlFor="recognition-issuer">Issuer or organisation</label>
                    <input
                      id="recognition-issuer"
                      value={recognitionIssuer}
                      onChange={(event) => setRecognitionIssuer(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="recognition-title">Award or recognition title</label>
                    <input
                      id="recognition-title"
                      value={recognitionTitle}
                      onChange={(event) => setRecognitionTitle(event.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="recognition-description">Description</label>
                    <textarea
                      id="recognition-description"
                      rows="3"
                      value={recognitionDescription}
                      onChange={(event) => setRecognitionDescription(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="award-year">Year</label>
                    <input
                      id="award-year"
                      type="number"
                      min="1900"
                      max="2200"
                      value={awardYear}
                      onChange={(event) => setAwardYear(event.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="recognition-order">Display order</label>
                    <input
                      id="recognition-order"
                      type="number"
                      step="1"
                      value={recognitionOrder}
                      onChange={(event) => setRecognitionOrder(event.target.value)}
                    />
                  </div>

                  <StatusSelect
                    id="recognition-status"
                    value={recognitionStatus}
                    onChange={setRecognitionStatus}
                  />

                  <FormActions
                    onCancel={resetCurrentForm}
                    submitLabel={editingId ? 'Update Recognition' : 'Add Recognition'}
                    saving={saving}
                    editingId={editingId}
                  />
                </form>
              </section>

              <section className="dashboard-overview">
                <h2>Recognition ({recognition.length})</h2>

                {recognition.map((item) => (
                  <article key={item.id} style={{ padding: '16px 0', borderBottom: '1px solid #e5e7eb' }}>
                    <h3>{item.title}</h3>
                    <p>Issuer: {item.issuer || 'Not specified'}</p>
                    <p>Year: {item.award_year || 'Not specified'}</p>
                    <p>{item.description}</p>
                    <p>Status: {item.status}</p>

                    <button type="button" onClick={() => handleRecognitionEdit(item)}>
                      Edit
                    </button>
                    <button type="button" disabled={saving} onClick={() => handleRecognitionDelete(item)}>
                      Delete
                    </button>
                  </article>
                ))}

                {recognition.length === 0 && <p>No recognition records found.</p>}
              </section>
            </>
          )}

          {activeSection === 'profile' && (
            <section className="dashboard-overview">
              <h2>Professional Profile & Biography</h2>
              <p>
                These details describe your professional identity and biography
                on the portfolio.
              </p>

              <form onSubmit={handleProfileSubmit}>
                <div>
                  <label htmlFor="profile-name">Full name</label>
                  <input
                    id="profile-name"
                    value={profileName}
                    onChange={(event) => setProfileName(event.target.value)}
                    placeholder="Your professional name"
                  />
                </div>

                <div>
                  <label htmlFor="profile-title">Professional title</label>
                  <input
                    id="profile-title"
                    value={profileTitle}
                    onChange={(event) => setProfileTitle(event.target.value)}
                    placeholder="e.g. Music Producer · Sound Engineer · Programmer"
                  />
                </div>

                <div>
                  <label htmlFor="profile-location">Location</label>
                  <input
                    id="profile-location"
                    value={profileLocation}
                    onChange={(event) => setProfileLocation(event.target.value)}
                    placeholder="e.g. Lagos, Nigeria"
                  />
                </div>

                <div>
                  <label htmlFor="profile-summary">Professional summary</label>
                  <textarea
                    id="profile-summary"
                    rows="5"
                    value={profileSummary}
                    onChange={(event) => setProfileSummary(event.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="profile-biography">Full biography</label>
                  <textarea
                    id="profile-biography"
                    rows="12"
                    value={profileBiography}
                    onChange={(event) => setProfileBiography(event.target.value)}
                  />
                </div>

                <StatusSelect
                  id="profile-status"
                  value={profileStatus}
                  onChange={setProfileStatus}
                />

                <button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Professional Profile'}
                </button>

                <button
                  type="button"
                  onClick={resetProfileForm}
                  disabled={saving}
                >
                  Reset Form
                </button>
              </form>

              <p>
                {profile
                  ? 'A profile record exists in the database.'
                  : 'No profile has been saved yet. Complete the form and save it to create your profile record.'}
              </p>
            </section>
          )}
        </>
      )}
    </main>
  )
}

export default PortfolioManager
