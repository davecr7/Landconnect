import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import './App.css'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '')
const currentYear = new Date().getFullYear()
const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000
const INACTIVITY_WARNING_MS = 14 * 60 * 1000
const LAST_ACTIVITY_KEY = 'lc_last_activity'
const LAST_PAGE_KEY = 'lc_last_visited_page'
const SESSION_LOGOUT_KEY = 'lc_session_logout'
const AuthContext = createContext(null)
const verificationLabels = {
  not_submitted: 'Documents not submitted',
  pending: 'Documents submitted',
  under_review: 'Under review',
  more_information_required: 'More information requested',
  verified: 'Platform review marked complete',
  rejected: 'Platform review declined'
}

function VerificationStatus({ status }) {
  return <span className="verificationStatus">{verificationLabels[status] || verificationLabels.not_submitted}</span>
}

function getSafeReturnPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin || ['/login', '/register'].includes(url.pathname)) return null
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return null
  }
}

function getLastVisitedPage() {
  try {
    return getSafeReturnPath(localStorage.getItem(LAST_PAGE_KEY))
  } catch (error) {
    console.warn('Saved return page could not be read.', error)
    return null
  }
}

async function api(path, options = {}) {
  const isFormData = options.body instanceof FormData
  const response = await fetch(`${API}${path}`, {
    credentials: 'include',
    ...options,
    headers: { ...(isFormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }
  })
  if (response.status === 204) return null
  const body = await response.json()
  if (!response.ok) {
    const error = new Error(body.error?.message || 'Request failed')
    error.status = response.status
    error.path = path
    throw error
  }
  return body
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false)
  const loggingOutRef = useRef(false)
  const navigate = useNavigate()
  const location = useLocation()

  const rememberCurrentPage = useCallback(() => {
    const currentPage = getSafeReturnPath(`${location.pathname}${location.search}${location.hash}`)
    if (!currentPage) return
    try {
      localStorage.setItem(LAST_PAGE_KEY, currentPage)
    } catch (error) {
      console.warn('Current page could not be saved for return after sign-in.', error)
    }
  }, [location.pathname, location.search, location.hash])

  const recordLogout = (reason) => {
    try {
      localStorage.setItem(SESSION_LOGOUT_KEY, JSON.stringify({ at: Date.now(), reason }))
      localStorage.removeItem(LAST_ACTIVITY_KEY)
    } catch (error) {
      console.warn('Session logout state could not be synchronized between tabs.', error)
    }
  }

  const performLogout = useCallback(async (reason) => {
    loggingOutRef.current = true
    rememberCurrentPage()
    recordLogout(reason)
    setUser(null)
    setShowTimeoutWarning(false)
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch (error) {
      console.error('Sign-out could not clear the server session.', error)
    } finally {
      loggingOutRef.current = false
      navigate(reason === 'inactivity' ? '/login?reason=inactivity' : '/login', { replace: true })
    }
  }, [navigate, rememberCurrentPage])

  useEffect(() => {
    if (!user) return
    const currentPage = getSafeReturnPath(`${location.pathname}${location.search}${location.hash}`)
    if (!currentPage) return
    try {
      localStorage.setItem(LAST_PAGE_KEY, currentPage)
    } catch (error) {
      console.warn('Current page could not be saved for return after sign-in.', error)
    }
  }, [user, location.pathname, location.search, location.hash])

  useEffect(() => {
    let cancelled = false
    const initializeSession = async () => {
      if (loggingOutRef.current) {
        setLoading(false)
        return
      }
      try {
        const body = await api('/auth/me')
        if (cancelled) return
        if (body.data) {
          let lastActivity
          try {
            lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY))
          } catch (error) {
            console.warn('Saved session activity could not be read.', error)
          }
          if (lastActivity && Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS) {
            await performLogout('inactivity')
            return
          }
          if (!lastActivity) {
            try {
              localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))
            } catch (error) {
              console.warn('Session activity could not be saved.', error)
            }
          }
          try {
            const logout = JSON.parse(localStorage.getItem(SESSION_LOGOUT_KEY) || 'null')
            const returnTo = logout ? getLastVisitedPage() : null
            if (returnTo) navigate(returnTo, { replace: true })
            if (logout) localStorage.removeItem(SESSION_LOGOUT_KEY)
          } catch (error) {
            console.warn('Saved session return state could not be restored.', error)
          }
          setUser(body.data)
        } else {
          setUser(null)
          try {
            const logout = JSON.parse(localStorage.getItem(SESSION_LOGOUT_KEY) || 'null')
            if (logout?.reason === 'inactivity') navigate('/login?reason=inactivity', { replace: true })
          } catch (error) {
            console.warn('Saved session logout state could not be read.', error)
          }
        }
      } catch {
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    initializeSession()
    return () => { cancelled = true }
  }, [navigate, performLogout])

  useEffect(() => {
    if (!user) return undefined

    let lastActivityAt = Date.now()
    let lastStorageWriteAt = 0
    let warningTimer
    let timeoutTimer
    try {
      const savedActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY))
      if (savedActivity) lastActivityAt = savedActivity
    } catch (error) {
      console.warn('Saved session activity could not be read.', error)
    }

    const scheduleTimeout = () => {
      window.clearTimeout(warningTimer)
      window.clearTimeout(timeoutTimer)
      const elapsed = Date.now() - lastActivityAt
      if (elapsed >= INACTIVITY_TIMEOUT_MS) {
        void performLogout('inactivity')
        return
      }
      setShowTimeoutWarning(elapsed >= INACTIVITY_WARNING_MS)
      if (elapsed < INACTIVITY_WARNING_MS) {
        warningTimer = window.setTimeout(
          () => setShowTimeoutWarning(true),
          INACTIVITY_WARNING_MS - elapsed
        )
      }
      timeoutTimer = window.setTimeout(
        () => void performLogout('inactivity'),
        INACTIVITY_TIMEOUT_MS - elapsed
      )
    }

    const recordActivity = () => {
      lastActivityAt = Date.now()
      setShowTimeoutWarning(false)
      if (lastActivityAt - lastStorageWriteAt >= 1000) {
        lastStorageWriteAt = lastActivityAt
        try {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(lastActivityAt))
        } catch (error) {
          console.warn('Session activity could not be synchronized between tabs.', error)
        }
      }
      scheduleTimeout()
    }

    const onStorage = event => {
      if (event.key === LAST_ACTIVITY_KEY && event.newValue) {
        const sharedActivity = Number(event.newValue)
        if (sharedActivity > lastActivityAt) {
          lastActivityAt = sharedActivity
          scheduleTimeout()
        }
      } else if (event.key === SESSION_LOGOUT_KEY && event.newValue) {
        let logout
        try {
          logout = JSON.parse(event.newValue)
        } catch (error) {
          console.warn('A session logout event could not be read.', error)
        }
        if (logout) {
          setUser(null)
          setShowTimeoutWarning(false)
          navigate(logout.reason === 'inactivity' ? '/login?reason=inactivity' : '/login', { replace: true })
        }
      }
    }

    const activityEvents = ['pointerdown', 'pointermove', 'mousemove', 'keydown', 'scroll', 'wheel', 'touchstart', 'touchmove', 'touchend', 'click']
    const handleActivity = () => {
      if (Date.now() - lastActivityAt >= INACTIVITY_TIMEOUT_MS) {
        void performLogout('inactivity')
        return
      }
      recordActivity()
    }
    activityEvents.forEach(eventName => window.addEventListener(eventName, handleActivity, { passive: true }))
    window.addEventListener('storage', onStorage)
    scheduleTimeout()

    return () => {
      window.clearTimeout(warningTimer)
      window.clearTimeout(timeoutTimer)
      activityEvents.forEach(eventName => window.removeEventListener(eventName, handleActivity))
      window.removeEventListener('storage', onStorage)
    }
  }, [user, performLogout, navigate])

  const remainLoggedIn = () => {
    setShowTimeoutWarning(false)
    window.dispatchEvent(new Event('pointerdown'))
  }
  const login = async values => {
    const body = await api('/auth/login', { method: 'POST', body: JSON.stringify(values) })
    try {
      localStorage.removeItem(SESSION_LOGOUT_KEY)
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))
    } catch (error) {
      console.warn('Session state could not be updated after sign-in.', error)
    }
    setUser(body.data)
  }
  const register = async values => {
    const body = await api('/auth/register', { method: 'POST', body: JSON.stringify(values) })
    try {
      localStorage.removeItem(SESSION_LOGOUT_KEY)
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()))
    } catch (error) {
      console.warn('Session state could not be updated after registration.', error)
    }
    setUser(body.data)
  }
  const logout = async () => {
    await performLogout('manual')
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>
    {children}
    {showTimeoutWarning && <div className="sessionTimeoutOverlay">
      <section className="sessionTimeoutDialog" role="alertdialog" aria-modal="true" aria-labelledby="session-timeout-title" aria-describedby="session-timeout-message">
        <h2 id="session-timeout-title">Session about to expire</h2>
        <p id="session-timeout-message">You have been inactive. For your security, you will be signed out in one minute.</p>
        <button type="button" onClick={remainLoggedIn}>Remain logged in</button>
      </section>
    </div>}
  </AuthContext.Provider>
}

