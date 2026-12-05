import { createRoot } from 'react-dom/client'
import { useState } from 'react'
function App() {
  const [started, start] = useState(false)
  return <main><h1>Night Shift</h1>{started ? <section><h2>Career dashboard</h2><p>Intern · $1,000 · Reputation 0 · 0 completed jobs</p><button onClick={() => start(false)}>Main menu</button></section> : <button onClick={() => start(true)}>New Game</button>}</main>
}
createRoot(document.getElementById('root')!).render(<App />)
