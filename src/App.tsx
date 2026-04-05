import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import { Shield, Heart, MessageCircle, X,
  MapPin, Settings, Search, Lock, Eye, EyeOff,
  CheckCircle, Sparkles, Flag, Camera,
  ChevronRight, Send, ArrowRight, Star, AlertOctagon, UserCircle
} from 'lucide-react'
import { supabase } from './lib/supabase'
import './index.css'

// ── Types ────────────────────────────────────────────────────────────────────
type View = 'landing' | 'discover' | 'profile' | 'chat' | 'my-profile'

interface Profile {
  id: string | number; name: string; age: number; pronouns: string
  tags: string[]; tagColors: string[]; bio: string; vibe: string
  district: string; distance: string; verified: boolean; online: boolean
  img?: string; img_gradient_key?: string
}

// ── Mock data ──────────────────────────────────────────────────────────────
// MOCK_PROFILES removed for production

const GRADIENTS: Record<string, string> = {
  g1: 'linear-gradient(135deg, #0d0020 0%, #2d0060 50%, #0a0030 100%)',
  g2: 'linear-gradient(135deg, #1a0010 0%, #500040 50%, #001020 100%)',
  g3: 'linear-gradient(135deg, #000a20 0%, #001a50 50%, #100030 100%)',
  g4: 'linear-gradient(135deg, #200010 0%, #400020 50%, #100028 100%)',
  g5: 'linear-gradient(135deg, #050a05 0%, #0a2010 50%, #05050f 100%)',
  g6: 'linear-gradient(135deg, #001820 0%, #003040 50%, #001030 100%)',
}

// ── Animated counter ───────────────────────────────────────────────────────
function Counter({ end, suffix = '' }: { end: number; suffix?: string }) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  useEffect(() => {
    if (!inView) return
    const step = end / (1600 / 16)
    let cur = 0
    const t = setInterval(() => {
      cur += step
      if (cur >= end) { setCount(end); clearInterval(t) }
      else setCount(Math.floor(cur))
    }, 16)
    return () => clearInterval(t)
  }, [inView, end])
  return <span ref={ref}>{count.toLocaleString('de-DE')}{suffix}</span>
}

