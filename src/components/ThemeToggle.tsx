import { motion } from 'framer-motion'

interface Props { isDark: boolean; onToggle: () => void }

export default function ThemeToggle({ isDark, onToggle }: Props) {
  return (
    <motion.button
      whileHover={{ scale: 1.1, rotate: 15 }}
      whileTap={{ scale: 0.9 }}
      onClick={onToggle}
      style={{
        background: isDark ? 'rgba(255,200,0,0.08)' : 'rgba(212,112,138,0.08)',
        border: `1px solid ${isDark ? 'rgba(255,200,0,0.2)' : 'rgba(212,112,138,0.2)'}`,
        borderRadius: '50%',
        width: '40px',
        height: '40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        fontSize: '1.1rem',
        boxShadow: isDark ? '0 0 15px rgba(255,200,0,0.15)' : '0 0 15px rgba(212,112,138,0.15)',
        transition: 'all 0.3s',
      }}
      aria-label={isDark ? 'Switch to day mode' : 'Switch to night mode'}
    >
      {isDark ? '🌸' : '🌙'}
    </motion.button>
  )
}
