import { Link } from 'react-router-dom'
import { featuresOf, projects } from './boards'

export default function Library() {
  const list = projects().sort((a, b) => a.title.localeCompare(b.title))
  return (
    <main className="library">
      <h1>Projects</h1>
      {list.length === 0 && <p>No projects yet. Ask the agent to create one.</p>}
      <div className="cards">
        {list.map((b) => {
          const n = featuresOf(b.key).length
          return (
            <Link key={b.key} to={`/${b.key}`} className="card">
              <h2>{b.title}</h2>
              <p>{b.description}</p>
              <small>
                /{b.key} · {n} feature{n === 1 ? '' : 's'}
              </small>
            </Link>
          )
        })}
      </div>
    </main>
  )
}