const useAuth = () => useContext(AuthContext)

function Header() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  return <header className="header">
    <Link className="brand" to="/" aria-label="LandConnect home"><img className="brandLogo" src="/logo.png" alt="LandConnect" /></Link>
    <button className="menuButton" type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>Menu</button>
    <nav className={open ? 'nav open' : 'nav'} aria-label="Primary navigation">
      <NavLink to="/explore" onClick={() => setOpen(false)}>Explore Lands</NavLink>
      <NavLink to="/consultants" onClick={() => setOpen(false)}>Consultants</NavLink>
      <NavLink to="/community" onClick={() => setOpen(false)}>Community</NavLink>
      {user ? <>
        <Link to="/sell" onClick={() => setOpen(false)}>Sell Land</Link>
        <Link to="/dashboard" onClick={() => setOpen(false)}>Dashboard</Link>
        {user.roles?.some(role => ['admin', 'moderator'].includes(role)) && <Link to="/admin" onClick={() => setOpen(false)}>Admin</Link>}
        <button className="linkButton" type="button" onClick={logout}>Sign out</button>
      </> : <><Link to="/login" onClick={() => setOpen(false)}>Sign in</Link><Link className="joinButton" to="/register" onClick={() => setOpen(false)}>Join</Link></>}
    </nav>
  </header>
}

function Footer() {
  return <footer className="footer">
    <div className="footerBrand"><img className="footerLogo" src="/logo.png" alt="LandConnect" /><p>A place to find land listings and contact sellers in Nigeria.</p></div>
    <nav className="footerLinks" aria-label="Footer navigation"><Link to="/explore">Explore</Link><Link to="/consultants">Consultants</Link><Link to="/community">Community</Link></nav>
    <section className="footerContact" aria-labelledby="footer-contact-heading"><h2 id="footer-contact-heading">Contact</h2><p>Phone (placeholder): 08012345678</p></section>
    <section className="footerSocial" aria-labelledby="footer-social-heading"><h2 id="footer-social-heading">Social accounts</h2><div className="socialNames"><span>Facebook</span><span>Instagram</span><span>TikTok</span><span>X</span></div><p>Profile links coming soon.</p></section>
    <p className="footerCopyright">© {currentYear} LandConnect. All rights reserved.</p>
    <p className="footerNote">Listing details are provided by sellers. Verify ownership, boundaries and documents independently before payment.</p>
  </footer>
}

function PropertyCard({ property }) {
  const image = property.images?.[0]?.url
  const place = [property.location?.area, property.location?.city, property.location?.state].filter(Boolean).join(', ')
  const listingStatus = property.listingStatus === 'sold'
    ? 'Sold'
    : property.listingStatus === 'under_offer'
      ? 'Under offer'
      : 'Available'
  return <article className="propertyCard">
    <Link to={`/listings/${property._id}`} aria-label={`View ${property.title}`}>
      {image ? <img src={image} alt={`${property.title}${place ? ` in ${place}` : ''}`} /> : <div className="imagePlaceholder">No photo provided</div>}
      <div className="propertyBody">
        <div className="statusRow"><span className="status">{listingStatus}</span><span>{property.location?.state}</span></div>
        <VerificationStatus status={property.verificationStatus} />
        <h3>{property.title}</h3>
        <p className="location">{place || 'Location not provided'}</p>
        <div className="propertyMeta"><strong>{property.currency || 'NGN'} {Number(property.price).toLocaleString()}</strong><span>{property.landArea?.value} {property.landArea?.unit}</span></div>
      </div>
    </Link>
  </article>
}

function SearchBar({ compact = false }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [search, setSearch] = useState(params.get('keyword') || '')
  const [state, setState] = useState(params.get('state') || '')
  const submit = event => {
    event.preventDefault()
    const next = new URLSearchParams()
    if (search.trim()) next.set('keyword', search.trim())
    if (state.trim()) next.set('state', state.trim())
    navigate(`/explore${next.toString() ? `?${next}` : ''}`)
  }
  return <form className={compact ? 'searchBar compact' : 'searchBar'} role="search" onSubmit={submit}>
    <label>Search<input name="keyword" value={search} onChange={event => setSearch(event.target.value)} placeholder="Location, area or property" /></label>
    <label>State<input name="state" value={state} onChange={event => setState(event.target.value)} placeholder="e.g. Lagos" /></label>
    <button type="submit">Search lands</button>
  </form>
}

function Home() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    api('/properties')
      .then(body => setProperties(body.data))
      .catch(() => setError('Current listings could not be loaded. Please try again later.'))
      .finally(() => setLoading(false))
  }, [])
  return <>
    <section className="heroSection">
      <div className="heroCopy"><p className="eyebrow">LandConnect · Nigeria</p><h1>Find land. Check the details.</h1><p>Browse land listings by location, compare the information sellers provide and contact them directly. Verify ownership and documents independently before you commit.</p><SearchBar /><Link className="heroBrowseLink" to="/explore">Browse all listings</Link></div>
      <div className="heroVisual"><div className="heroImage" role="img" aria-label="Land development entrance under construction"></div><div className="trustCard"><strong>Do your checks</strong><p>Confirm the seller's identity, title and boundaries with an independent professional.</p></div></div>
    </section>
    <section className="section"><div className="sectionHeading"><div><p className="eyebrow">From sellers</p><h2>Recent listings</h2></div><Link className="textLink" to="/explore">View all listings</Link></div>{loading ? <div className="loadingGrid">{[1, 2, 3].map(item => <div className="skeleton" key={item}></div>)}</div> : error ? <div className="emptyState"><p className="error" role="alert">{error}</p><Link className="secondaryButton" to="/explore">Open listings</Link></div> : properties.length ? <div className="propertyGrid">{properties.slice(0, 3).map(property => <PropertyCard property={property} key={property._id} />)}</div> : <div className="emptyState"><h3>No listings yet</h3><p>New seller listings will appear here once they are published.</p><Link className="secondaryButton" to="/explore">Browse listings</Link></div>}</section>
    <section className="section splitSection"><div><p className="eyebrow">Before you buy</p><h2>Take time to verify the details.</h2><p>Ask for the relevant documents, confirm the seller's authority to sell, and get independent advice on title and boundaries.</p><Link className="secondaryButton" to="/consultants">Find a consultant</Link></div><div className="insightList"><article><span>01</span><h3>Review the documents with a qualified professional.</h3></article><article><span>02</span><h3>Visit the site and confirm its boundaries and access.</h3></article></div></section>
  </>
}

