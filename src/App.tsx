import { useState } from "react";
import AuthDialog from "./components/AuthDialog";
import PasswordReset from "./components/PasswordReset";
import { authClient } from "./lib/auth-client";
import {
  ArrowRight,
  AudioLines,
  Bookmark,
  FileText,
  Film,
  Image,
  Menu,
  Play,
  Search,
  Share2,
  Sparkles,
  UploadCloud,
  Users,
  X,
} from "lucide-react";

type MediaType = "All" | "Audio" | "Video" | "Images" | "Stories";

type ContentItem = {
  id: number;
  title: string;
  creator: string;
  category: Exclude<MediaType, "All">;
  location: string;
  image: string;
  duration?: string;
  featured?: boolean;
};

const categories: { label: MediaType; icon: typeof AudioLines }[] = [
  { label: "All", icon: Sparkles },
  { label: "Audio", icon: AudioLines },
  { label: "Video", icon: Film },
  { label: "Images", icon: Image },
  { label: "Stories", icon: FileText },
];

const content: ContentItem[] = [
  {
    id: 1,
    title: "Sounds from the other side",
    creator: "Tomi Adebayo",
    category: "Audio",
    location: "Ibadan, Nigeria",
    image: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900&q=85",
    duration: "3:42",
    featured: true,
  },
  {
    id: 2,
    title: "A city that never waits",
    creator: "Kene Okafor",
    category: "Video",
    location: "Lagos, Nigeria",
    image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=900&q=85",
    duration: "08:16",
  },
  {
    id: 3,
    title: "Between colour and memory",
    creator: "Amara Nwosu",
    category: "Images",
    location: "Enugu, Nigeria",
    image: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=900&q=85",
  },
  {
    id: 4,
    title: "The things we leave unsaid",
    creator: "Dara Bello",
    category: "Stories",
    location: "Abeokuta, Nigeria",
    image: "https://images.unsplash.com/photo-1455390582262-044c?a=1&auto=format&fit=crop&w=900&q=85",
  },
];

