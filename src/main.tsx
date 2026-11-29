import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import 'tldraw/tldraw.css'
import './styles.css'
import BoardPage from './BoardPage'
import Library from './Library'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Library />} />
      <Route path="/:project" element={<BoardPage />} />
      <Route path="/:project/:feature" element={<BoardPage />} />
    </Routes>
  </BrowserRouter>,
)
