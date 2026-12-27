import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import CourseCard from '../components/CourseCard.jsx'
import { apiRequest } from '../services/api.js'

function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const selectedCategory = searchParams.get('category') ?? 'All categories'

  useEffect(() => {
    let cancelled = false
    apiRequest('/courses')
      .then((data) => {
        if (cancelled) return
        setCourses(Array.isArray(data.courses) ? data.courses : [])
      })
      .catch((requestError) => {
        if (cancelled) return
        setError(requestError.message || 'Unable to load courses.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  function updateFilter(key, value) {
    const nextParams = new URLSearchParams(searchParams)
    if (value === 'all' || value === 'All categories') {
      nextParams.delete(key)
    } else {
      nextParams.set(key, value)
    }
    setSearchParams(nextParams)
  }

  const categories = useMemo(() =>
    [...new Set(courses.map((course) => course.category).filter(Boolean))].sort(),
    [courses]
  )

  const normalizedQuery = query.trim().toLowerCase()
  const visibleCourses = useMemo(() => courses.filter((course) => {
    const matchesCategory = selectedCategory === 'All categories' || course.category === selectedCategory
    const matchesQuery = !normalizedQuery || `${course.title} ${course.category || ''} ${course.description || ''} ${course.instructor?.name || ''}`.toLowerCase().includes(normalizedQuery)
    return matchesCategory && matchesQuery
  }), [courses, normalizedQuery, selectedCategory])

  return (
    <div className="page-shell courses-page">
      <section className="courses-hero">
        <div className="container">
          <Link className="back-home-link" to="/"><Icon name="arrow" size={16} /> Back to nexora</Link>
          <span className="eyebrow">A good place to begin</span>
          <h1>Find a course that<br /><em>moves you forward.</em></h1>
          <p>Explore practical courses for skills that matter in work and life.</p>
          <label className="course-search">
            <Icon name="search" size={20} />
            <span className="sr-only">Search courses</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What would you like to learn?"
            />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="close" size={17} /></button>}
          </label>
          <div className="courses-hero__note"><span /> {courses.length} {courses.length === 1 ? 'course' : 'courses'} available</div>
        </div>
      </section>

      <section className="course-discovery section">
        <div className="container">
          <div className="discovery-toolbar">
            <div className="discovery-toolbar__copy">
              <span className="eyebrow">Explore the catalogue</span>
              <h2>Make your next move.</h2>
            </div>
            <div className="discovery-filters">
              <label>
                <span>Category</span>
                <select value={selectedCategory} onChange={(event) => updateFilter('category', event.target.value)}>
                  <option>All categories</option>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="category-pills" aria-label="Filter by category">
              {['All categories', ...categories].map((category) => (
                <button
                  type="button"
                  className={selectedCategory === category ? 'category-pill category-pill--active' : 'category-pill'}
                  aria-pressed={selectedCategory === category}
                  key={category}
                  onClick={() => updateFilter('category', category)}
                >
                  {category}
                </button>
              ))}
            </div>
          )}

          <div className="discovery-results" aria-live="polite">
            <span>{visibleCourses.length} {visibleCourses.length === 1 ? 'result' : 'results'}</span>
            {selectedCategory !== 'All categories' && <span className="discovery-results__filter">{selectedCategory}</span>}
          </div>

          {loading && <p className="discovery-empty-note">Loading courses…</p>}
          {error && <p className="discovery-empty-note" role="alert">{error}</p>}

          {!loading && !error && visibleCourses.length > 0 && (
            <div className="discovery-grid">
              {visibleCourses.map((course) => <CourseCard course={course} key={course.id} />)}
            </div>
          )}

          {!loading && !error && courses.length === 0 && (
            <div className="empty-results">
              <span><Icon name="book" size={24} /></span>
              <h3>No courses published yet</h3>
              <p>New courses are on the way. Check back soon or talk to our team about your learning goals.</p>
              <Link className="button button--small" to="/contact">Talk to our team</Link>
            </div>
          )}

          {!loading && !error && courses.length > 0 && visibleCourses.length === 0 && (
            <div className="empty-results">
              <span><Icon name="search" size={24} /></span>
              <h3>No matching courses yet</h3>
              <p>Try a different search or clear the category filters to explore the full catalogue.</p>
              <button className="button button--small" type="button" onClick={() => { setQuery(''); setSearchParams({}) }}>Clear filters</button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default CoursesPage
