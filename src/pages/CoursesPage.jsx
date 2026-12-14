import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import CourseCard from '../components/CourseCard.jsx'
import SpecializationCard from '../components/SpecializationCard.jsx'
import { courseCategories, courses, specializations } from '../data/courses.js'

function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const selectedCategory = searchParams.get('category') ?? 'All categories'
  const selectedType = searchParams.get('type') ?? 'all'

  function updateFilter(key, value) {
    const nextParams = new URLSearchParams(searchParams)
    if (value === 'all' || value === 'All categories') {
      nextParams.delete(key)
    } else {
      nextParams.set(key, value)
    }
    setSearchParams(nextParams)
  }

  const normalizedQuery = query.trim().toLowerCase()
  const visibleCourses = useMemo(() => courses.filter((course) => {
    const matchesCategory = selectedCategory === 'All categories' || course.category === selectedCategory
    const matchesQuery = !normalizedQuery || `${course.title} ${course.category} ${course.description}`.toLowerCase().includes(normalizedQuery)
    return matchesCategory && matchesQuery
  }), [normalizedQuery, selectedCategory])

  const visibleSpecializations = useMemo(() => specializations.filter((specialization) => {
    const matchesCategory = selectedCategory === 'All categories' || specialization.category === selectedCategory
    const courseNames = specialization.courseSlugs
      .map((slug) => courses.find((course) => course.slug === slug)?.title)
      .filter(Boolean)
      .join(' ')
    const matchesQuery = !normalizedQuery || `${specialization.title} ${specialization.category} ${specialization.description} ${courseNames}`.toLowerCase().includes(normalizedQuery)
    return matchesCategory && matchesQuery
  }), [normalizedQuery, selectedCategory])

  const showCourses = selectedType !== 'specialization'
  const showSpecializations = selectedType !== 'course'
  const resultCount = (showCourses ? visibleCourses.length : 0) + (showSpecializations ? visibleSpecializations.length : 0)

  return (
    <div className="page-shell courses-page">
      <section className="courses-hero">
        <div className="container">
          <Link className="back-home-link" to="/"><Icon name="arrow" size={16} /> Back to Learnova</Link>
          <span className="eyebrow">A good place to begin</span>
          <h1>Find a course that<br /><em>moves you forward.</em></h1>
          <p>Explore practical courses and carefully sequenced specializations for skills that matter in work and life.</p>
          <label className="course-search">
            <Icon name="search" size={20} />
            <span className="sr-only">Search courses and specializations</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What would you like to learn?"
            />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="close" size={17} /></button>}
          </label>
          <div className="courses-hero__note"><span /> {courses.length} courses <span /> {specializations.length} guided specializations</div>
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
                <span>Course type</span>
                <select value={selectedType} onChange={(event) => updateFilter('type', event.target.value)}>
                  <option value="all">Courses &amp; specializations</option>
                  <option value="course">Individual courses</option>
                  <option value="specialization">Specializations</option>
                </select>
              </label>
              <label>
                <span>Category</span>
                <select value={selectedCategory} onChange={(event) => updateFilter('category', event.target.value)}>
                  <option>All categories</option>
                  {courseCategories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
            </div>
          </div>

          <div className="category-pills" aria-label="Filter by category">
            {['All categories', ...courseCategories].map((category) => (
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

          <div className="discovery-results" aria-live="polite">
            <span>{resultCount} {resultCount === 1 ? 'result' : 'results'}</span>
            {selectedCategory !== 'All categories' && <span className="discovery-results__filter">{selectedCategory}</span>}
          </div>

          {showCourses && visibleCourses.length > 0 && (
            <section className="catalog-section" aria-labelledby="individual-courses-heading">
              <div className="catalog-section__heading">
                <div>
                  <span className="eyebrow">Learn one skill at a time</span>
                  <h3 id="individual-courses-heading">Individual courses <span>{visibleCourses.length}</span></h3>
                </div>
              </div>
              <div className="discovery-grid">
                {visibleCourses.map((course) => <CourseCard course={course} key={course.slug} />)}
              </div>
            </section>
          )}

          {showSpecializations && visibleSpecializations.length > 0 && (
            <section className="catalog-section catalog-section--specializations" id="specializations" aria-labelledby="specializations-heading">
              <div className="catalog-section__heading">
                <div>
                  <span className="eyebrow">A guided learning sequence</span>
                  <h3 id="specializations-heading">Specializations <span>{visibleSpecializations.length}</span></h3>
                  <p>Follow a recommended sequence of courses to build confidence in a broader subject.</p>
                </div>
              </div>
              <div className="specialization-grid">
                {visibleSpecializations.map((specialization) => (
                  <SpecializationCard specialization={specialization} key={specialization.slug} />
                ))}
              </div>
            </section>
          )}

          {resultCount === 0 && (
            <div className="empty-results">
              <span><Icon name="search" size={24} /></span>
              <h3>No matching learning paths yet</h3>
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