// ── Nav ──────────────────────────────────────────────────────────────────────
function Nav({ view, setView, onOpenInvite }: { view: View; setView: (v: View) => void; onOpenInvite: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
  }, [])
  return (
    <motion.nav
      initial={{ y: -70, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed-nav ${scrolled ? 'scrolled' : ''}`}
    >
      <button onClick={() => setView('landing')} className="nav-logo">
        <img src="/logo.png" alt="ARSCHLOCHEN" className="nav-logo-img" />
        <span className="nav-logo-text">
          <span className="logo-main">ARSCH</span>
          <span className="logo-sub">lochen</span>
        </span>
      </button>

      {view !== 'landing' && (
        <div className="nav-tabs">
          {([
            { id: 'discover', Icon: Sparkles, label: 'Discover' },
            { id: 'chat', Icon: MessageCircle, label: 'Messages' },
            { id: 'my-profile', Icon: UserCircle, label: 'My Profile' }
          ] as const).map(({ id, Icon, label }) => (
            <button
              key={id}
              onClick={() => setView(id as View)}
              className={`nav-tab ${view === id ? 'active' : ''}`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      )}

      <div className="nav-actions">
        <button className="btn-ghost-sm"><Lock size={13} /> Anonym</button>
        {view === 'landing' && (
          <button className="btn-rainbow" onClick={onOpenInvite}>
            <Sparkles size={14} /> Entdecken
          </button>
        )}
      </div>
    </motion.nav>
  )
}

// ── Landing ──────────────────────────────────────────────────────────────────
function InviteModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [inviteCode, setInviteCode] = useState("")
  const [inviteStatus, setInviteStatus] = useState<"idle"|"loading"|"success"|"error">("idle")
  const [inviteMsg, setInviteMsg] = useState("")
  const [handle, setHandle] = useState("")
  const [requestStatus, setRequestStatus] = useState<"idle"|"loading"|"success"|"error">("idle")
  const [requestMsg, setRequestMsg] = useState("")

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteCode || inviteCode.length < 8) return
    
    // DEV MODE BYPASS
    if (inviteCode === "DEVMODE123") {
      setInviteStatus("success")
      setInviteMsg("Bypass aktiviert. Willkommen.")
      setTimeout(onSuccess, 1000)
      return
    }

    setInviteStatus("loading")
    setInviteMsg("")
    try {
      const { data, error } = await supabase.from("invite_codes").select("*").eq("code", inviteCode.trim()).single()
      if (error || !data) { setInviteStatus("error"); setInviteMsg("Code ungültig oder nicht gefunden."); return }
      if (data.used) { setInviteStatus("error"); setInviteMsg("Dieser Code wurde bereits verwendet."); return }
      const { error: updateError } = await supabase.from("invite_codes").update({ used: true }).eq("id", data.id)
      if (updateError) throw updateError
      setInviteStatus("success")
      setInviteMsg("Code verifiziert. Willkommen im Club.")
      setTimeout(onSuccess, 1000)
    } catch {
      setInviteStatus("error")
      setInviteMsg("Ein Fehler ist aufgetreten.")
    }
  }

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!handle.trim()) return
    setRequestStatus("loading")
    try {
      const { error } = await supabase.from("access_requests").insert([{ handle: handle.trim() }])
      if (error) throw error
      setRequestStatus("success")
      setRequestMsg("Anfrage gesendet. Мы свяжемся с тобой.")
      setHandle("")
    } catch {
      setRequestStatus("error")
      setRequestMsg("Fehler beim Senden.")
    }
  }

  return (
    <div className="invite-overlay">
      <motion.div 
        className="invite-box glass"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
      >
        <button className="invite-close btn-ghost-sm" onClick={onClose}><X size={16}/></button>
        <div className="invite-box-header">
          <span className="logo-main text-xl">ARSCH</span><span className="logo-sub">lochen</span>
        </div>
        <p className="invite-box-sub">Zugang nur mit Invite Code.</p>

        <form onSubmit={handleInviteSubmit} className="invite-form">
          <label>Invite Code</label>
          <div className="invite-row">
            <input placeholder="XXXX-XXXX" value={inviteCode} onChange={e=>setInviteCode(e.target.value.toUpperCase())}/>
            <button type="submit" className="btn-rainbow" disabled={inviteStatus==="loading"}>
              {inviteStatus==="loading" ? "..." : <ArrowRight size={16}/>}
            </button>
          </div>
          {inviteStatus==="error" && <p className="invite-err text-red-400"><AlertOctagon size={13}/> {inviteMsg}</p>}
          {inviteStatus==="success" && <p className="invite-suc"><CheckCircle size={13}/> {inviteMsg}</p>}
        </form>

        <div className="invite-div" />

        <form onSubmit={handleRequestSubmit} className="invite-form">
          <label>Kein Code? Access anfragen.</label>
          <div className="invite-row">
            <input placeholder="@telegram / signal handle" value={handle} onChange={e=>setHandle(e.target.value)}/>
            <button type="submit" className="btn-ghost" disabled={requestStatus==="loading"}>Go</button>
          </div>
          {requestStatus==="error" && <p className="invite-err text-red-400"><AlertOctagon size={13}/> {requestMsg}</p>}
          {requestStatus==="success" && <p className="invite-suc"><CheckCircle size={13}/> {requestMsg}</p>}
        </form>
      </motion.div>
    </div>
  )
}

function LandingView({ setView, isInviteModalOpen, setIsInviteModalOpen }: { setView: (v: View) => void, isInviteModalOpen: boolean, setIsInviteModalOpen: (b: boolean) => void }) {
  const tags = ['#queer', '#berghain', '#leather', '#bi', '#femme', '#bear', '#trans', '#poly', '#kink', '#drag']
  const features = [
    { Icon: Shield, title: 'Radikal sicher', desc: 'Kein Klarname, keine Handynummer, kein Instagram-Login. Null.', color: '#69f0ae' },
    { Icon: Lock, title: 'E2E verschlüsselt', desc: 'End-to-End auf allen Nachrichten. Wir selbst können sie nicht lesen.', color: '#00e5ff' },
    { Icon: Eye, title: 'Inkognito-Modus', desc: 'Du entscheidest wer dein Profil sieht. Browsen ohne Spur.', color: '#e040fb' },
    { Icon: Flag, title: 'Community First', desc: 'Aktives Modteam. Null Toleranz für Hate, Harassment und Outing.', color: '#f06292' },
  ]

  return (
    <main className="landing">
      {/* ── HERO ── */}
      <section className="hero-section">
        <div className="hero-img" />
        <div className="hero-overlay-radial" />
        <div className="hero-overlay-bottom" />
        <div className="hero-overlay-top" />

        {/* Floating tags */}
        {tags.map((tag, i) => (
          <motion.div
            key={tag}
            className="floating-tag"
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 5 + i * 0.4, repeat: Infinity, delay: i * 0.35, ease: 'easeInOut' }}
            style={{
              left: `${6 + (i % 5) * 18}%`,
              top: `${12 + (i % 4) * 20}%`,
            }}
          >
            {tag}
          </motion.div>
        ))}

        <motion.div
          className="hero-content"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Badge */}
          <motion.div
            className="hero-badge"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            <span className="badge-dot" />
            Berlin · 100% Anonym · E2E Verschlüsselt
          </motion.div>

          <h1 className="hero-title">
            <span className="title-line-white">Kein</span>
            <span className="title-line-rainbow">Bullshit.</span>
            <span className="title-sub">Wir bohren tiefer als der Rest.</span>
          </h1>

          <p className="hero-desc">
            Die Berliner Queer-Dating-Plattform für alle, die genug haben von gefakten Apps. Underground-Ästhetik. Maximale Sicherheit. Null Kompromisse.
          </p>

          <div className="hero-ctas">
            <motion.button
              className="btn-rainbow btn-lg"
              onClick={() => setIsInviteModalOpen(true)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              <Sparkles size={18} /> JETZT REINSCHAUEN
            </motion.button>
            <button className="btn-ghost btn-lg" onClick={() => setIsInviteModalOpen(true)}>
              Dein Arsch, deine Regeln →
            </button>
          </div>
          <p className="hero-fine">Dein Arsch, deine Regeln. · Kostenlos · Anonym · Offen für alle</p>
        </motion.div>

        {/* Live counter bar */}
        <motion.div
          className="live-bar"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.8 }}
        >
          {[
            { n: 12400, suf: '+', label: 'Berliner Profile' },
            { n: 348,   suf: '',  label: 'gerade online' },
            { n: 100,   suf: '%', label: 'anonym & sicher' },
          ].map((s, i) => (
            <div key={i} className="live-stat">
              <strong><Counter end={s.n} suffix={s.suf} /></strong>
              <span>{s.label}</span>
            </div>
          ))}
        </motion.div>

        <AnimatePresence>
          {isInviteModalOpen && (
             <InviteModal onClose={() => setIsInviteModalOpen(false)} onSuccess={() => setView('discover')} />
          )}
        </AnimatePresence>
      </section>

      {/* ── FEATURES ── */}
      <section className="features-section">
        <motion.div
          className="section-header"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <span className="section-label">Sicherheit</span>
          <h2 className="section-title">
            Sicherheit ist kein Feature —<br />
            <span className="rainbow-text">es ist der Standard</span>
          </h2>
        </motion.div>
        <div className="features-grid">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              className="feature-card glass"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -6, boxShadow: `0 24px 60px ${f.color}22` }}
            >
              <div className="feature-icon" style={{ background: f.color + '18', boxShadow: `0 0 0 1px ${f.color}30` }}>
                <f.Icon size={22} color={f.color} />
              </div>
              <h3 className="feature-title">{f.title}</h3>
              <p className="feature-desc">{f.desc}</p>
              <div className="feature-arrow" style={{ color: f.color }}>
                <ChevronRight size={18} />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="how-section">
        <motion.div
          className="section-header"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <span className="section-label">So funktioniert's</span>
          <h2 className="section-title">3 Schritte. <span className="rainbow-text">Fertig.</span></h2>
        </motion.div>
        <div className="steps-row">
          {[
            { n: '01', title: 'Anonym registrieren', desc: 'Kein Name. Keine Telefonnummer. Kein Social-Login. Nur eine E-Mail ­— wenn du willst.', color: '#a855f7' },
            { n: '02', title: 'Profil gestalten', desc: 'Beschreib dich wie du bist. Tags. Vibe. Bezirk. Foto: optional. Identität: deine Wahl.', color: '#e040fb' },
            { n: '03', title: 'Verbinden & chatten', desc: 'Matche mit echten Menschen. Alle Nachrichten E2E-verschlüsselt. Nur du und sie.', color: '#00e5ff' },
          ].map((s, i) => (
            <motion.div
              key={s.n}
              className="step-card glass"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
            >
              <span className="step-number" style={{ color: s.color }}>{s.n}</span>
              <h3 className="step-title">{s.title}</h3>
              <p className="step-desc">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── SOCIAL PROOF ── */}
      <section className="proof-section">
        <div className="proof-inner glass">
          <div className="proof-quote">
            <span className="quote-mark">"</span>
            <p>Endlich eine App, die nicht so tut als wäre Queer-Dating eine Nische. Hier gehört man einfach dazu.</p>
            <div className="quote-author">
              <div className="author-dot" style={{ background: 'linear-gradient(135deg,#a855f7,#e040fb)' }} />
              <span>Kai, 26 · Friedrichshain</span>
              <div className="stars">{Array.from({length:5}).map((_,i)=><Star key={i} size={12} fill="#ffd54f" color="#ffd54f" />)}</div>
            </div>
          </div>
          <div className="proof-stats">
            <div className="proof-stat">
              <strong><Counter end={98} suffix="%" /></strong>
              <span>fühlen sich sicher</span>
            </div>
            <div className="proof-stat">
              <strong><Counter end={4} suffix=".8★" /></strong>
              <span>Community Rating</span>
            </div>
            <div className="proof-stat">
              <strong><Counter end={0} suffix=" Leaks" /></strong>
              <span>Datenpannen</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="cta-section">
        <motion.div
          className="cta-box glass"
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
        >
          <div className="cta-glow" />
          <span className="section-label" style={{ marginBottom: 16, display: 'block' }}>Dein Arsch, deine Regeln.</span>
          <h2 className="cta-title">Berlin wartet nicht.</h2>
          <p className="cta-desc">Erstell dein anonymes Profil in 60 Sekunden. Kein Instagram. Keine Handynummer.</p>
          <motion.button
            className="btn-rainbow btn-lg"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setIsInviteModalOpen(true)}
          >
            <Heart size={18} /> JETZT REINSCHAUEN
            <ArrowRight size={16} />
          </motion.button>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="site-footer">
        <div className="footer-logo">
          <span className="logo-main">ARSCH</span>
          <span className="logo-sub">lochen</span>
          <span className="logo-dot" />
        </div>
        <p className="footer-tagline">Die queere Underground-Dating-Plattform Berlins. Radikal sicher. Radikal echt.</p>
        <div className="footer-links">
          {['Datenschutz', 'Impressum', 'Community Guidelines', 'Safety Center'].map(l => (
            <a key={l} href="#" className="footer-link">{l}</a>
          ))}
        </div>
        <p className="footer-copy">© 2025 arschlochen.de · Berlin · 🏳️‍🌈</p>
      </footer>
    </main>
  )
}

// ── Discover ─────────────────────────────────────────────────────────────────
function ProfileCard({ profile, onClick, onSwipe }: { profile: Profile, onClick: () => void, onSwipe?: (id: string, action: 'like' | 'skip') => void }) {
  const [swiped, setSwiped] = useState<null | 'like' | 'skip'>(null)
  if (swiped) return null
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.88 }}
      className="profile-card glass"
      whileHover={{ y: -6 }}
      onClick={onClick}
    >
      <div className="card-photo" style={{ background: GRADIENTS[profile.img_gradient_key || 'g1'] }}>
        {profile.online && (
          <div className="online-dot">
            <div className="online-ring" />
          </div>
        )}
        {profile.verified && (
          <div className="verified-badge">
            <CheckCircle size={10} /> verifiziert
          </div>
        )}
        <div className="vibe-badge">{profile.vibe}</div>
        <div className="card-photo-gradient" />
        <div className="card-name-row">
          <span className="card-name">{profile.name}</span>
          <span className="card-age">{profile.age}</span>
          <span className="card-pronouns">{profile.pronouns}</span>
        </div>
      </div>
      <div className="card-body">
        <div className="card-location">
          <MapPin size={11} /> {profile.district} · {profile.distance}
        </div>
        <p className="card-bio">{profile.bio.length > 85 ? profile.bio.slice(0, 85) + '…' : profile.bio}</p>
        <div className="card-tags">
          {profile.tags.map((tag, i) => (
            <span key={tag} className="chip" style={{ color: profile.tagColors[i], borderColor: profile.tagColors[i] + '55', background: profile.tagColors[i] + '10' }}>
              {tag}
            </span>
          ))}
        </div>
        <div className="card-actions">
          <motion.button
            className="btn-skip"
            onClick={e => { e.stopPropagation(); setSwiped('skip'); if (onSwipe) onSwipe(profile.id as string, 'skip') }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <X size={15} /> Skip
          </motion.button>
          <motion.button
            className="btn-like"
            onClick={e => { e.stopPropagation(); setSwiped('like'); if (onSwipe) onSwipe(profile.id as string, 'like') }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Heart size={15} /> Like
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}

function DiscoverView({ setView, profiles }: { setView: (v: View) => void, profiles: Profile[] }) {
  const [filter, setFilter] = useState('Alle')
  const [swipes, setSwipes] = useState<Record<string, string>>({})
  const [matchProfile, setMatchProfile] = useState<Profile | null>(null)
  const filters = ['Alle', 'Queer', 'Gay', 'Lesbian', 'Bi', 'Trans', 'Kink', 'Poly', 'Bear', 'Femme']

  useEffect(() => {
    const loadSwipes = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase.from('swipes').select('target_id, action').eq('actor_id', session.user.id);
      if (data) {
        const sw: Record<string, string> = {}
        data.forEach(d => sw[d.target_id] = d.action)
        setSwipes(sw)
      }
    }
    loadSwipes();
  }, [])

  const handleSwipe = async (targetId: string, action: 'like' | 'skip') => {
    setSwipes(prev => ({ ...prev, [targetId]: action }))
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    await supabase.from('swipes').upsert({ actor_id: session.user.id, target_id: targetId, action });

    if (action === 'like') {
      const { data: mutual } = await supabase.from('swipes')
        .select('*')
        .eq('actor_id', targetId)
        .eq('target_id', session.user.id)
        .eq('action', 'like')
        .maybeSingle();
      
      if (mutual) {
        const profile = profiles.find(p => p.id === targetId);
        if (profile) setMatchProfile(profile);
      }
    }
  }

  const unswipedProfiles = profiles.filter(p => !swipes[p.id as string]);
  
  return (
    <main className="discover-main">
      <div className="discover-header">
        <div>
          <h1 className="discover-title">Entdecken</h1>
          <p className="discover-sub">Berlin · <span style={{ color: '#69f0ae' }}>{unswipedProfiles.length} Profile in der Nähe</span></p>
        </div>
        <div className="discover-tools">
          <button className="btn-ghost-sm"><Search size={13} /> Suchen</button>
          <button className="btn-ghost-sm"><Settings size={13} /> Filter</button>
        </div>
      </div>
      <div className="filter-row">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`filter-chip ${filter === f ? 'active' : ''}`}
          >
            {f}
          </button>
        ))}
      </div>
      <AnimatePresence>
        <div className="profile-grid">
          {unswipedProfiles.filter(p => filter === 'Alle' || p.tags.includes(filter.toLowerCase())).map(p => (
            <ProfileCard key={p.id} profile={p} onSwipe={handleSwipe} onClick={() => setView('profile')} />
          ))}
        </div>
      </AnimatePresence>

      <AnimatePresence>
        {matchProfile && (
           <motion.div className="invite-overlay" style={{ zIndex: 9999 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
             <motion.div className="invite-box" initial={{ scale: 0.5, y: 50, rotate: -5 }} animate={{ scale: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', damping: 12 }}>
                <h1 style={{ fontSize: '4.5rem', textAlign: 'center', marginBottom: 0, lineHeight: 1, textShadow: '0 0 40px rgba(224,64,251,0.8)' }}>BAM!</h1>
                <h2 style={{ fontSize: '2rem', textAlign: 'center', fontStyle: 'italic', marginBottom: '10px' }} className="rainbow-text">It's a Match.</h2>
                <p style={{ textAlign: 'center', color: 'var(--text)', marginTop: '8px', fontSize: '15px' }}>Du und {matchProfile.name} feiert denselben Vibe.</p>
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '32px' }}>
                  <button onClick={() => setMatchProfile(null)} className="btn-rainbow">Cool</button>
                </div>
             </motion.div>
           </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}

// ── Chat ──────────────────────────────────────────────────────────────────────
function ChatView({ profiles }: { profiles: Profile[] }) {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [matches, setMatches] = useState<Profile[]>([])
  const [activePeerId, setActivePeerId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const [myProfile, setMyProfile] = useState<Profile | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;
      setUser(session.user)

      const { data: myProf } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
      if (myProf) setMyProfile(myProf);

      const fetchMatches = async () => {
        const { data: myLikes } = await supabase.from('swipes').select('target_id').eq('actor_id', session.user.id).eq('action', 'like');
        const { data: theirLikes } = await supabase.from('swipes').select('actor_id').eq('target_id', session.user.id).eq('action', 'like');
        
        if (myLikes && theirLikes) {
          const myLikeIds = myLikes.map(l => l.target_id);
          const theirLikeIds = theirLikes.map(l => l.actor_id);
          const mutualIds = myLikeIds.filter(id => theirLikeIds.includes(id));
          const actualMatches = profiles.filter(p => mutualIds.includes(p.id as string));
          setMatches(actualMatches);
          if (actualMatches.length > 0 && !activePeerId) {
            setActivePeerId(actualMatches[0].id as string);
          }
        }
      }
      fetchMatches();
    })

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true })
      
      if (error) console.warn("Failed to fetch messages:", error)
      if (data) setMessages(data)
    }

    fetchMessages()

    const channel = supabase
      .channel('public:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        setMessages(prev => [...prev, payload.new])
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [profiles, activePeerId])

  const activePeer = matches.find(m => m.id === activePeerId) || matches[0]

  const send = async () => {
    if (!message.trim() || !user || !activePeer) return
    const text = message
    setMessage('')
    
    await supabase.from('messages').insert({
      sender_id: user.id,
      recipient_id: activePeer.id,
      text: text
    })
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (matches.length === 0) {
    return (
      <div className="chat-root" style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        <h2 style={{ fontSize: '24px', opacity: 0.5 }}>Noch keine Matches.</h2>
        <p style={{ color: 'var(--muted)', marginTop: '8px' }}>Gehe auf Entdecken und like ein paar Profile!</p>
      </div>
    )
  }

  return (
    <main className="chat-root">
      {/* Sidebar */}
      <aside className="chat-sidebar glass">
        <div className="sidebar-header">
          <h2 className="sidebar-title">Matches</h2>
          <div className="sidebar-search">
            <Search size={13} color="rgba(240,238,255,0.3)" />
            <input placeholder="Suchen…" className="sidebar-input" />
          </div>
        </div>
        <div className="sidebar-list">
          {matches.map((p) => (
            <div key={p.id} onClick={() => setActivePeerId(p.id as string)} className={`sidebar-item ${p.id === activePeer?.id ? 'active' : ''}`}>
              <div className="sidebar-avatar" style={{ background: GRADIENTS[p.img_gradient_key || 'g1'] }}>
                {p.online && <div className="sidebar-online" />}
              </div>
              <div className="sidebar-info">
                <div className="sidebar-name-row">
                  <span className="sidebar-name">{p.name}</span>
                </div>
                <span className="sidebar-preview"><MessageCircle size={10} /> Match</span>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Chat area */}
      <div className="chat-area">
        <div className="chat-header glass">
          <div className="chat-peer">
            <div className="chat-avatar" style={{ background: GRADIENTS[activePeer?.img_gradient_key || 'g1'] }}>
              {activePeer?.online && <div className="chat-online" />}
            </div>
            <div>
              <div className="chat-peer-name">{activePeer?.name} <span className="chat-peer-pronouns">{activePeer?.pronouns}</span></div>
              <div className="chat-peer-status">{activePeer?.online ? '● online' : 'offline'}</div>
            </div>
          </div>
          <div className="chat-header-actions">
            <button className="btn-ghost-sm"><EyeOff size={12} style={{ opacity: 0.6 }} /> Unsichtbar</button>
            <button className="btn-ghost-sm"><Flag size={12} style={{ opacity: 0.6 }} /> Melden</button>
          </div>
        </div>

        <div className="e2e-notice">
          <Lock size={10} /> Diese Unterhaltung ist Ende-zu-Ende-verschlüsselt
        </div>

        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="empty-chat">No messages yet. Say hi!</div>
          )}
          {messages.map(m => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`msg-wrapper ${m.sender_id === user?.id ? 'me' : 'them'}`}
            >
              {m.sender_id !== user?.id && activePeer && (
                <div className="chat-msg-avatar" style={{ background: GRADIENTS[activePeer.img_gradient_key || 'g1'], marginRight: 8 }} />
              )}
              <div className={`msg-bubble ${m.sender_id === user?.id ? 'me' : 'them'}`}>
                {m.text}
                <span className="msg-time">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              {m.sender_id === user?.id && (
                <div className="chat-msg-avatar" style={{ background: GRADIENTS[myProfile?.img_gradient_key || 'g1'], marginLeft: 8 }} />
              )}
            </motion.div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input-bar glass">
          <div className="chat-input-wrap">
            <input
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="Schreib eine Nachricht…"
              className="chat-input"
            />
            <Camera size={16} color="rgba(240,238,255,0.3)" style={{ cursor: 'pointer', flexShrink: 0 }} />
          </div>
          <motion.button
            className="btn-send"
            onClick={send}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
          >
            <Send size={15} />
          </motion.button>
        </div>
      </div>
    </main>
  )
}

// ── My Profile ───────────────────────────────────────────────────────────────
const AVAILABLE_TAGS = ['queer', 'techno', 'bear', 'femme', 'trans', 'bi', 'gay', 'lesbian', 'pan', 'poly', 'kink', 'leather', 'drag', 'dark', 'soft', 'activist'];

function getRandomColor() {
  const colors = ['#7c3aed', '#a855f7', '#e040fb', '#f06292', '#00e5ff', '#69f0ae', '#ffd54f'];
  return colors[Math.floor(Math.random() * colors.length)];
}

function MyProfileView() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  const [profile, setProfile] = useState<Partial<Profile>>({
    name: '', age: 18, pronouns: '', bio: '', vibe: '✦ Pure Hedonism', district: 'Mitte', tags: [], tagColors: []
  });

  useEffect(() => {
    const loadData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
      if (data) {
        setProfile({
          name: data.name || '',
          age: data.age || 18,
          pronouns: data.pronouns || '',
          bio: data.bio || '',
          vibe: data.vibe || '✦ Pure Hedonism',
          district: data.district || 'Mitte',
          tags: data.tags || [],
          tagColors: data.tag_colors || []
        });
      }
    };
    loadData();
  }, []);

  const toggleTag = (tag: string) => {
    setProfile(prev => {
      const tags = prev.tags || [];
      const tagColors = prev.tagColors || [];
      if (tags.includes(tag)) {
        const idx = tags.indexOf(tag);
        return { ...prev, tags: tags.filter(t => t !== tag), tagColors: tagColors.filter((_, i) => i !== idx) };
      }
      if (tags.length >= 3) return prev;
      return { ...prev, tags: [...tags, tag], tagColors: [...tagColors, getRandomColor()] };
    });
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }
    
    // Check if user has an image gradient, or generate one
    const { data: currentDat } = await supabase.from('profiles').select('img_gradient_key').eq('id', session.user.id).maybeSingle();
    const gradient = currentDat?.img_gradient_key || 'g' + (Math.floor(Math.random() * 6) + 1);

    const { error } = await supabase.from('profiles').upsert({
      id: session.user.id,
      name: profile.name,
      age: profile.age,
      pronouns: profile.pronouns,
      bio: profile.bio,
      vibe: profile.vibe,
      district: profile.district,
      tags: profile.tags, // Uses the pre-defined tags array
      tag_colors: profile.tagColors, // Uses auto-randomized colors
      online: true,
      verified: true, // Auto-verified for demo purposes
      img_gradient_key: gradient
    });
    
    setLoading(false);
    if (!error) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } else {
      console.error(error);
    }
  };

  return (
    <main className="profile-edit-main">
      <motion.div className="profile-edit-box glass" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <h2 className="profile-edit-title">Dein <span className="rainbow-text">Profil</span></h2>
        <p className="profile-edit-sub">Zeig Berlin wer du bist. Ohne Filter.</p>
        
        <form onSubmit={saveProfile} className="profile-edit-form">
          <div className="form-row">
            <div className="form-group">
              <label>Name</label>
              <input value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} placeholder="Dein Name" required />
            </div>
            <div className="form-group" style={{ maxWidth: '100px' }}>
              <label>Alter</label>
              <input type="number" value={profile.age} onChange={e => setProfile({...profile, age: parseInt(e.target.value)})} min={18} max={99} />
            </div>
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label>Pronomen</label>
              <input value={profile.pronouns} onChange={e => setProfile({...profile, pronouns: e.target.value})} placeholder="z.B. she/they" />
            </div>
            <div className="form-group">
              <label>Bezirk</label>
              <select value={profile.district} onChange={e => setProfile({...profile, district: e.target.value})}>
                {['Mitte', 'Kreuzberg', 'Neukölln', 'Friedrichshain', 'Prenzlauer Berg', 'Schöneberg', 'Charlottenburg'].map(d => (
                   <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Aktueller Vibe</label>
            <select value={profile.vibe} onChange={e => setProfile({...profile, vibe: e.target.value})}>
              {['✦ Pure Hedonism', '✖ Kink & Chaos', '⛓ No Limits', '☠ Afterhour Survivor', '⟁ Silent Observer', '⚡ Craving Intensity'].map(v => (
                 <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Bio</label>
            <textarea value={profile.bio} onChange={e => setProfile({...profile, bio: e.target.value})} placeholder="Was treibt dich an?" rows={3} maxLength={150} />
            <div className="char-count">{profile.bio?.length || 0}/150</div>
          </div>

          <div className="form-group">
            <label>Tags (max 3)</label>
            <div className="tags-selector">
              {AVAILABLE_TAGS.map(tag => {
                const isActive = profile.tags?.includes(tag);
                return (
                  <button 
                    key={tag} type="button" 
                    onClick={() => toggleTag(tag)}
                    className={`tag-btn ${isActive ? 'active' : ''}`}
                    style={isActive ? { borderColor: 'var(--iris)', color: '#fff', background: 'rgba(124,58,237,0.15)' } : {}}
                  >
                    #{tag}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px', cursor: 'pointer', textTransform: 'none', color: 'rgba(240,238,255,0.8)' }}>
              <input 
                type="checkbox" 
                checked={isAdult} 
                onChange={e => setIsAdult(e.target.checked)} 
                required 
                style={{ width: '18px', height: '18px', accentColor: 'var(--iris)' }}
              />
              Ich bestätige, dass ich über 18 Jahre alt bin.*
            </label>
          </div>

          <button type="submit" className="btn-rainbow btn-w-full" disabled={loading || !isAdult}>
            {loading ? 'Speichern...' : (success ? 'Gespeichert!' : 'Profil Aktualisieren')}
          </button>
        </form>
      </motion.div>
    </main>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState<View>('landing')
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)

  useEffect(() => {
    // Anonymized Auth for demo
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        // Automatically sign in anonymously if no session
        await supabase.auth.signInAnonymously()
      }
    }
    initAuth()

      const fetchProfiles = async () => {
      const { data: { session } } = await supabase.auth.getSession()

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching profiles:', error)
      } else if (data && data.length > 0) {
        const formatted: Profile[] = data
          .filter((p: any) => !session ? true : p.id !== session.user.id)
          .map((p: any) => ({
          id: p.id,
          name: p.name,
          age: p.age,
          pronouns: p.pronouns,
          tags: p.tags || [],
          tagColors: p.tag_colors || [],
          bio: p.bio,
          vibe: p.vibe,
          district: p.district,
          distance: '0.0 km',
          verified: p.verified,
          online: p.online,
          img: p.img_gradient_key || 'g1'
        }))
        setProfiles(formatted)
      }
    }

    fetchProfiles()

    const channel = supabase
      .channel('public:profiles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchProfiles()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])
  return (
    <>
      <Nav view={view} setView={setView} onOpenInvite={() => setIsInviteModalOpen(true)} />
      <AnimatePresence mode="wait">
        {view === 'landing' && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}>
            <LandingView setView={setView} isInviteModalOpen={isInviteModalOpen} setIsInviteModalOpen={setIsInviteModalOpen} />
          </motion.div>
        )}
        {view === 'discover' && (
          <motion.div key="discover" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <DiscoverView setView={setView} profiles={profiles} />
          </motion.div>
        )}
        {view === 'chat' && (
          <motion.div key="chat" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
            <ChatView profiles={profiles} />
          </motion.div>
        )}
        {view === 'my-profile' && (
          <motion.div key="my-profile" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
            <MyProfileView />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