function Explore() {
  const [params] = useSearchParams()
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState({ key: '', properties: [], error: '' })
  const requestKey = `${params.toString()}|${retry}`
  useEffect(() => {
    api(`/properties?${params.toString()}`)
      .then(body => setResult({ key: requestKey, properties: body.data, error: '' }))
      .catch(() => setResult({ key: requestKey, properties: [], error: 'Listings could not be loaded. Check your connection and try again.' }))
  }, [params, requestKey])
  const loading = result.key !== requestKey
  const properties = loading ? [] : result.properties
  const error = loading ? '' : result.error
  const sort = params.get('sort') || 'newest'
  const hasSearchCriteria = ['keyword', 'state', 'city', 'minPrice', 'maxPrice', 'minArea', 'maxArea']
    .some(parameter => params.has(parameter))
  const navigate = useNavigate()
  const setSort = value => {
    const next = new URLSearchParams(params)
    next.set('sort', value)
    navigate(`/explore?${next}`)
  }
  const clearFilters = () => navigate('/explore')
  return <main className="page">
    <div className="pageHeading"><p className="eyebrow">Land listings</p><h1>Explore lands</h1><p>Search available listings and contact sellers for more information.</p></div>
    <section className="exploreFeature" aria-labelledby="explore-feature-heading">
      <img src="/buildcnn.jpg" alt="A house under construction with scaffolding on a plot of land" />
      <div className="exploreFeatureCopy">
        <p className="eyebrow">Build inspiration</p>
        <h2 id="explore-feature-heading">Start with land. Imagine what comes next.</h2>
        <p>This construction photo is for inspiration only; it is not an available property listing.</p>
      </div>
    </section>
    <SearchBar compact />
    <div className="filters">
      <button type="button" className={sort === 'newest' ? 'filterActive' : ''} onClick={() => setSort('newest')}>Newest</button>
      <button type="button" className={sort === 'price_asc' ? 'filterActive' : ''} onClick={() => setSort('price_asc')}>Lowest price</button>
      <button type="button" className={sort === 'price_desc' ? 'filterActive' : ''} onClick={() => setSort('price_desc')}>Highest price</button>
      {params.size > 0 && <button type="button" onClick={clearFilters}>Clear filters</button>}
    </div>
    {loading
      ? <div className="loadingGrid">{[1, 2, 3].map(item => <div className="skeleton" key={item}></div>)}</div>
      : error
        ? <div className="emptyState"><p className="error" role="alert">{error}</p><button type="button" className="secondaryButton" onClick={() => setRetry(value => value + 1)}>Try again</button></div>
        : properties.length
          ? <div className="propertyGrid">{properties.map(property => <PropertyCard property={property} key={property._id} />)}</div>
          : hasSearchCriteria
            ? <div className="emptyState"><h2>No matching lands yet</h2><p>Try a different location or clear your search filters.</p><button type="button" className="secondaryButton" onClick={clearFilters}>Clear filters</button></div>
            : <div className="emptyState"><h2>No published listings yet</h2><p>Land listings will appear here after sellers submit them and they are approved for publication.</p><Link className="secondaryButton" to="/sell">Create a listing</Link></div>}
  </main>
}

function ListingDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [loadResult, setLoadResult] = useState({ id: null, property: null, error: '' })
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [saved, setSaved] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('misleading_information')
  const [reportDetails, setReportDetails] = useState('')
  useEffect(() => {
    api(`/properties/${id}`)
      .then(body => setLoadResult({ id, property: body.data, error: '' }))
      .catch(error => setLoadResult({ id, property: null, error: error.message }))
  }, [id])
  const property = loadResult.id === id ? loadResult.property : null
  const sendEnquiry = async event => {
    event.preventDefault()
    if (!user) { setNotice('Sign in to send an enquiry.'); return }
    try { await api(`/properties/${id}/enquiries`, { method: 'POST', body: JSON.stringify({ message }) }); setNotice('Enquiry sent to the seller.') } catch (error) { setNotice(error.message) }
  }
  const toggleSaved = async () => {
    if (!user) { setNotice('Sign in to save this property.'); return }
    try {
      if (saved) await api(`/properties/${id}/save`, { method: 'DELETE' })
      else await api(`/properties/${id}/save`, { method: 'POST' })
      setSaved(value => !value)
      setNotice(saved ? 'Property removed from saved listings.' : 'Property saved.')
    } catch (error) { setNotice(error.message) }
  }
  const submitReport = async event => {
    event.preventDefault()
    if (!user) { setNotice('Sign in to report this listing.'); setReportOpen(false); return }
    try {
      await api('/reports', { method: 'POST', body: JSON.stringify({ targetType: 'property', target: id, reason: reportReason, details: reportDetails }) })
      setNotice('Report submitted for moderator review.')
      setReportOpen(false)
      setReportDetails('')
    } catch (error) { setNotice(error.message) }
  }
  if (!property) return <main className="page"><div className="emptyState"><h1>{loadResult.id === id && loadResult.error ? 'Listing unavailable' : 'Loading listing...'}</h1><p>{loadResult.id === id ? loadResult.error : 'Please wait while we load the listing.'}</p></div></main>
  return <main className="page detailPage"><Link className="backLink" to="/explore">Back to results</Link><div className="detailGrid"><div>{property.images?.[0]?.url ? <img className="detailImage" src={property.images[0].url} alt="" /> : <div className="detailImage imagePlaceholder">Property image</div>}<div className="trustNotice"><strong>Document review status</strong><p><VerificationStatus status={property.verificationStatus} /></p><p>Platform review records a document review decision only; it does not confirm authenticity, ownership, title or government approval. Verify all details independently with a qualified professional.</p></div><div className="trustNotice"><strong>Seller-provided information</strong><p>Confirm identity, title, boundaries and other due diligence independently before payment or an agreement.</p></div></div><aside className="detailAside"><p className="eyebrow">{property.location?.state}</p><h1>{property.title}</h1><strong className="detailPrice">NGN {Number(property.price).toLocaleString()}</strong><p>{property.location?.area ? `${property.location.area}, ` : ''}{property.location?.city}</p><dl><div><dt>Land area</dt><dd>{property.landArea?.value} {property.landArea?.unit}</dd></div><div><dt>Property type</dt><dd>Land</dd></div></dl>{property.description && <p>{property.description}</p>}<div className="detailActions"><button type="button" onClick={toggleSaved}>{saved ? 'Remove saved' : 'Save property'}</button><button type="button" className="reportButton" onClick={() => setReportOpen(value => !value)}>Report listing</button></div>{reportOpen && <form className="reportForm" onSubmit={submitReport}><label>Reason<select value={reportReason} onChange={event => setReportReason(event.target.value)}><option value="suspected_fraud">Suspected fraud</option><option value="misleading_information">Misleading information</option><option value="spam">Spam</option><option value="inappropriate_content">Inappropriate content</option><option value="other">Other</option></select></label><label>Details<textarea value={reportDetails} onChange={event => setReportDetails(event.target.value)} placeholder="Describe the concern..." /></label><button type="submit">Submit report</button></form>}<form onSubmit={sendEnquiry}><label>Ask the seller<textarea value={message} onChange={event => setMessage(event.target.value)} placeholder="Ask about access, documents or a viewing..." required /></label><button type="submit">Send enquiry</button></form>{notice && <p className="notice" role="status">{notice}</p>}</aside></div></main>
}

