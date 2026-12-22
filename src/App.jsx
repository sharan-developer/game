import { useContext, useState } from 'react'
import { ThemeContext } from './ThemeContext'

function Equalizer() {
  return <div className="bars" aria-hidden="true">
    {[24,42,32,60,86,58,40,68,94,72,48,64].map((height, i) =>
      <i key={i} style={{ height: height + '%', animationDelay: -i * .23 + 's' }} />
    )}
  </div>
}

export default function App() {
  const { theme, setTheme } = useContext(ThemeContext)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  return (
    <main className={theme + (paused ? ' paused' : '')}>
      <header>
        <h1>Current theme: {theme}</h1>
        <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>Change Theme</button>
      </header>
      <div className="lights" aria-hidden="true">
        {['#00edff','#ff36ce','#915aff','#00edff','#ff36ce'].map((color,i) =>
          <i key={i} style={{background: color, animationDelay: -i * .73 + 's'}} />
        )}
      </div>
      <div className="floor" />
      <section aria-label="Cat disco">
        <Equalizer />
        <div className="disc">
          <div className="dance"><img className="base-face" src="/face-old.png" alt="Dancing kitten with a human face" /><img className="person-face" src="/person-face.png" alt="" /></div>
        </div>
        <Equalizer />
      </section>
      <button className="control" onClick={() => setPaused(!paused)}>
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
        {paused ? 'Play lights' : 'Pause lights'}
      </button>
    </main>
  )
}

