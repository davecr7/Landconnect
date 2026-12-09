import { createContext, useContext, useEffect, useState } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import './App.css'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '')
const AuthContext = createContext(null)

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  })
  if (response.status === 204) return null
  const body = await response.json()
  if (!response.ok) throw new Error(body.error?.message || 'Request failed')
  return body
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api('/auth/me').then(body => setUser(body.data)).catch(() => setUser(null)).finally(() => setLoading(false))
  }, [])
  const login = async values => {
    const body = await api('/auth/login', { method: 'POST', body: JSON.stringify(values) })
    setUser(body.data)
  }
  const register = async values => {
    const body = await api('/auth/register', { method: 'POST', body: JSON.stringify(values) })
    setUser(body.data)
  }
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}

const useAuth = () => useContext(AuthContext)

const sampleListings = [
  { _id: 'demo-1', title: '2-acre parcel in Ibeju-Lekki', price: 18500000, currency: 'NGN', location: { state: 'Lagos', city: 'Ibeju-Lekki', area: 'Eleko' }, landArea: { value: 2, unit: 'acre' }, moderationStatus: 'published', listingStatus: 'available', images: [{ url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80' }] },
  { _id: 'demo-2', title: 'Residential plot near Aso Rock', price: 32000000, currency: 'NGN', location: { state: 'FCT', city: 'Abuja', area: 'Life Camp' }, landArea: { value: 600, unit: 'sqm' }, moderationStatus: 'published', listingStatus: 'available', images: [{ url: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=900&q=80' }] },
  { _id: 'demo-3', title: 'Farmland with road access', price: 9500000, currency: 'NGN', location: { state: 'Oyo', city: 'Ibadan', area: 'Moniya' }, landArea: { value: 4, unit: 'acre' }, moderationStatus: 'published', listingStatus: 'available', images: [{ url: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=80' }] }
]

function Header() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  return <header className="header">
    <Link className="brand" to="/" aria-label="LandConnect home"><span className="brandMark">LC</span><span>LandConnect</span></Link>
    <button className="menuButton" type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>Menu</button>
    <nav className={open ? 'nav open' : 'nav'} aria-label="Primary navigation">
      <NavLink to="/explore" onClick={() => setOpen(false)}>Explore Lands</NavLink>
      <NavLink to="/consultants" onClick={() => setOpen(false)}>Consultants</NavLink>
      <NavLink to="/community" onClick={() => setOpen(false)}>Community</NavLink>
      {user ? <>
        <Link to="/sell" onClick={() => setOpen(false)}>Sell Land</Link>
        <Link to="/dashboard" onClick={() => setOpen(false)}>Dashboard</Link>
        <button className="linkButton" type="button" onClick={logout}>Sign out</button>
      </> : <><Link to="/login" onClick={() => setOpen(false)}>Sign in</Link><Link className="joinButton" to="/register" onClick={() => setOpen(false)}>Join</Link></>}
    </nav>
  </header>
}

function Footer() {
  return <footer className="footer"><div><strong>LandConnect</strong><p>Find land. Connect with experts. Make informed moves.</p></div><div><Link to="/explore">Explore</Link><Link to="/consultants">Consultants</Link><Link to="/community">Community</Link></div><p className="footerNote">LandConnect is a discovery platform, not a legal title or ownership guarantee.</p></footer>
}

function PropertyCard({ property }) {
  const image = property.images?.[0]?.url
  const listingStatus = property.listingStatus === 'sold'
    ? 'Sold'
    : property.listingStatus === 'under_offer'
      ? 'Under offer'
      : 'Available'
  return <article className="propertyCard">
    <Link to={`/listings/${property._id}`} aria-label={`View ${property.title}`}>
      {image ? <img src={image} alt="" /> : <div className="imagePlaceholder">LandConnect</div>}
      <div className="propertyBody">
        <div className="statusRow"><span className="status">{listingStatus}</span><span>{property.location?.state}</span></div>
        <h3>{property.title}</h3>
        <p className="location">{property.location?.area ? `${property.location.area}, ` : ''}{property.location?.city}</p>
        <div className="propertyMeta"><strong>NGN {Number(property.price).toLocaleString()}</strong><span>{property.landArea?.value} {property.landArea?.unit}</span></div>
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
  return <>
    <section className="heroSection">
      <div className="heroCopy"><p className="eyebrow">Nigeria's land discovery network</p><h1>Find land. Connect with experts. <span>Move with confidence.</span></h1><p>Explore land opportunities, ask informed questions and connect with people who can help you make your next move.</p><SearchBar /></div>
      <div className="heroVisual"><div className="heroImage"></div><div className="trustCard"><strong>Trust comes first</strong><p>Every listing states what is seller-provided and what still needs independent due diligence.</p></div></div>
    </section>
    <section className="section"><div className="sectionHeading"><div><p className="eyebrow">Fresh opportunities</p><h2>Recent land listings</h2></div><Link className="textLink" to="/explore">View all lands</Link></div><div className="propertyGrid">{sampleListings.map(property => <PropertyCard property={property} key={property._id} />)}</div></section>
    <section className="section splitSection"><div><p className="eyebrow">Community knowledge</p><h2>Learn from the community</h2><p>Questions, practical insights and conversations around buying, selling and developing land.</p><Link className="secondaryButton" to="/community">Explore discussions</Link></div><div className="insightList"><article><span>Buying</span><h3>What to confirm before visiting a property</h3></article><article><span>Documentation</span><h3>Questions to ask before engaging a lawyer</h3></article></div></section>
  </>
}

function Explore() {
  const [params] = useSearchParams()
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    api(`/properties?${params.toString()}`)
      .then(body => setProperties(body.data))
      .catch(() => { setError('Listings could not be loaded. Showing sample opportunities.'); setProperties(sampleListings) })
      .finally(() => setLoading(false))
  }, [params])
  const sort = params.get('sort') || 'newest'
  const navigate = useNavigate()
  const setSort = value => {
    const next = new URLSearchParams(params)
    next.set('sort', value)
    navigate(`/explore?${next}`)
  }
  const clearFilters = () => navigate('/explore')
  return <main className="page"><div className="pageHeading"><p className="eyebrow">Discover</p><h1>Explore lands</h1></div><SearchBar compact /><div className="filters"><button type="button" className={sort === 'newest' ? 'filterActive' : ''} onClick={() => setSort('newest')}>Newest</button><button type="button" className={sort === 'price_asc' ? 'filterActive' : ''} onClick={() => setSort('price_asc')}>Lowest price</button><button type="button" className={sort === 'price_desc' ? 'filterActive' : ''} onClick={() => setSort('price_desc')}>Highest price</button>{params.size > 0 && <button type="button" onClick={clearFilters}>Clear filters</button>}</div>{loading ? <div className="loadingGrid">{[1,2,3].map(i => <div className="skeleton" key={i}></div>)}</div> : error ? <><p className="notice" role="status">{error}</p><div className="propertyGrid">{properties.map(property => <PropertyCard property={property} key={property._id} />)}</div></> : properties.length ? <div className="propertyGrid">{properties.map(property => <PropertyCard property={property} key={property._id} />)}</div> : <div className="emptyState"><h2>No matching lands yet</h2><p>Try a different location or clear your filters.</p><button type="button" className="secondaryButton" onClick={clearFilters}>Clear filters</button></div>}</main>
}

function ListingDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [property, setProperty] = useState(null)
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [saved, setSaved] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('misleading_information')
  const [reportDetails, setReportDetails] = useState('')
  useEffect(() => {
    if (id?.startsWith('demo-')) setProperty(sampleListings.find(item => item._id === id))
    else api(`/properties/${id}`).then(body => setProperty(body.data)).catch(error => setNotice(error.message))
  }, [id])
  const sendEnquiry = async event => {
    event.preventDefault()
    if (!user) { setNotice('Sign in to send an enquiry.'); return }
    try { await api(`/properties/${id}/enquiries`, { method: 'POST', body: JSON.stringify({ message }) }); setNotice('Enquiry sent to the seller.') } catch (error) { setNotice(error.message) }
  }
  const toggleSaved = async () => {
    if (!user) { setNotice('Sign in to save this property.'); return }
    if (id?.startsWith('demo-')) {
      setNotice('Sign in to save real listings. This is a sample listing.')
      return
    }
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
    if (id?.startsWith('demo-')) { setNotice('Sample listings cannot be reported.'); setReportOpen(false); return }
    try {
      await api('/reports', { method: 'POST', body: JSON.stringify({ targetType: 'property', target: id, reason: reportReason, details: reportDetails }) })
      setNotice('Report submitted for moderator review.')
      setReportOpen(false)
      setReportDetails('')
    } catch (error) { setNotice(error.message) }
  }
  if (!property) return <main className="page"><div className="emptyState"><h1>Listing unavailable</h1><p>{notice || 'Loading property...'}</p></div></main>
  return <main className="page detailPage"><Link className="backLink" to="/explore">Back to results</Link><div className="detailGrid"><div>{property.images?.[0]?.url ? <img className="detailImage" src={property.images[0].url} alt="" /> : <div className="detailImage imagePlaceholder">Property image</div>}<div className="trustNotice"><strong>Seller-provided information</strong><p>This listing has not been represented as a legal guarantee of ownership or title. Confirm identity, title, boundaries and other due diligence independently before payment or an agreement.</p></div></div><aside className="detailAside"><p className="eyebrow">{property.location?.state}</p><h1>{property.title}</h1><strong className="detailPrice">NGN {Number(property.price).toLocaleString()}</strong><p>{property.location?.area ? `${property.location.area}, ` : ''}{property.location?.city}</p><dl><div><dt>Land area</dt><dd>{property.landArea?.value} {property.landArea?.unit}</dd></div><div><dt>Property type</dt><dd>Land</dd></div></dl>{property.description && <p>{property.description}</p>}<div className="detailActions"><button type="button" onClick={toggleSaved}>{saved ? 'Remove saved' : 'Save property'}</button><button type="button" className="reportButton" onClick={() => setReportOpen(value => !value)}>Report listing</button></div>{reportOpen && <form className="reportForm" onSubmit={submitReport}><label>Reason<select value={reportReason} onChange={event => setReportReason(event.target.value)}><option value="suspected_fraud">Suspected fraud</option><option value="misleading_information">Misleading information</option><option value="spam">Spam</option><option value="inappropriate_content">Inappropriate content</option><option value="other">Other</option></select></label><label>Details<textarea value={reportDetails} onChange={event => setReportDetails(event.target.value)} placeholder="Describe the concern..." /></label><button type="submit">Submit report</button></form>}<form onSubmit={sendEnquiry}><label>Ask the seller<textarea value={message} onChange={event => setMessage(event.target.value)} placeholder="Ask about access, documents or a viewing..." required /></label><button type="submit">Send enquiry</button></form>{notice && <p className="notice" role="status">{notice}</p>}</aside></div></main>
}

function AuthPage({ mode }) {
  const { login, register } = useAuth()
  const [values, setValues] = useState({ name: '', email: '', password: '', capabilities: ['buyer'] })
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
  return <main className="authPage"><section className="authPanel"><p className="eyebrow">{mode === 'register' ? 'Join LandConnect' : 'Welcome back'}</p><h1>{mode === 'register' ? 'Create your account' : 'Sign in'}</h1><button className="googleButton" type="button" onClick={() => window.location.assign(`${API}/auth/google`)}>Continue with Google</button><div className="authDivider"><span>or use email</span></div><form onSubmit={submit}>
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
  const submit = async event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const action = event.nativeEvent.submitter?.value || 'draft'
    const body = {
      title: form.get('title'), description: form.get('description'), price: Number(form.get('price')),
      location: { country: 'Nigeria', state: form.get('state'), city: form.get('city'), area: form.get('area') },
      landArea: { value: Number(form.get('areaValue')), unit: form.get('unit') },
      images: []
    }
    try {
      const created = await api('/properties', { method: 'POST', body: JSON.stringify(body) })
      if (action === 'submit') {
        await api(`/properties/${created.data._id}/submit`, { method: 'POST' })
        setNotice('Listing submitted for review.')
      } else {
        setNotice('Draft saved. Submit it for review from your dashboard.')
      }
    } catch (error) { setNotice(error.message) }
  }
  if (!user) return <Navigate to="/login" replace />
  return <main className="page"><div className="pageHeading"><p className="eyebrow">Sell land</p><h1>Create a listing</h1><p>Use clear facts and avoid misleading ownership or title claims.</p></div><form className="listingForm" onSubmit={submit}>
    <fieldset><legend>Property details</legend><label>Listing title<input name="title" minLength="5" required placeholder="e.g. 600sqm residential plot in Lekki" /></label><label>Description<textarea name="description" minLength="20" required placeholder="Describe access, location context and available information" /></label><label>Asking price (NGN)<input name="price" type="number" min="0" required /></label></fieldset>
    <fieldset><legend>Location</legend><div className="formGrid"><label>State<input name="state" required /></label><label>City / area<input name="city" required /></label><label>Neighbourhood<input name="area" /></label></div></fieldset>
    <fieldset><legend>Land size</legend><div className="formGrid"><label>Area<input name="areaValue" type="number" min="0.01" step="0.01" required /></label><label>Unit<select name="unit"><option value="sqm">Square metres</option><option value="acre">Acres</option><option value="hectare">Hectares</option><option value="plot">Plots</option></select></label></div></fieldset>
    <div className="trustNotice"><strong>Draft and review</strong><p>Information will be marked as seller-provided until a listing review is explicitly completed.</p></div>{notice && <p className="notice" role="status">{notice}</p>}<div className="formActions"><button type="submit" name="action" value="draft">Save draft</button><button type="submit" name="action" value="submit" className="secondaryButton">Submit for review</button></div>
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
  const [requestNotice, setRequestNotice] = useState('')
  const [requestValues, setRequestValues] = useState({ topic: '', message: '', preferredContactMethod: 'in_app' })
  useEffect(() => {
    api('/consultants').then(result => setConsultants(result.data)).catch(() => setConsultants([])).finally(() => setLoading(false))
  }, [])
  const samples = [
    { _id: 'sample-1', headline: 'Property and land due-diligence consultant', biography: 'Helps buyers organize surveys, document requests and independent professional referrals.', expertise: ['Due diligence', 'Property searches'], serviceAreas: ['Lagos', 'Ogun'], yearsExperience: 8 },
    { _id: 'sample-2', headline: 'Land development adviser', biography: 'Supports feasibility reviews and planning considerations for residential and mixed-use projects.', expertise: ['Development', 'Planning'], serviceAreas: ['Abuja', 'Nasarawa'], yearsExperience: 11 }
  ]
  const items = consultants.length ? consultants : samples
  const submitRequest = async event => {
    event.preventDefault()
    if (!user) { setRequestNotice('Sign in to request a consultation.'); return }
    if (selected._id.startsWith('sample-')) { setRequestNotice('Sample profiles cannot receive requests.'); return }
    try {
      await api(`/consultants/${selected._id}/requests`, { method: 'POST', body: JSON.stringify(requestValues) })
      setRequestNotice('Consultation request submitted.')
      setRequestValues({ topic: '', message: '', preferredContactMethod: 'in_app' })
    } catch (error) { setRequestNotice(error.message) }
  }
  return <main className="page"><div className="pageHeading"><p className="eyebrow">Professional network</p><h1>Find a consultant</h1><p>Profiles describe professional scope; they do not replace licensed legal or official checks.</p></div><SearchBar compact /><div className="consultantGrid">{loading ? <p className="notice">Loading consultants...</p> : items.map(profile => <article className="consultantCard" key={profile._id}><div className="avatar">{profile.user?.name?.[0] || 'LC'}</div><h2>{profile.headline}</h2><p>{profile.biography}</p><p><strong>Expertise:</strong> {profile.expertise?.join(', ')}</p><p><strong>Service areas:</strong> {profile.serviceAreas?.join(', ')}</p><span className="status">{profile.reviewStatus === 'reviewed' ? 'Profile review completed' : 'Profile status not yet reviewed'}</span><button type="button" onClick={() => { setSelected(profile); setRequestNotice('') }}>Request consultation</button></article>)}</div>{selected && <section className="consultationPanel"><h2>Request: {selected.headline}</h2><form onSubmit={submitRequest}><label>Topic<input value={requestValues.topic} onChange={event => setRequestValues({ ...requestValues, topic: event.target.value })} required /></label><label>Message<textarea value={requestValues.message} onChange={event => setRequestValues({ ...requestValues, message: event.target.value })} /></label><label>Preferred contact<select value={requestValues.preferredContactMethod} onChange={event => setRequestValues({ ...requestValues, preferredContactMethod: event.target.value })}><option value="in_app">In app</option><option value="email">Email</option><option value="phone">Phone</option></select></label><div className="formActions"><button type="submit">Send request</button><button type="button" className="secondaryButton" onClick={() => setSelected(null)}>Cancel</button></div></form>{requestNotice && <p className="notice" role="status">{requestNotice}</p>}</section>}</main>
}

function Dashboard() {
  const { user } = useAuth()
  const [listings, setListings] = useState([])
  const [saved, setSaved] = useState([])
  const [enquiries, setEnquiries] = useState([])
  useEffect(() => {
    if (user) {
      api('/users/me/properties').then(result => setListings(result.data)).catch(() => setListings([]))
      api('/users/me/saved-properties').then(result => setSaved(result.data)).catch(() => setSaved([]))
      api('/enquiries').then(result => setEnquiries(result.data)).catch(() => setEnquiries([]))
    }
  }, [user])
  if (!user) return <Navigate to="/login" replace />
  return <main className="page"><div className="pageHeading"><p className="eyebrow">Account dashboard</p><h1>Welcome, {user.name}</h1></div><div className="dashboardStats"><article><span>My listings</span><strong>{listings.length}</strong></article><article><span>Saved properties</span><strong>{saved.length}</strong></article><article><span>Enquiries</span><strong>{enquiries.length}</strong></article></div><section className="dashboardSection"><div className="sectionHeading"><h2>My listings</h2><Link className="secondaryButton" to="/sell">Create listing</Link></div>{listings.length ? <div className="propertyGrid">{listings.map(property => <PropertyCard property={property} key={property._id} />)}</div> : <div className="emptyState"><h3>No listings yet</h3><p>Create your first draft and submit it for review.</p></div>}</section><section className="dashboardSection"><h2>Saved properties</h2>{saved.length ? <div className="propertyGrid">{saved.map(property => <PropertyCard property={property} key={property._id} />)}</div> : <div className="emptyState"><h3>No saved properties</h3><p>Save listings while exploring opportunities.</p></div>}</section><section className="dashboardSection"><h2>Enquiries</h2>{enquiries.length ? enquiries.map(enquiry => <article className="reportRow" key={enquiry._id}><div><strong>{enquiry.property?.title || 'Property enquiry'}</strong><p>{enquiry.message}</p></div><span className="status">{enquiry.status}</span></article>) : <div className="emptyState"><h3>No enquiries yet</h3><p>Messages between buyers and sellers will appear here.</p></div>}</section></main>
}

function Admin() {
  const { user } = useAuth()
  const [reports, setReports] = useState([])
  useEffect(() => {
    if (user?.roles?.includes('admin') || user?.roles?.includes('moderator')) api('/admin/reports').then(result => setReports(result.data)).catch(() => setReports([]))
  }, [user])
  if (!user) return <Navigate to="/login" replace />
  if (!user.roles?.some(role => ['admin','moderator'].includes(role))) return <main className="page"><div className="emptyState"><h1>Access restricted</h1><p>You do not have moderator permissions.</p></div></main>
  return <main className="page"><div className="pageHeading"><p className="eyebrow">Administration</p><h1>Moderation dashboard</h1></div><div className="adminLayout\"><aside><button type="button">Reports</button><button type="button">Listing reviews</button><button type="button">Account actions</button><button type="button">Audit history</button></aside><section><h2>Open reports</h2>{reports.length ? reports.map(report => <article className="reportRow" key={report._id}><div><strong>{report.reason.replaceAll('_',' ')}</strong><p>{report.details || 'No additional details'}</p></div><span>{report.status}</span></article>) : <div className="emptyState"><h3>No reports in the queue</h3></div>}</section></div></main>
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