function AuthPage({ mode }) {
  const { login, register } = useAuth()
  const location = useLocation()
  const [values, setValues] = useState({ name: '', email: '', password: '', capabilities: ['buyer'] })
  const loggedOutForInactivity = new URLSearchParams(location.search).get('reason') === 'inactivity'
  const [error, setError] = useState(() => {
    const messages = {
      account_exists: 'An account already exists for this email. Sign in with your password first.',
      account_unavailable: 'This account is currently unavailable.',
      cancelled: 'Google sign-in was cancelled.',
      google_login_failed: 'Google sign-in could not be completed. Please try again.',
      google_profile_invalid: 'Google did not return a verified account profile.',
      invalid_state: 'The sign-in session expired. Please try again.',
      not_configured: 'Google sign-in is not configured yet.'
    }
    return messages[new URLSearchParams(window.location.search).get('oauth_error')] || ''
  })
  const submit = async event => {
    event.preventDefault()
    setError('')
    try {
      if (mode === 'register') await register(values)
      else await login({ email: values.email, password: values.password })
      window.location.href = '/dashboard'
    } catch (requestError) { setError(requestError.message) }
  }
  return <main className="authPage"><section className="authPanel"><img className="authLogo" src="/logo.png" alt="LandConnect" /><p className="eyebrow">{mode === 'register' ? 'Join LandConnect' : 'Welcome back'}</p><h1>{mode === 'register' ? 'Create your account' : 'Sign in'}</h1>{mode === 'login' && loggedOutForInactivity && <p className="notice" role="status">You were logged out due to inactivity. Please sign in again to continue.</p>}<button className="googleButton" type="button" onClick={() => window.location.assign(`${API}/auth/google`)}>Continue with Google</button><div className="authDivider"><span>or use email</span></div><form onSubmit={submit}>
    {mode === 'register' && <label>Full name<input value={values.name} onChange={e => setValues({ ...values, name: e.target.value })} required /></label>}
    <label>Email address<input type="email" value={values.email} onChange={e => setValues({ ...values, email: e.target.value })} required /></label>
    <label>Password<input type="password" minLength="8" value={values.password} onChange={e => setValues({ ...values, password: e.target.value })} required /></label>
    {mode === 'register' && <fieldset><legend>I want to</legend>{['buyer','seller','consultant'].map(capability => <label className="checkLabel" key={capability}><input type="checkbox" checked={values.capabilities.includes(capability)} onChange={e => setValues({ ...values, capabilities: e.target.checked ? [...values.capabilities, capability] : values.capabilities.filter(item => item !== capability) })} />{capability}</label>)}</fieldset>}
    {error && <p className="error" role="alert">{error}</p>}<button type="submit">{mode === 'register' ? 'Create account' : 'Sign in'}</button>
  </form><p>{mode === 'register' ? 'Already have an account?' : 'New to LandConnect?' } <Link to={mode === 'register' ? '/login' : '/register'}>{mode === 'register' ? 'Sign in' : 'Join now'}</Link></p></section></main>
}

