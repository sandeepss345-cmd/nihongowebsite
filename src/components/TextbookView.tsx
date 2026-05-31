import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import IllustratedIcon from './IllustratedIcon'
import FloatingLines from './FloatingLines'

// Module-level cache — survives tab switches (component unmount/remount)
const pdfCache: Record<string, string> = {}

interface Props { level: string }

export default function TextbookView({ level }: Props) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(() => pdfCache[level] ?? null)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Persist URL to cache whenever it changes
  useEffect(() => {
    if (pdfUrl) {
      pdfCache[level] = pdfUrl
    } else {
      delete pdfCache[level]
    }
  }, [pdfUrl, level])

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)

    // Try upload to backend
    try {
      const form = new FormData()
      form.append('pdf', file)
      form.append('level', level)
      const res = await fetch('/api/pdf/upload', { method: 'POST', body: form })
      if (res.ok) {
        setPdfUrl(`/api/pdf/${level}`)
      } else {
        // Fallback to local blob URL
        setPdfUrl(URL.createObjectURL(file))
      }
    } catch {
      // Fallback to local blob URL
      setPdfUrl(URL.createObjectURL(file))
    }
    setUploading(false)
  }

  // Try loading existing PDF from backend (only if not already cached)
  useEffect(() => {
    if (!pdfUrl) {
      fetch(`/api/pdf/${level}`, { method: 'HEAD' })
        .then(r => { if (r.ok) setPdfUrl(`/api/pdf/${level}`) })
        .catch(() => {})
    }
  }, [level])

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div style={s.title}>教科書 · Textbook</div>
        <div style={s.subtitle}>Upload your Minna no Nihongo PDF</div>
      </div>

      {!pdfUrl ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={s.uploadArea}
        >
          {/* Animated SVG background */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: '20px', overflow: 'hidden', zIndex: 0, opacity: 0.2, pointerEvents: 'none' }}>
            <FloatingLines 
              enabledWaves={["top","middle","bottom"]}
              lineCount={5}
              lineDistance={5}
              bendRadius={5}
              bendStrength={-0.5}
              interactive={true}
              parallax={true}
            />
          </div>

          <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={s.uploadIcon}><IllustratedIcon name="book" lucide="BookOpen" size={48} /></div>
          <h3 style={s.uploadTitle}>Upload Your Textbook</h3>
          <p style={s.uploadDesc}>
            Upload your Minna no Nihongo {level.toUpperCase()} textbook PDF to reference while learning.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            onChange={handleUpload}
            style={{ display: 'none' }}
          />
          <motion.button
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => fileRef.current?.click()}
            className="btn-sweep"
            disabled={uploading}
            style={{ flexDirection: 'column', gap: '4px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>{uploading ? 'UPLOADING...' : <><IllustratedIcon lucide="Upload" size={14} /> CHOOSE PDF FILE</>}</span>
            </div>
            <span style={{ fontSize: '0.85rem', opacity: 0.8, letterSpacing: '2px', fontWeight: 400 }}>ファイルを選択</span>
          </motion.button>
            <p style={s.uploadNote}>Your file stays local and private.</p>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={s.pdfWrap}
        >
          <div style={s.pdfToolbar}>
            <span style={{ ...s.pdfLabel, display: 'inline-flex', alignItems: 'center', gap: '6px' }}><IllustratedIcon name="book" lucide="BookOpen" size={16} /> {level.toUpperCase()} Textbook</span>
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={() => { setPdfUrl(null) }}
              className="btn-sweep-sm"
              style={{ flexDirection: 'column', gap: '2px', padding: '0.4rem 1rem' }}
            >
              <span>CHANGE PDF</span>
              <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>PDFを変更</span>
            </motion.button>
          </div>
          <iframe
            src={pdfUrl}
            style={s.pdfFrame}
            title="Textbook PDF"
          />
        </motion.div>
      )}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  header: {},
  title: { fontFamily: 'Inter, sans-serif', fontSize: '1.3rem', fontWeight: 600, color: 'var(--text-main)' },
  subtitle: { fontSize: '0.78rem', color: 'var(--text-light)', marginTop: '0.25rem' },
  uploadArea: {
    background: 'var(--bg-card)', border: '2px dashed var(--border)',
    borderRadius: '20px', padding: '3.5rem 2rem', textAlign: 'center',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem',
    position: 'relative', overflow: 'hidden',
  },
  uploadIcon: { fontSize: '4rem' },
  uploadTitle: {
    fontFamily: 'Inter, sans-serif', fontSize: '1.5rem',
    fontWeight: 600, color: 'var(--text-main)',
  },
  uploadDesc: {
    fontSize: '0.9rem', color: 'var(--text-mid)', lineHeight: 1.7, maxWidth: '400px',
  },
  uploadBtn: {
    background: 'var(--ink)', color: 'var(--bg-card)', border: 'none',
    padding: '12px 28px', borderRadius: '40px', cursor: 'pointer',
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.95rem', fontWeight: 500,
    boxShadow: '0 6px 25px rgba(26,14,6,0.2)',
  },
  uploadNote: {
    fontSize: '0.68rem', color: 'var(--text-light)',
    fontFamily: 'JetBrains Mono, monospace',
  },
  pdfWrap: {
    flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem',
  },
  pdfToolbar: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '0.5rem 1rem', background: 'var(--bg-card)',
    borderRadius: '12px', border: '1px solid var(--border)',
  },
  pdfLabel: {
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.85rem',
    color: 'var(--text-main)', fontWeight: 500,
  },
  changeBtn: {
    background: 'var(--sakura-pale)', border: '1px solid var(--border-sakura)',
    color: 'var(--sakura-dark)', padding: '5px 14px', borderRadius: '20px',
    cursor: 'pointer', fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.78rem',
  },
  pdfFrame: {
    width: '100%', height: 'calc(100vh - 200px)', border: '1px solid var(--border)',
    borderRadius: '16px', background: 'white',
  },
}