function App() {
  const [activeCategory, setActiveCategory] = useState<MediaType>("All");
  const [search, setSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up" | "forgot-password" | null>(null);
  const { data: session, isPending: sessionPending } = authClient.useSession();

  async function signOut() {
    await authClient.signOut();
    window.location.reload();
  }

  const visibleContent = content.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category === activeCategory;
    const query = search.toLowerCase();
    const matchesSearch = !query || `${item.title} ${item.creator} ${item.location}`.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  const toggleSaved = (id: number) => {
    setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  if (window.location.pathname === "/reset-password") {
    return <PasswordReset onBackToHome={() => { window.history.replaceState({}, "", "/"); window.location.reload(); }} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Creative Media home">
          <span className="brand-mark"><AudioLines size={21} strokeWidth={2.4} /></span>
          <span>creative<span className="brand-light">media</span></span>
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#discover">Discover</a>
          <a className="nav-link" href="#creators">Creators</a>
          <a className="nav-link" href="#about">About</a>
        </nav>

        <div className="header-actions">
          <label className="search-box">
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search creators and content" />
            <kbd>⌘ K</kbd>
          </label>
          {!sessionPending && session ? (
            <>
              <span className="signed-in-label">Hi, {session.user.name}</span>
              <button className="button button-quiet sign-in" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <button className="button button-quiet sign-in" onClick={() => setAuthMode("sign-in")}>Sign in</button>
              <button className="button button-primary join-button" onClick={() => setAuthMode("sign-up")}>Join free <ArrowRight size={16} /></button>
            </>
          )}
          <button className="icon-button mobile-menu-button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle menu">
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav className="mobile-menu">
          <a href="#discover" onClick={() => setMobileMenuOpen(false)}>Discover</a>
          <a href="#creators" onClick={() => setMobileMenuOpen(false)}>Creators</a>
          <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
          {session && <button className="mobile-sign-out" onClick={() => { setMobileMenuOpen(false); void signOut(); }}>Sign out</button>}
          {!session && <button className="mobile-sign-in" onClick={() => { setMobileMenuOpen(false); setAuthMode("sign-in"); }}>Sign in</button>}
        </nav>
      )}

      {authMode && <AuthDialog mode={authMode} onClose={() => setAuthMode(null)} onModeChange={setAuthMode} />}

      <main>
        <section className="hero" id="about">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> A home for every kind of creativity</div>
            <h1>Your work deserves<br /><span>to be discovered.</span></h1>
            <p>Publish what you create. Find what moves you. A shared space for music, films, photography, stories and everything in between.</p>
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={() => setAuthMode("sign-up")}><UploadCloud size={18} /> Start publishing</button>
              <a className="text-link" href="#discover">Explore the community <ArrowRight size={16} /></a>
            </div>
            <div className="hero-proof">
              <div className="avatar-stack">
                <span>TA</span><span>KO</span><span>AN</span><span>DB</span>
              </div>
              <span><strong>Every voice has a place.</strong><br />Built for creators everywhere.</span>
            </div>
          </div>
          <div className="hero-art" aria-label="Creative work collage">
            <div className="hero-image hero-image-one"><img src="https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=700&q=85" alt="Singer performing" /></div>
            <div className="hero-image hero-image-two"><img src="https://images.unsplash.com/photo-1485846234645-a62644f84728?w=700&q=85" alt="Cinema camera" /></div>
            <div className="hero-image hero-image-three"><img src="https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=700&q=85" alt="Colourful artwork" /></div>
            <div className="floating-note"><Sparkles size={16} /> Made to be found</div>
            <div className="hero-orbit" />
          </div>
        </section>

        <section className="discovery-section" id="discover">
          <div className="section-heading">
            <div>
              <div className="eyebrow">THE CREATIVE FEED</div>
              <h2>Something worth discovering.</h2>
              <p>Fresh work from independent creators and emerging voices.</p>
            </div>
            <a className="text-link desktop-only" href="#creators">Explore all <ArrowRight size={16} /></a>
          </div>

          <div className="category-row" role="group" aria-label="Filter by content type">
            {categories.map(({ label, icon: Icon }) => (
              <button key={label} className={`category-chip ${activeCategory === label ? "selected" : ""}`} onClick={() => setActiveCategory(label)}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          <div className="content-grid">
            {visibleContent.map((item) => (
              <article className="content-card" key={item.id}>
                <div className="card-image">
                  <img src={item.image} alt="" loading="lazy" />
                  <span className="media-label">{item.category}</span>
                  {item.duration && <span className="duration">{item.duration}</span>}
                  <button className="card-play" aria-label={`Play or open ${item.title}`}><Play size={18} fill="currentColor" /></button>
                  <button className={`save-button ${saved.includes(item.id) ? "saved" : ""}`} onClick={() => toggleSaved(item.id)} aria-label="Save content"><Bookmark size={17} fill={saved.includes(item.id) ? "currentColor" : "none"} /></button>
                </div>
                <div className="card-details">
                  <div className="card-title-row"><h3>{item.title}</h3><button className="more-button" aria-label="Share content"><Share2 size={16} /></button></div>
                  <p>{item.creator}</p>
                  <div className="card-meta"><span>{item.location}</span><span className="meta-dot" /><span>{item.category}</span></div>
                </div>
              </article>
            ))}
            {visibleContent.length === 0 && <div className="empty-state">No work matches that search. Try another creator or category.</div>}
          </div>
        </section>

        <section className="creator-banner" id="creators">
          <div className="creator-banner-icon"><Users size={23} /></div>
          <div className="creator-banner-copy">
            <span className="eyebrow">YOUR SPACE. YOUR WORK.</span>
            <h2>Don't wait for permission to create.</h2>
            <p>Start with what you have. Publish from wherever you are. Let people find your work.</p>
          </div>
          <button className="button button-dark" onClick={() => setAuthMode("sign-up")}>Create your free account <ArrowRight size={16} /></button>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="/"><span className="brand-mark"><AudioLines size={20} /></span><span>creative<span className="brand-light">media</span></span></a>
        <span>Made for creativity, wherever it comes from.</span>
        <div className="footer-links"><a href="#about">About</a><a href="#discover">Discover</a><a href="mailto:hello@example.com">Contact</a></div>
        <span className="copyright">© 2026 Creative Media</span>
      </footer>
    </div>
  );
}

export default App;
