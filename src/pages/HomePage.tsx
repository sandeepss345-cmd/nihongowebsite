import { useEffect, useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import ThemeToggle from '../components/ThemeToggle'
import IllustratedIcon from '../components/IllustratedIcon'

gsap.registerPlugin(ScrollTrigger)

const JAPAN_SECTIONS = [
  {
    id: 'tokyo',
    tag: '東京 · Tokyo',
    title: 'Neon Nights of Tokyo',
    body: "The world's largest city pulses with electric energy. Shibuya crossings, Shinjuku izakayas, and Akihabara's electric glow — Tokyo is a language learner's paradise.",
    iconName: 'torii',
    gradient: 'linear-gradient(to top, rgba(13,10,24,0.95) 0%, rgba(26,14,46,0.7) 40%, transparent 100%)',
    accent: '#ff6b9d',
    textLight: true,
    facts: ['13.96M population', 'Most Michelin stars', '200+ neighborhoods', '47 train lines'],
    image: '/assets/tokyo.jpg',
  },
  {
    id: 'fuji',
    tag: '富士山 · Mt. Fuji',
    title: 'The Sacred Peak',
    body: "Standing at 3,776 meters, Fuji-san has inspired poets, painters, and pilgrims for centuries. In Japanese, 富 means wealth, 士 means samurai, 山 means mountain.",
    iconLucide: 'MountainSnow',
    gradient: 'linear-gradient(to top, rgba(30,20,10,0.95) 0%, rgba(50,30,20,0.7) 40%, transparent 100%)',
    accent: '#ffa860',
    textLight: true,
    facts: ['3,776m tall', 'Active stratovolcano', '300,000 climbers/year', 'UNESCO Site'],
    image: '/assets/fuji.jpg',
  },
  {
    id: 'sakura',
    tag: '桜 · Sakura',
    title: 'The Way of Sakura',
    body: 'The ephemeral beauty of cherry blossoms defines the Japanese spirit. For two weeks every spring, the country turns pink in celebration of life, impermanence, and breathtaking natural poetry.',
    iconName: 'sakura',
    gradient: 'linear-gradient(to top, rgba(30,10,20,0.95) 0%, rgba(50,20,30,0.7) 40%, transparent 100%)',
    accent: '#ff9ecc',
    textLight: true,
    facts: ['Hanami viewing', 'Someiyoshino variety', 'Blooms in April', 'Symbol of renewal'],
    image: '/assets/sakura.jpg',
  },
  {
    id: 'history',
    tag: '歴史 · History',
    title: '2,600 Years of Civilization',
    body: "From the legendary Emperor Jimmu in 660 BCE to the Samurai era and modern Japan's rise — history shaped every grammar pattern, every honorific, every word you will learn.",
    iconName: 'sword',
    gradient: 'linear-gradient(to top, rgba(10,5,5,0.95) 0%, rgba(20,5,5,0.7) 40%, transparent 100%)',
    accent: '#ff4444',
    textLight: true,
    facts: ['Jōmon: 14,000 BCE', 'Samurai: 1185–1868', 'Meiji: 1868', 'Shogun era'],
    image: '/assets/history.png',
  },
]

interface Props {
  isDark: boolean
  onThemeToggle: () => void
  onStart: () => void
}

export default function HomePage({ isDark, onThemeToggle, onStart }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef })
  const heroOp = useTransform(scrollYProgress, [0, 0.6], [1, 0])

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.js-reveal').forEach((el, i) => {
        gsap.fromTo(el, { y: 70, opacity: 0 }, {
          y: 0, opacity: 1, duration: 1.1, ease: 'power3.out',
          delay: (i % 4) * 0.12,
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            toggleActions: 'play none none reset',
          },
        })
      })
      gsap.utils.toArray<HTMLElement>('.js-parallax').forEach(el => {
        gsap.to(el, {
          yPercent: -30, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1.5 },
        })
      })
    }, rootRef)
    return () => { ctx.revert(); ScrollTrigger.getAll().forEach(t => t.kill()) }
  }, [])

  return (
    <motion.div
      ref={rootRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.6 }}
      style={{ background: 'var(--bg-base)', overflowX: 'hidden' }}
    >
      {/* ── HERO ── */}
      <section ref={heroRef} style={s.hero}>

        {/* Top bar */}
        <div style={s.topBar}>
          <div style={s.logoMini}>日本語パートナー</div>
          <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
        </div>

        <motion.div style={{ ...s.heroContent, opacity: heroOp }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            style={s.heroInner}
          >
            {/* Eyebrow */}
            <div style={s.eyebrow}>
              <span style={s.eyebrowLine} />
              <span style={s.eyebrowText}>始めましょう · Begin the Journey</span>
              <span style={s.eyebrowLine} />
            </div>

            {/* Title */}
            <h1 style={s.heroTitle}>
              <span style={{ ...s.titleLine1, color: 'var(--text-main)', textAlign: 'center' }}>Nihon</span>
              <span style={{ ...s.titleLine2, color: 'var(--sakura)', textAlign: 'center' }}>Partner</span>
            </h1>

            {/* Quote */}
            <p style={s.heroQuote}>
              "They say learning a language keeps your brain healthy...<br />
              and a healthy brain makes you look extra cute today."
            </p>

            {/* CTA */}
            <button
              onClick={onStart}
              className="btn-sweep"
              style={{ flexDirection: 'column', gap: '4px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>START LEARNING</span>
                <motion.span
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >→</motion.span>
              </div>
              <span style={{ fontSize: '0.95rem', opacity: 0.8, letterSpacing: '2px', fontWeight: 400 }}>学習を開始</span>
            </button>

            {/* Scroll hint */}
            <div style={s.scrollHint}>
              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={s.scrollDot}
              />
              <span style={s.scrollText}>Scroll to explore Japan</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Floating kanji */}
        <div style={s.floatingKanjiWrap}>
          {['語', '山', '花', '心', '道'].map((k, i) => (
            <motion.div
              key={k}
              style={s.floatKanji}
              animate={{ y: [0, -16, 0], opacity: [0.05, 0.12, 0.05] }}
              transition={{ duration: 3 + i * 0.9, repeat: Infinity, delay: i * 0.8 }}
            >{k}</motion.div>
          ))}
        </div>

        {/* Vertical accent line */}
        <div style={s.vertLine} />
      </section>
      {/* ── CONTENTS ── */}
      <section style={{ 
        minHeight: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg-base)', position: 'relative', overflow: 'hidden'
      }}>
        {/* Subtle background nodes */}
        <div style={{ position: 'absolute', top: '10%', left: '5%', width: '300px', height: '300px', background: 'var(--sakura)', opacity: 0.05, filter: 'blur(100px)', borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '5%', width: '400px', height: '400px', background: 'var(--gold)', opacity: 0.03, filter: 'blur(120px)', borderRadius: '50%' }} />

        <div style={{ maxWidth: '1400px', margin: '0 auto', width: '100%', padding: '4rem 2rem', zIndex: 2 }}>
          <div className="js-reveal" style={{ textAlign: 'center', marginBottom: '5rem' }}>
            <h2 style={{ fontFamily: 'Inter, sans-serif', fontSize: '3rem', fontWeight: 300, color: 'var(--text-main)', marginBottom: '1rem' }}>
              Curriculum Contents
            </h2>
            <div style={{ width: '60px', height: '2px', background: 'var(--sakura)', margin: '0 auto' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '2rem' }}>
            {[
              { title: 'Vocabulary', jp: '語彙', desc: 'Master strictly relevant vocabulary via active recall.', icon: 'vocab' },
              { title: 'Kanji', jp: '漢字', desc: 'Learn radicals and intuitive meanings in full 3D interactive views.', icon: 'kanji' },
              { title: 'Writing', jp: '作文', desc: 'Hone syntax naturally with smart progressive context bridging.', icon: 'pen' },
              { title: 'Listening', jp: '聴解', desc: 'Sync native audio pacing inside immersive 3D spheres.', icon: 'listening' },
              { title: 'Textbook Upload', jp: '教科書', desc: 'Upload your own Japanese texts and parse out new content.', icon: 'textbook' }
            ].map((f, i) => (
              <motion.div key={i} className="js-reveal" whileHover={{ y: -8, scale: 1.02 }} style={{
                background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(20,10,15,0.02)', 
                border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.06)',
                borderRadius: '24px', padding: '2.5rem 1.5rem', textAlign: 'center',
                boxShadow: isDark ? '0 20px 40px rgba(0,0,0,0.4)' : '0 10px 30px rgba(0,0,0,0.05)', 
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                  <IllustratedIcon name={f.icon as any} size={48} glow animate="float" />
                </div>
                <div style={{ fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.8rem', color: 'var(--sakura)', marginBottom: '0.5rem', letterSpacing: '4px' }}>{f.jp}</div>
                <h3 style={{ fontFamily: 'Inter, sans-serif', fontSize: '1.8rem', color: 'var(--text-main)', marginBottom: '1rem' }}>{f.title}</h3>
                <p style={{ fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.9rem', color: 'var(--text-mid)', lineHeight: 1.6 }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── JAPAN SECTIONS ── */}
      {JAPAN_SECTIONS.map((sec) => (
        <section key={sec.id} style={{ 
          ...s.japanSection, 
          background: sec.gradient,
        }}>
          {sec.image && (
            <motion.div 
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: false, amount: 0.45 }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
              style={{
                position: 'absolute', inset: 0, zIndex: 0,
                backgroundImage: `url(${sec.image})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed',
              }}
            />
          )}
          {sec.image && (
            <div style={{ position: 'absolute', inset: 0, zIndex: 1, background: sec.gradient, opacity: 0.85 }} />
          )}
          <div style={{ ...s.sectionInner, position: 'relative', zIndex: 2 }}>
            <div style={s.sectionText}>
              <div className="js-reveal" style={{ ...s.sectionTag, color: sec.accent }}>{sec.tag}</div>
              <h2 className="js-reveal" style={{ ...s.sectionTitle, color: 'white' }}>
                <span style={{ display: 'block', marginBottom: '0.6rem' }}>
                  {sec.iconName ? (
                    <IllustratedIcon name={sec.iconName as any} size={48} glow animate="float" />
                  ) : (
                    <IllustratedIcon lucide={sec.iconLucide as any} size={48} glow animate="float" />
                  )}
                </span>
                {sec.title}
              </h2>
              <p className="js-reveal" style={{ ...s.sectionBody, color: 'rgba(255,255,255,0.85)' }}>
                {sec.body}
              </p>
              <div className="js-reveal" style={s.factsGrid}>
                {sec.facts.map(f => (
                  <div key={f} style={{ ...s.factChip, borderColor: sec.accent + '40', color: sec.accent }}>{f}</div>
                ))}
              </div>
            </div>

            <div className="js-parallax" style={s.sectionKanji}>
              <div style={{ ...s.bigKanji, color: sec.accent, opacity: 0.08, display: 'inline-flex' }}>
                {sec.iconName ? (
                  <IllustratedIcon name={sec.iconName as any} size={160} />
                ) : (
                  <IllustratedIcon lucide={sec.iconLucide as any} size={160} />
                )}
              </div>
            </div>
          </div>
          <div style={s.sectionDivider} />
        </section>
      ))}



      {/* ── FOOTER ── */}
      <footer style={s.footer}>
        <div style={s.footerKanji}>日本語パートナー</div>
        <div style={s.footerSub}>NIHON PARTNER · Premium Japanese Learning · © 2025</div>
      </footer>
    </motion.div>
  )
}

const s: Record<string, React.CSSProperties> = {
  hero: {
    minHeight: '100vh', position: 'relative', overflow: 'hidden',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg-base)',
  },
  topBar: {
    position: 'absolute', top: '1.5rem', left: 0, right: 0,
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '0 2rem', zIndex: 10,
  },
  logoMini: {
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.9rem', fontWeight: 300,
    color: 'var(--text-light)', letterSpacing: '2px',
  },
  heroContent: { position: 'relative', zIndex: 2, width: '100%', padding: '0 2rem', textAlign: 'center' },
  heroInner: { maxWidth: '750px', margin: '0 auto' },
  eyebrow: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '2.2rem' },
  eyebrowLine: { flex: 1, maxWidth: '80px', height: '1px', background: 'var(--sakura)' },
  eyebrowText: { fontSize: '0.68rem', letterSpacing: '4px', color: 'var(--sakura)', fontFamily: 'JetBrains Mono, monospace', textTransform: 'uppercase' as const },
  heroTitle: { fontFamily: 'Inter, sans-serif', fontWeight: 300, lineHeight: 1, marginBottom: '2rem' },
  titleLine1: { display: 'block', fontSize: 'clamp(4rem, 15vw, 9rem)', letterSpacing: '-2px', textAlign: 'center' },
  titleLine2: { display: 'block', fontSize: 'clamp(4rem, 15vw, 9rem)', fontStyle: 'italic', letterSpacing: '-2px', textAlign: 'center' },
  heroQuote: {
    fontSize: '1rem', color: 'var(--text-mid)', lineHeight: 2, marginBottom: '2.5rem',
    fontWeight: 300, fontStyle: 'italic', maxWidth: '520px', margin: '0 auto 2.5rem',
  },
  ctaBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '0.9rem',
    padding: '1.2rem 3.5rem',
    background: 'linear-gradient(135deg, var(--sakura-dark), var(--sakura))', color: 'white',
    border: 'none', borderRadius: '60px', cursor: 'pointer',
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '1.1rem', fontWeight: 600,
    boxShadow: '0 8px 32px rgba(255,92,138,0.4)', marginBottom: '2rem', letterSpacing: '0.5px',
    transition: 'box-shadow 0.3s ease',
  },
  scrollHint: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' },
  scrollDot: { width: '7px', height: '7px', borderRadius: '50%', background: 'var(--sakura)', boxShadow: '0 0 10px var(--sakura-glow)' },
  scrollText: { fontSize: '0.62rem', letterSpacing: '3px', color: 'var(--text-light)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace' },
  floatingKanjiWrap: { position: 'absolute', right: '5%', top: '12%', display: 'flex', flexDirection: 'column', gap: '2.5rem', zIndex: 1, pointerEvents: 'none' },
  floatKanji: { fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '5rem', fontWeight: 200, color: 'var(--sakura)', opacity: 0.06 },
  vertLine: { position: 'absolute', left: '7%', top: '8%', bottom: '8%', width: '1px', background: 'linear-gradient(to bottom, transparent, var(--sakura), transparent)', opacity: 0.35 },

  japanSection: { minHeight: '100vh', display: 'flex', alignItems: 'center', padding: '9rem 2rem', position: 'relative', overflow: 'hidden', transition: 'background 0.6s' },
  sectionInner: { maxWidth: '1100px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4rem', flexWrap: 'wrap' },
  sectionText: { flex: 1, minWidth: '280px', position: 'relative', zIndex: 2 },
  sectionTag: { fontSize: '0.68rem', letterSpacing: '4px', textTransform: 'uppercase' as const, marginBottom: '1rem', fontFamily: 'JetBrains Mono, monospace' },
  sectionTitle: { fontFamily: 'Inter, sans-serif', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 300, lineHeight: 1.2, marginBottom: '1.6rem' },
  sectionBody: { fontSize: '1rem', lineHeight: 2, marginBottom: '2rem', fontWeight: 300, maxWidth: '500px' },
  factsGrid: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  factChip: { fontSize: '0.65rem', padding: '4px 12px', borderRadius: '20px', border: '1px solid', fontFamily: 'JetBrains Mono, monospace', background: 'rgba(0,0,0,0.5)' },
  sectionKanji: { fontSize: '14rem', userSelect: 'none', pointerEvents: 'none' },
  bigKanji: { fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontWeight: 900, lineHeight: 1 },
  sectionDivider: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '1px', background: 'rgba(255,255,255,0.04)' },

  levelsCta: { padding: '10rem 2rem', position: 'relative', overflow: 'hidden', background: 'var(--ink)', textAlign: 'center' },
  levelsInner: { position: 'relative', zIndex: 2, maxWidth: '720px', margin: '0 auto' },
  levelsTag: { fontSize: '0.68rem', letterSpacing: '4px', color: 'var(--sakura)', textTransform: 'uppercase' as const, marginBottom: '1rem', fontFamily: 'JetBrains Mono, monospace' },
  levelsTitle: { fontFamily: 'Inter, sans-serif', fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 300, color: 'var(--bg-card)', marginBottom: '3rem', lineHeight: 1.15 },
  levelGrid: { display: 'flex', gap: '1.5rem', justifyContent: 'center', marginBottom: '3rem', flexWrap: 'wrap' },
  levelCard: { background: 'rgba(255,255,255,0.04)', border: '1px solid', borderRadius: '20px', padding: '2.2rem', minWidth: '230px', textAlign: 'left', backdropFilter: 'blur(12px)', cursor: 'pointer' },
  levelN: { fontFamily: 'Inter, sans-serif', fontSize: '2.4rem', fontWeight: 900, marginBottom: '6px' },
  levelJP: { fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', marginBottom: '0.5rem' },
  levelEn: { fontFamily: 'Inter, sans-serif', fontSize: '1.4rem', fontWeight: 600, color: 'rgba(255,255,255,0.85)', marginBottom: '0.5rem' },
  levelDesc: { fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)', lineHeight: 1.6, fontFamily: 'JetBrains Mono, monospace' },
  ctaBtnDark: {
    display: 'inline-flex', alignItems: 'center', gap: '0.9rem',
    padding: '1.2rem 3.5rem', background: 'linear-gradient(135deg, var(--sakura), #ff8ea5)', color: 'white',
    border: 'none', borderRadius: '60px', cursor: 'pointer',
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '1.1rem', fontWeight: 600,
    boxShadow: '0 8px 32px rgba(255,92,138,0.4)',
    transition: 'box-shadow 0.3s ease',
  },
  footer: { padding: '3rem 2rem', background: 'var(--ink)', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.04)' },
  footerKanji: { fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '1.5rem', color: 'rgba(255,255,255,0.08)', marginBottom: '0.5rem' },
  footerSub: { fontSize: '0.62rem', color: 'rgba(255,255,255,0.18)', letterSpacing: '3px', fontFamily: 'JetBrains Mono, monospace' },
}
