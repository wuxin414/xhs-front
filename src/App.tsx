import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import NoteDetail from './pages/NoteDetail'
import PublishNote from './pages/PublishNote'
import Profile from './pages/Profile'
import Messages from './pages/Messages'
import Search from './pages/Search'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/note/:id" element={<NoteDetail />} />
        <Route path="/publish" element={<PublishNote />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/search" element={<Search />} />
      </Route>
    </Routes>
  )
}

export default App
