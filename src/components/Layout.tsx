import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import BottomBar from './BottomBar'

export default function Layout() {
  return (
    <div className="app-container">
      <Navbar />
      <div className="page-content">
        <Outlet />
      </div>
      <BottomBar />
    </div>
  )
}
