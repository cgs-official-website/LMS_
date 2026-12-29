
import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import './StudentStudyMaterials.css'

function StudentStudyMaterials() {
  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('ALL')
  const [selectedType, setSelectedType] = useState('ALL')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get('/student/study-materials')
        setMaterials(response.data.materials || [])
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load study materials. Please try again.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchMaterials()
  }, [])

  const subjects = useMemo(() => {
    return [...new Set(
      materials.map((material) => material.subject?.name).filter(Boolean)
    )]
  }, [materials])

  const filteredMaterials = useMemo(() => {
    return materials.filter((material) => {
      const matchesSubject =
        selectedSubject === 'ALL' ||
        material.subject?.name === selectedSubject

      const matchesType =
        selectedType === 'ALL' ||
        material.type === selectedType

      const searchText = search.trim().toLowerCase()
      const matchesSearch =
        !searchText ||
        material.title?.toLowerCase().includes(searchText) ||
        material.description?.toLowerCase().includes(searchText) ||
        material.subject?.name?.toLowerCase().includes(searchText)

      return matchesSubject && matchesType && matchesSearch
    })
  }, [materials, selectedSubject, selectedType, search])

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  const formatFileSize = (size) => {
    if (!size) return ''

    if (size < 1024) return `${size} bytes`
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`

    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  }

  const getMaterialIcon = (type) => {
    const icons = {
      PDF: '📕',
      DOCUMENT: '📄',
      VIDEO: '🎬',
      LINK: '🔗',
      OTHER: '📁',
    }

    return icons[type] || '📁'
  }

  if (loading) {
    return (
      <div className="student-materials-page">
        <div className="student-materials-loading">
          Loading study materials...
        </div>
      </div>
    )
  }

  return (
    <div className="student-materials-page">
      <div className="student-materials-header">
        <div>
          <p className="student-materials-eyebrow">LEARNING RESOURCES</p>
          <h1>Study Materials</h1>
          <p>Access notes, documents and learning resources shared by your institution.</p>
        </div>

        <div className="student-materials-total">
          <span>{materials.length}</span>
          <small>Total Materials</small>
        </div>
      </div>

      {error && (
        <div className="student-materials-error">
          {error}
        </div>
      )}

      <div className="student-materials-filters">
        <input
          type="text"
          placeholder="Search materials or subjects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
        >
          <option value="ALL">All Subjects</option>
          {subjects.map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
        >
          <option value="ALL">All Types</option>
          <option value="PDF">PDF</option>
          <option value="DOCUMENT">Document</option>
          <option value="VIDEO">Video</option>
          <option value="LINK">Link</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      {filteredMaterials.length === 0 ? (
        <div className="student-materials-empty">
          <div className="student-materials-empty-icon">📚</div>
          <h3>
            {materials.length === 0
              ? 'No study materials available'
              : 'No matching materials found'}
          </h3>
          <p>
            {materials.length === 0
              ? 'Your institution has not uploaded any study materials for your class yet.'
              : 'Try changing your search or filter.'}
          </p>
        </div>
      ) : (
        <div className="student-materials-grid">
          {filteredMaterials.map((material) => (
            <article className="student-material-card" key={material.id}>
              <div className="student-material-card-top">
                <span className="student-material-icon">
                  {getMaterialIcon(material.type)}
                </span>
                <span className="student-material-type">
                  {material.type}
                </span>
              </div>

              <h3>{material.title}</h3>

              <p className="student-material-description">
                {material.description || 'No description provided.'}
              </p>

              <div className="student-material-details">
                <span>📘 {material.subject?.name || 'General'}</span>
                <span>👤 {material.uploadedBy?.name || 'Institution'}</span>
                <span>📅 {formatDate(material.createdAt)}</span>
                {material.fileSize ? (
                  <span>💾 {formatFileSize(material.fileSize)}</span>
                ) : null}
              </div>

              {material.fileUrl ? (
                <a
                  className="student-material-open"
                  href={material.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {material.type === 'LINK' ? 'Open Resource ↗' : 'Open / Download ↗'}
                </a>
              ) : (
                <span className="student-material-unavailable">
                  Resource unavailable
                </span>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default StudentStudyMaterials
