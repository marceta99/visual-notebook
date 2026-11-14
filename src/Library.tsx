import { Link } from 'react-router-dom'
import { boards } from './boards'

export default function Library() {
  const list = Object.values(boards).sort((a, b) => a.area.localeCompare(b.area) || a.title.localeCompare(b.title))
  return (
    <main className="library">
      <h1>Learning Library</h1>
      {list.length === 0 && <p>No boards yet. Ask the agent to create one.</p>}
      <div className="cards">
        {list.map((b) => (
          <Link key={b.slug} to={`/${b.slug}`} className="card">
            <span className="tag">{b.area}</span>
            <h2>{b.title}</h2>
            <p>{b.description}</p>
            <small>
              /{b.slug} · {b.scenes.length} scene{b.scenes.length === 1 ? '' : 's'}
            </small>
          </Link>
        ))}
      </div>
    </main>
  )
}