function SellLand() {
  const { user } = useAuth()
  const [notice, setNotice] = useState('')
  const [selectedImages, setSelectedImages] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const selectImages = event => {
    const files = Array.from(event.currentTarget.files || [])
    event.currentTarget.value = ''
    if (files.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setNotice('Choose JPEG, PNG, or WebP images.')
      return
    }
    if (files.some(file => file.size > 5 * 1024 * 1024)) {
      setNotice('Each image must be 5 MB or smaller.')
      return
    }
    if (selectedImages.length + files.length > 12) {
      setNotice('You can add up to 12 images per listing.')
      return
    }
    setNotice('')
    setSelectedImages(current => [...current, ...files])
  }
  const submit = async event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const action = event.nativeEvent.submitter?.value || 'draft'
    setSubmitting(true)
    try {
      let images = []
      if (selectedImages.length) {
        const uploadBody = new FormData()
        selectedImages.forEach(file => uploadBody.append('images', file))
        const uploadResult = await api('/uploads/images', { method: 'POST', body: uploadBody })
        images = uploadResult.data.map((image, position) => ({ ...image, position }))
      }
      const body = {
        title: form.get('title'), description: form.get('description'), price: Number(form.get('price')),
        location: { country: 'Nigeria', state: form.get('state'), city: form.get('city'), area: form.get('area') },
        landArea: { value: Number(form.get('areaValue')), unit: form.get('unit') },
        images
      }
      const created = await api('/properties', { method: 'POST', body: JSON.stringify(body) })
      if (action === 'submit') {
        await api(`/properties/${created.data._id}/submit`, { method: 'POST' })
        setNotice('Listing submitted for review.')
      } else {
        setNotice('Draft saved. Submit it for review from your dashboard.')
      }
      setSelectedImages([])
    } catch (error) {
      setNotice(error.path === '/uploads/images' && [404, 503].includes(error.status)
        ? 'Photo uploads are not available yet. The API needs the Cloudinary image-storage settings and a redeploy. Your listing was not created.'
        : error.message)
    }
    finally { setSubmitting(false) }
  }
  if (!user) return <Navigate to="/login" replace />
  return <main className="page"><div className="pageHeading"><p className="eyebrow">Sell land</p><h1>Create a listing</h1><p>Use clear facts and avoid misleading ownership or title claims.</p></div><form className="listingForm" onSubmit={submit}>
    <fieldset><legend>Property details</legend><label>Listing title<input name="title" minLength="5" required placeholder="e.g. 600sqm residential plot in Lekki" /></label><label>Description<textarea name="description" minLength="20" required placeholder="Describe access, location context and available information" /></label><label>Asking price (NGN)<input name="price" type="number" min="0" required /></label></fieldset>
    <fieldset><legend>Location</legend><div className="formGrid"><label>State<input name="state" required /></label><label>City / area<input name="city" required /></label><label>Neighbourhood<input name="area" /></label></div></fieldset>
    <fieldset><legend>Land size</legend><div className="formGrid"><label>Area<input name="areaValue" type="number" min="0.01" step="0.01" required /></label><label>Unit<select name="unit"><option value="sqm">Square metres</option><option value="acre">Acres</option><option value="hectare">Hectares</option><option value="plot">Plots</option></select></label></div></fieldset>
    <fieldset><legend>Listing images</legend><label>Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={selectImages} /></label><p className="mutedText">Choose up to 12 JPEG, PNG, or WebP images. Maximum 5 MB per image.</p>{selectedImages.length > 0 && <ul className="selectedImages">{selectedImages.map((file, index) => <li key={`${file.name}-${file.lastModified}-${index}`}><span>{file.name} ({Math.ceil(file.size / 1024)} KB)</span><button type="button" className="linkButton" onClick={() => setSelectedImages(current => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button></li>)}</ul>}</fieldset>
    <div className="trustNotice"><strong>Draft and review</strong><p>Information will be marked as seller-provided until a listing review is explicitly completed.</p></div>{notice && <p className="notice" role="status">{notice}</p>}<div className="formActions"><button type="submit" name="action" value="draft" disabled={submitting}>{submitting ? 'Saving...' : 'Save draft'}</button><button type="submit" name="action" value="submit" className="secondaryButton" disabled={submitting}>{submitting ? 'Uploading...' : 'Submit for review'}</button></div>
  </form></main>
}

function Community() {
  const { user } = useAuth()
  const [posts, setPosts] = useState([])
  const [body, setBody] = useState('')
  const [topic, setTopic] = useState('Buying')
  const [expandedPost, setExpandedPost] = useState(null)
  const [comments, setComments] = useState([])
  const [commentBody, setCommentBody] = useState('')
  const [notice, setNotice] = useState('')
  const load = () => api('/posts').then(result => setPosts(result.data)).catch(() => setPosts([]))
  useEffect(load, [])
  const createPost = async event => {
    event.preventDefault()
    if (!user) { setNotice('Sign in to join the discussion.'); return }
    try {
      await api('/posts', { method: 'POST', body: JSON.stringify({ body, topics: [topic.toLowerCase()] }) })
      setBody('')
      setNotice('Post published.')
      load()
    } catch (error) { setNotice(error.message) }
  }
  const openComments = async postId => {
    setExpandedPost(postId)
    setCommentBody('')
    try { const result = await api(`/posts/${postId}/comments`); setComments(result.data) } catch (error) { setComments([]); setNotice(error.message) }
  }
  const submitComment = async event => {
    event.preventDefault()
    if (!user) { setNotice('Sign in to comment.'); return }
    try {
      await api(`/posts/${expandedPost}/comments`, { method: 'POST', body: JSON.stringify({ body: commentBody }) })
      setCommentBody('')
      openComments(expandedPost)
    } catch (error) { setNotice(error.message) }
  }
  const react = async postId => {
    if (!user) { setNotice('Sign in to react.'); return }
    try { await api(`/posts/${postId}/reactions`, { method: 'POST' }); setNotice('Reaction added.') } catch (error) { setNotice(error.message) }
  }
  const reportPost = async postId => {
    if (!user) { setNotice('Sign in to report this post.'); return }
    try {
      await api('/reports', { method: 'POST', body: JSON.stringify({ targetType: 'post', target: postId, reason: 'other', details: 'Reported from the community feed.' }) })
      setNotice('Post submitted for moderator review.')
    } catch (error) { setNotice(error.message) }
  }
  return <main className="page">
    <div className="pageHeading"><p className="eyebrow">Community</p><h1>Ask, share and learn</h1></div>
    <div className="communityLayout">
      <section>
        <form className="postComposer" onSubmit={createPost}>
          <label htmlFor="post">Share a question or useful insight<textarea id="post" value={body} onChange={e => setBody(e.target.value)} placeholder="What would you like to discuss?" required /></label>
          <label>Topic<select value={topic} onChange={event => setTopic(event.target.value)}>{['Buying','Selling','Documentation','Location','Property development'].map(item => <option key={item} value={item}>{item}</option>)}</select></label>
          <button type="submit">Publish post</button>
        </form>
        {notice && <p className="notice" role="status">{notice}</p>}
        <div className="postList">
          {posts.length ? posts.map(post => <article className="postCard" key={post._id}>
            <div className="postMeta"><strong>{post.author?.name || 'Community member'}</strong><span>{new Date(post.createdAt).toLocaleDateString()}</span></div>
            <p>{post.body}</p>
            <div className="postActions"><button type="button" onClick={() => openComments(post._id)}>Comments</button><button type="button" onClick={() => react(post._id)}>React</button><button type="button" onClick={() => reportPost(post._id)}>Report</button></div>
            {expandedPost === post._id && <div className="commentsPanel">
              {comments.map(comment => <article key={comment._id}><strong>{comment.author?.name || 'Community member'}</strong><p>{comment.body}</p></article>)}
              <form onSubmit={submitComment}><label>Add a comment<textarea value={commentBody} onChange={event => setCommentBody(event.target.value)} required /></label><button type="submit">Post comment</button></form>
            </div>}
          </article>) : <div className="emptyState"><h2>Start the conversation</h2><p>There are no published posts yet.</p></div>}
        </div>
      </section>
      <aside className="topicPanel"><h2>Topics</h2>{['Buying','Selling','Documentation','Location','Property development'].map(item => <button type="button" key={item} onClick={() => setTopic(item)}>{item}</button>)}</aside>
    </div>
  </main>
}

function Consultants() {
  const { user } = useAuth()
  const [consultants, setConsultants] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [profileResult, setProfileResult] = useState({ userId: null, profile: null, error: '' })
  const [profileFormOpen, setProfileFormOpen] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileNotice, setProfileNotice] = useState('')
  const [profileFormError, setProfileFormError] = useState('')
  const [profileValues, setProfileValues] = useState({
    headline: '',
    biography: '',
    expertise: '',
    serviceAreas: '',
    yearsExperience: ''
  })
  const [requestNotice, setRequestNotice] = useState('')
  const [requestValues, setRequestValues] = useState({ topic: '', message: '', preferredContactMethod: 'in_app' })
  const [error, setError] = useState('')
  const profileLoading = Boolean(user && profileResult.userId !== user.id)
  const profile = profileResult.userId === user?.id ? profileResult.profile : null
  const profileError = profileResult.userId === user?.id ? profileResult.error : ''
  useEffect(() => {
    let cancelled = false
    api('/consultants')
      .then(result => { if (!cancelled) setConsultants(result.data) })
      .catch(() => { if (!cancelled) setError('Consultant profiles could not be loaded. Please try again later.') })
      .finally(() => { if (!cancelled) setLoading(false) })

    if (user) {
      api('/consultants/me/profile')
        .then(result => {
          if (cancelled) return
          const currentProfile = result.data
          setProfileResult({ userId: user.id, profile: currentProfile, error: '' })
          if (currentProfile) {
            setProfileValues({
              headline: currentProfile.headline,
              biography: currentProfile.biography || '',
              expertise: currentProfile.expertise.join(', '),
              serviceAreas: currentProfile.serviceAreas.join(', '),
              yearsExperience: String(currentProfile.yearsExperience ?? '')
            })
          }
        })
        .catch(requestError => { if (!cancelled) setProfileResult({ userId: user.id, profile: null, error: requestError.message }) })
    }
    return () => { cancelled = true }
  }, [user])

  const submitProfile = async event => {
    event.preventDefault()
    const expertise = profileValues.expertise.split(',').map(value => value.trim()).filter(Boolean)
    const serviceAreas = profileValues.serviceAreas.split(',').map(value => value.trim()).filter(Boolean)
    if (!expertise.length || expertise.length > 10 || !serviceAreas.length || serviceAreas.length > 20) {
      setProfileFormError('Enter 1-10 areas of expertise and 1-20 service areas, separated by commas.')
      return
    }

    setProfileSaving(true)
    setProfileFormError('')
    setProfileNotice('')
    try {
      const result = await api('/consultants/profile', {
        method: 'POST',
        body: JSON.stringify({
          headline: profileValues.headline,
          biography: profileValues.biography,
          expertise,
          serviceAreas,
          yearsExperience: Number(profileValues.yearsExperience)
        })
      })
      setProfileResult({ userId: user.id, profile: result.data, error: '' })
      setConsultants(current => current.filter(consultant => String(consultant.user?._id) !== String(user.id)))
      setProfileFormOpen(false)
      setProfileNotice('Your profile was submitted for review. It will appear in the directory after approval.')
    } catch (requestError) {
      setProfileFormError(requestError.message)
    } finally {
      setProfileSaving(false)
    }
  }

  const submitRequest = async event => {
    event.preventDefault()
    if (!user) { setRequestNotice('Sign in to request a consultation.'); return }
    try {
      await api(`/consultants/${selected._id}/requests`, { method: 'POST', body: JSON.stringify(requestValues) })
      setRequestNotice('Consultation request submitted.')
      setRequestValues({ topic: '', message: '', preferredContactMethod: 'in_app' })
    } catch (error) { setRequestNotice(error.message) }
  }
  return <main className="page">
    <div className="pageHeading">
      <p className="eyebrow">Professional directory</p>
      <h1>Find a consultant</h1>
      <p>Review each profile and confirm professional credentials directly before engaging a consultant.</p>
    </div>
    <section className="consultantJoin">
      <div>
        <h2>Are you a property professional?</h2>
        <p>Share your expertise and service areas with people looking for land-buying guidance.</p>
        {profile && <div className="consultantProfileStatus">
          <strong>{profile.reviewStatus === 'reviewed' ? 'Your profile is listed' : profile.reviewStatus === 'rejected' ? 'Your profile needs updates' : 'Your profile is awaiting review'}</strong>
          {profile.reviewNote && <p>{profile.reviewNote}</p>}
        </div>}
        {profileError && !profileFormOpen && <p className="error" role="alert">{profileError}</p>}
        {profileNotice && <p className="notice" role="status">{profileNotice}</p>}
      </div>
      {user
        ? <button type="button" className="joinConsultantButton" disabled={profileLoading} onClick={() => { setProfileFormError(''); setProfileNotice(''); setProfileFormOpen(value => !value) }}>
          {profileLoading ? 'Loading your profile...' : profile ? 'Edit your consultant profile' : 'List your consultant profile'}
        </button>
        : <div className="consultantSignIn">
          <Link className="joinConsultantButton" to="/login" state={{ returnTo: '/consultants' }}>Sign in to list your profile</Link>
          <p>New to LandConnect? <Link to="/register" state={{ returnTo: '/consultants' }}>Create an account</Link></p>
        </div>}
    </section>
    {user && profileFormOpen && <section className="consultationPanel consultantProfilePanel">
      <h2>{profile ? 'Update your consultant profile' : 'Create your consultant profile'}</h2>
      <p className="mutedText">Submitted profiles are reviewed before appearing publicly. Updating a listed profile sends it for review again.</p>
      <form onSubmit={submitProfile}>
        <label>Professional headline<input value={profileValues.headline} maxLength="120" onChange={event => setProfileValues({ ...profileValues, headline: event.target.value })} placeholder="e.g. Land surveyor serving Lagos" required /></label>
        <label>About you<textarea value={profileValues.biography} maxLength="2000" onChange={event => setProfileValues({ ...profileValues, biography: event.target.value })} placeholder="Describe your experience and the services you offer" /></label>
        <label>Areas of expertise<input value={profileValues.expertise} onChange={event => setProfileValues({ ...profileValues, expertise: event.target.value })} placeholder="Surveying, title documentation, land valuation" required /></label>
        <label>Service areas<input value={profileValues.serviceAreas} onChange={event => setProfileValues({ ...profileValues, serviceAreas: event.target.value })} placeholder="Lagos, Ogun" required /></label>
        <label>Years of experience<input type="number" min="0" max="80" value={profileValues.yearsExperience} onChange={event => setProfileValues({ ...profileValues, yearsExperience: event.target.value })} required /></label>
        {profileError && <p className="error" role="alert">{profileError}</p>}
        {profileFormError && <p className="error" role="alert">{profileFormError}</p>}
        <div className="formActions"><button type="submit" disabled={profileSaving}>{profileSaving ? 'Submitting...' : 'Submit for review'}</button><button type="button" className="secondaryButton" disabled={profileSaving} onClick={() => setProfileFormOpen(false)}>Cancel</button></div>
      </form>
    </section>}
    <div className="consultantGrid">
      {loading ? <p className="notice">Loading consultants...</p> : error ? <div className="emptyState"><p className="error" role="alert">{error}</p></div> : consultants.length ? consultants.map(consultant => <article className="consultantCard" key={consultant._id}>
        <div className="avatar">{consultant.user?.name?.[0] || 'LC'}</div>
        <h2>{consultant.headline}</h2>
        <p>{consultant.biography}</p>
        <p><strong>Expertise:</strong> {consultant.expertise?.join(', ')}</p>
        <p><strong>Service areas:</strong> {consultant.serviceAreas?.join(', ')}</p>
        <p><strong>Experience:</strong> {typeof consultant.yearsExperience === 'number' ? `${consultant.yearsExperience} years` : 'Not provided'}</p>
        <span className="status">Profile reviewed</span>
        <button type="button" onClick={() => { setSelected(consultant); setRequestNotice('') }}>Request consultation</button>
      </article>) : <div className="emptyState"><h2>No consultant profiles yet</h2><p>Submit your profile for review to be listed here.</p></div>}
    </div>
    {selected && <section className="consultationPanel">
      <h2>Request: {selected.headline}</h2>
      <form onSubmit={submitRequest}>
        <label>Topic<input value={requestValues.topic} onChange={event => setRequestValues({ ...requestValues, topic: event.target.value })} required /></label>
        <label>Message<textarea value={requestValues.message} onChange={event => setRequestValues({ ...requestValues, message: event.target.value })} /></label>
        <label>Preferred contact<select value={requestValues.preferredContactMethod} onChange={event => setRequestValues({ ...requestValues, preferredContactMethod: event.target.value })}><option value="in_app">In app</option><option value="email">Email</option><option value="phone">Phone</option></select></label>
        <div className="formActions"><button type="submit">Send request</button><button type="button" className="secondaryButton" onClick={() => setSelected(null)}>Cancel</button></div>
      </form>
      {requestNotice && <p className="notice" role="status">{requestNotice}</p>}
    </section>}
  </main>
}

