import { motion, AnimatePresence } from 'framer-motion'

interface Props { isDark: boolean; onToggle: () => void }

export default function ThemeToggle({ isDark, onToggle }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
      <motion.button
        onClick={onToggle}
        initial={false}
        animate={{
          background: isDark ? 'rgba(20, 25, 45, 0.8)' : 'rgba(135, 206, 235, 0.4)',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.6)',
        }}
        style={{
          width: '74px', height: '36px', borderRadius: '18px',
          display: 'flex', alignItems: 'center', padding: '4px',
          cursor: 'pointer',
          border: '1px solid',
          justifyContent: isDark ? 'flex-end' : 'flex-start',
          backdropFilter: 'blur(12px)',
          boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.15), 0 4px 15px rgba(0,0,0,0.1)',
          position: 'relative', overflow: 'hidden'
        }}
        aria-label={isDark ? 'Switch to day mode' : 'Switch to night mode'}
      >
        {/* Track Background Illustrations */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}>
          <AnimatePresence initial={false}>
            {isDark ? (
              <motion.div key="stars" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', paddingLeft: '8px', fontSize: '10px' }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="rgba(255,220,130,0.9)" xmlns="http://www.w3.org/2000/svg"><path d="M12 2l2.09 6.26L20.18 10l-6.09 1.74L12 18l-2.09-6.26L3.82 10l6.09-1.74L12 2z"/></svg>
              </motion.div>
            ) : (
              <motion.div key="clouds" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '6px', fontSize: '12px' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(255,255,255,0.7)" xmlns="http://www.w3.org/2000/svg"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <motion.div
          layout
          transition={{ type: "spring", stiffness: 700, damping: 30 }}
          style={{
            width: '26px', height: '26px', borderRadius: '50%',
            background: isDark ? 'linear-gradient(145deg, #e2e8f0, #718096)' : 'linear-gradient(145deg, #ffea70, #ffb000)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            position: 'relative', zIndex: 1
          }}
        >
          {isDark ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1a202c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#975a16" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5"></circle>
              <line x1="12" y1="1" x2="12" y2="3"></line>
              <line x1="12" y1="21" x2="12" y2="23"></line>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
              <line x1="1" y1="12" x2="3" y2="12"></line>
              <line x1="21" y1="12" x2="23" y2="12"></line>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
          )}
        </motion.div>
      </motion.button>
      <span style={{ fontSize: '0.65rem', fontFamily: 'Inter, sans-serif', fontWeight: 700, letterSpacing: '1px', color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)', textTransform: 'uppercase' }}>
        {isDark ? 'NIGHT' : 'DAY'}
      </span>
    </div>
  )
}