const documentTypeOptions = [
  ['certificate_of_occupancy', 'Certificate of Occupancy'],
  ['deed_of_assignment', 'Deed of Assignment'],
  ['survey_plan', 'Survey plan'],
  ['governors_consent', "Governor's Consent"],
  ['other', 'Other supporting document']
]

function VerificationSubmission({ property, verification, onSubmitted }) {
  const [documents, setDocuments] = useState([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const canSubmit = !verification || ['more_information_required', 'rejected'].includes(verification.status)

  const selectDocuments = event => {
    const selected = Array.from(event.target.files || [])
    event.target.value = ''
    if (documents.length + selected.length > 5) {
      setError('Upload no more than five documents.')
      return
    }
    if (selected.some(file => !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setError('Choose PDF, JPEG, PNG, or WebP documents.')
      return
    }
    if (selected.some(file => file.size > 10 * 1024 * 1024)) {
      setError('Each document must be 10 MB or smaller.')
      return
    }
    setError('')
    setDocuments(current => [...current, ...selected.map(file => ({ file, type: 'other' }))])
  }

  const updateType = (index, type) => {
    setDocuments(current => current.map((document, position) => position === index ? { ...document, type } : document))
  }

  const submit = async () => {
    if (!documents.length) {
      setError('Choose at least one supporting document.')
      return
    }
    setSubmitting(true)
    setError('')
    setNotice('')
    const body = new FormData()
    documents.forEach(document => {
      body.append('documents', document.file)
      body.append('documentTypes', document.type)
    })
    try {
      const result = await api(`/properties/${property._id}/verification`, { method: 'POST', body })
      setDocuments([])
      setNotice('Documents submitted for review.')
      onSubmitted(result.data)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return <section className="verificationPanel">
    <h3>Land-document review</h3>
    <p className="mutedText">Uploads are private to you and authorized reviewers. Review is not legal advice or a guarantee of authenticity, ownership, or title.</p>
    {verification && <div className="verificationSummary">
      <VerificationStatus status={verification.status} />
      {verification.sellerVisibleNotes && <p className="notice">{verification.sellerVisibleNotes}</p>}
      {verification.documents.map(document => <a
        className="documentLink"
        href={`${API}/verifications/${verification.id}/documents/${document.id}`}
        key={document.id}
        target="_blank"
        rel="noreferrer"
      >Open {document.originalName}</a>)}
    </div>}
    {canSubmit && <>
      <label className="documentPicker">Add supporting documents<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" multiple disabled={submitting} onChange={selectDocuments} /></label>
      <p className="mutedText">PDF, JPEG, PNG, or WebP; up to five files, 10 MB each.</p>
      {documents.length > 0 && <ul className="selectedImages">{documents.map((document, index) => <li key={`${document.file.name}-${document.file.lastModified}-${index}`}>
        <span>{document.file.name}</span>
        <select aria-label={`Document type for ${document.file.name}`} value={document.type} disabled={submitting} onChange={event => updateType(index, event.target.value)}>
          {documentTypeOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
        <button type="button" className="linkButton" disabled={submitting} onClick={() => setDocuments(current => current.filter((_, position) => position !== index))}>Remove</button>
      </li>)}</ul>}
      <button type="button" disabled={submitting || !documents.length} onClick={submit}>{submitting ? 'Uploading...' : verification ? 'Resubmit documents' : 'Submit documents'}</button>
    </>}
    {error && <p className="error" role="alert">{error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
  </section>
}

function Dashboard() {
  const { user } = useAuth()
  const [listings, setListings] = useState([])
  const [saved, setSaved] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [verifications, setVerifications] = useState([])
  const [verificationLoading, setVerificationLoading] = useState(true)
  const [verificationError, setVerificationError] = useState('')
  useEffect(() => {
    if (user) {
      api('/users/me/properties').then(result => setListings(result.data)).catch(() => setListings([]))
      api('/users/me/saved-properties').then(result => setSaved(result.data)).catch(() => setSaved([]))
      api('/enquiries').then(result => setEnquiries(result.data)).catch(() => setEnquiries([]))
      api('/users/me/verifications')
        .then(result => setVerifications(result.data))
        .catch(error => setVerificationError(error.message))
        .finally(() => setVerificationLoading(false))
    }
  }, [user])
  if (!user) return <Navigate to="/login" replace />
  const verificationByProperty = new Map(verifications.map(item => [String(item.property?._id || item.property), item]))
  const updateVerification = updated => {
    setVerifications(current => [updated, ...current.filter(item => String(item.property?._id || item.property) !== String(updated.property))])
  }
  return <main className="page">
    <div className="pageHeading dashboardHeading"><img className="dashboardLogo" src="/logo.png" alt="" /><div><p className="eyebrow">Account dashboard</p><h1>Welcome, {user.name}</h1></div></div>
    <div className="dashboardStats"><article><span>My listings</span><strong>{listings.length}</strong></article><article><span>Saved properties</span><strong>{saved.length}</strong></article><article><span>Enquiries</span><strong>{enquiries.length}</strong></article></div>
    <section className="dashboardSection">
      <div className="sectionHeading"><h2>My listings</h2><Link className="secondaryButton" to="/sell">Create listing</Link></div>
      {verificationError && <p className="error" role="alert">Verification status could not be loaded: {verificationError}</p>}
      {verificationLoading ? <p className="notice">Loading document review status...</p> : listings.length ? <div className="sellerListingQueue">{listings.map(property => <article className="sellerListing" key={property._id}>
        <PropertyCard property={property} />
        <VerificationSubmission property={property} verification={verificationByProperty.get(property._id)} onSubmitted={updateVerification} />
      </article>)}</div> : <div className="emptyState"><h3>No listings yet</h3><p>Create your first draft and submit it for review.</p></div>}
    </section>
    <section className="dashboardSection"><h2>Saved properties</h2>{saved.length ? <div className="propertyGrid">{saved.map(property => <PropertyCard property={property} key={property._id} />)}</div> : <div className="emptyState"><h3>No saved properties</h3><p>Save listings while exploring opportunities.</p></div>}</section>
    <section className="dashboardSection"><h2>Enquiries</h2>{enquiries.length ? enquiries.map(enquiry => <article className="reportRow" key={enquiry._id}><div><strong>{enquiry.property?.title || 'Property enquiry'}</strong><p>{enquiry.message}</p></div><span className="status">{enquiry.status}</span></article>) : <div className="emptyState"><h3>No enquiries yet</h3><p>Messages between buyers and sellers will appear here.</p></div>}</section>
  </main>
}

function Admin() {
  const { user, loading: authLoading } = useAuth()
  const [reports, setReports] = useState([])
  const [listings, setListings] = useState([])
  const [verifications, setVerifications] = useState([])
  const [consultantProfiles, setConsultantProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [reviewingId, setReviewingId] = useState(null)
  const [reviewNotes, setReviewNotes] = useState({})
  const [verificationNotes, setVerificationNotes] = useState({})
  const [consultantReviewNotes, setConsultantReviewNotes] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const canModerate = user?.roles?.some(role => ['admin', 'moderator'].includes(role)) || false

  useEffect(() => {
    if (!canModerate) return

    let cancelled = false
    Promise.all([api('/admin/reports'), api('/admin/properties/pending'), api('/admin/verifications'), api('/admin/consultants/pending')])
      .then(([reportResult, listingResult, verificationResult, consultantResult]) => {
        if (cancelled) return
        setReports(reportResult.data)
        setListings(listingResult.data)
        setVerifications(verificationResult.data)
        setConsultantProfiles(consultantResult.data)
      })
      .catch(requestError => {
        if (!cancelled) setError(requestError.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [canModerate])

  const reviewListing = async (listingId, moderationStatus) => {
    const reviewNote = reviewNotes[listingId]?.trim()
    if (moderationStatus === 'rejected' && !reviewNote) {
      setError('Add a review note before rejecting this listing.')
      return
    }

    setError('')
    setNotice('')
    setReviewingId(listingId)
    try {
      await api(`/admin/properties/${listingId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus, reviewNote })
      })
      setListings(current => current.filter(listing => listing._id !== listingId))
      setNotice(moderationStatus === 'published' ? 'Listing approved and published.' : 'Listing rejected.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setReviewingId(null)
    }
  }

  const reviewVerification = async (verificationId, status) => {
    const sellerVisibleNotes = verificationNotes[verificationId]?.trim()
    if (['more_information_required', 'rejected'].includes(status) && !sellerVisibleNotes) {
      setError('Add a note for the seller before requesting more information or rejecting documents.')
      return
    }

    setError('')
    setNotice('')
    setReviewingId(verificationId)
    try {
      await api(`/admin/verifications/${verificationId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, sellerVisibleNotes })
      })
      if (status === 'under_review') {
        setVerifications(current => current.map(item => item.id === verificationId ? { ...item, status } : item))
      } else {
        setVerifications(current => current.filter(item => item.id !== verificationId))
      }
      setNotice(status === 'verified' ? 'Document review marked complete.' : 'Verification decision saved.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setReviewingId(null)
    }
  }

  const reviewConsultant = async (profileId, reviewStatus) => {
    const reviewNote = consultantReviewNotes[profileId]?.trim()
    if (reviewStatus === 'rejected' && !reviewNote) {
      setError('Add a note explaining what the consultant should update.')
      return
    }

    setError('')
    setNotice('')
    setReviewingId(profileId)
    try {
      await api(`/admin/consultants/${profileId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ reviewStatus, reviewNote })
      })
      setConsultantProfiles(current => current.filter(profile => profile._id !== profileId))
      setNotice(reviewStatus === 'reviewed' ? 'Consultant profile approved and listed.' : 'Consultant profile declined.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setReviewingId(null)
    }
  }

  if (authLoading) return <main className="page"><p className="notice">Checking your account...</p></main>
  if (!user) return <Navigate to="/login" replace />
  if (!canModerate) return <main className="page"><div className="emptyState"><h1>Access restricted</h1><p>You do not have moderator permissions.</p></div></main>
  return <main className="page">
    <div className="pageHeading"><p className="eyebrow">Administration</p><h1>Moderation dashboard</h1><p>Review submitted listings before they appear publicly.</p></div>
    {error && <p className="error" role="alert">{error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    <section className="dashboardSection">
      <h2>Consultant profiles awaiting review ({consultantProfiles.length})</h2>
      {loading ? <p className="notice">Loading consultant profiles...</p> : consultantProfiles.length ? <div className="adminQueue">
        {consultantProfiles.map(profile => <article className="verificationReview" key={profile._id}>
          <div className="verificationReviewHeading">
            <div><h3>{profile.headline}</h3><p>{profile.user?.name} · {profile.user?.email}</p></div>
            <span className="status">Pending review</span>
          </div>
          <p>{profile.biography || 'No biography provided.'}</p>
          <p><strong>Expertise:</strong> {profile.expertise.join(', ')}</p>
          <p><strong>Service areas:</strong> {profile.serviceAreas.join(', ')}</p>
          <p><strong>Experience:</strong> {typeof profile.yearsExperience === 'number' ? `${profile.yearsExperience} years` : 'Not provided'}</p>
          <label className="reviewNote">Note for consultant<textarea maxLength="2000" value={consultantReviewNotes[profile._id] || ''} onChange={event => setConsultantReviewNotes(current => ({ ...current, [profile._id]: event.target.value }))} placeholder="Required when declining" /></label>
          <div className="formActions">
            <button type="button" disabled={reviewingId !== null} onClick={() => reviewConsultant(profile._id, 'reviewed')}>Approve and list</button>
            <button type="button" className="secondaryButton" disabled={reviewingId !== null} onClick={() => reviewConsultant(profile._id, 'rejected')}>Decline</button>
          </div>
        </article>)}
      </div> : <div className="emptyState"><h3>No consultant profiles awaiting review</h3></div>}
    </section>
    <section className="dashboardSection">
      <h2>Land-document verification requests ({verifications.length})</h2>
      {loading ? <p className="notice">Loading verification requests...</p> : verifications.length ? <div className="adminQueue">
        {verifications.map(verification => <article className="verificationReview" key={verification.id}>
          <div className="verificationReviewHeading">
            <div>
              <h3>{verification.property?.title || 'Property listing'}</h3>
              <p>{[verification.property?.location?.area, verification.property?.location?.city, verification.property?.location?.state].filter(Boolean).join(', ')}</p>
            </div>
            <VerificationStatus status={verification.status} />
          </div>
          <p><strong>Seller:</strong> {verification.seller?.name || 'Unknown'}{verification.seller?.email && <> ({verification.seller.email})</>}</p>
          <p><strong>Submitted:</strong> {new Date(verification.submittedAt).toLocaleString()}</p>
          <ul className="verificationDocuments">{verification.documents.map(document => <li key={document.id}>
            <span>{documentTypeOptions.find(([value]) => value === document.documentType)?.[1] || 'Supporting document'}: {document.originalName}</span>
            <a href={`${API}/verifications/${verification.id}/documents/${document.id}`} target="_blank" rel="noreferrer">Open private document</a>
          </li>)}</ul>
          <label className="reviewNote">Note for seller<textarea maxLength="2000" value={verificationNotes[verification.id] || ''} onChange={event => setVerificationNotes(current => ({ ...current, [verification.id]: event.target.value }))} placeholder="Required to request more information or decline" /></label>
          <div className="formActions">
            <button type="button" disabled={reviewingId !== null || verification.status === 'under_review'} onClick={() => reviewVerification(verification.id, 'under_review')}>Mark under review</button>
            <button type="button" className="secondaryButton" disabled={reviewingId !== null} onClick={() => reviewVerification(verification.id, 'more_information_required')}>Request more information</button>
            <button type="button" disabled={reviewingId !== null} onClick={() => reviewVerification(verification.id, 'verified')}>Mark review complete</button>
            <button type="button" className="secondaryButton" disabled={reviewingId !== null} onClick={() => reviewVerification(verification.id, 'rejected')}>Decline documents</button>
          </div>
        </article>)}
      </div> : <div className="emptyState"><h3>No verification requests awaiting review</h3></div>}
    </section>
    <section className="dashboardSection">
      <h2>Pending listing reviews ({listings.length})</h2>
      {loading ? <p className="notice">Loading listing reviews...</p> : listings.length ? <div className="adminQueue">
        {listings.map(listing => {
          const location = [listing.location?.area, listing.location?.city, listing.location?.state].filter(Boolean).join(', ')
          return <article className={listing.images?.[0]?.url ? 'adminListing hasImage' : 'adminListing'} key={listing._id}>
            {listing.images?.[0]?.url && <img className="adminListingImage" src={listing.images[0].url} alt={listing.title} />}
            <div className="adminListingBody">
              <h3>{listing.title}</h3>
              <p>{location}</p>
              <p><strong>Price:</strong> NGN {Number(listing.price).toLocaleString()}</p>
              <p><strong>Seller:</strong> {listing.owner?.name || 'Unknown'}{listing.owner?.email && <> ({listing.owner.email})</>}</p>
              <p><strong>Submitted:</strong> {new Date(listing.createdAt).toLocaleString()}</p>
              <p>{listing.description}</p>
              <Link to={'/listings/' + listing._id}>View listing details</Link>
              <label className="reviewNote">Review note<textarea maxLength="2000" value={reviewNotes[listing._id] || ''} onChange={event => setReviewNotes(current => ({ ...current, [listing._id]: event.target.value }))} placeholder="Required when rejecting" /></label>
              <div className="formActions">
                <button type="button" disabled={reviewingId !== null} onClick={() => reviewListing(listing._id, 'published')}>{reviewingId === listing._id ? 'Saving...' : 'Approve and publish'}</button>
                <button type="button" className="secondaryButton" disabled={reviewingId !== null} onClick={() => reviewListing(listing._id, 'rejected')}>Reject</button>
              </div>
            </div>
          </article>
        })}
      </div> : <div className="emptyState"><h3>No listings awaiting review</h3></div>}
    </section>
    <section className="dashboardSection">
      <h2>Reports</h2>
      {loading ? <p className="notice">Loading reports...</p> : reports.length ? reports.map(report => <article className="reportRow" key={report._id}><div><strong>{report.reason.replaceAll('_',' ')}</strong><p>{report.details || 'No additional details'}</p></div><span>{report.status}</span></article>) : <div className="emptyState"><h3>No reports in the queue</h3></div>}
    </section>
  </main>
}

function AppLayout() {
  return <><Header /><main className="mainContent"><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/explore" element={<Explore />} />
    <Route path="/listings/:id" element={<ListingDetail />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/sell" element={<SellLand />} />
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/community" element={<Community />} />
    <Route path="/consultants" element={<Consultants />} />
    <Route path="/admin" element={<Admin />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></main><Footer /></>
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppLayout /></AuthProvider></BrowserRouter>
}
