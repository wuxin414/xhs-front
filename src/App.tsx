import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import NoteDetail from './pages/NoteDetail'
import PublishNote from './pages/PublishNote'
import Profile from './pages/Profile'
import EditProfile from './pages/EditProfile'
import EditProfileLayout from './pages/EditProfileLayout'
import Messages from './pages/Messages'
import Search from './pages/Search'
import Market from './pages/Market'
import Settings from './pages/Settings'
import SwitchAccount from './pages/SwitchAccount'
import AccountSecurity from './pages/AccountSecurity'
import GeneralSettings from './pages/GeneralSettings'
import StorageSettings from './pages/StorageSettings'
import AboutPage from './pages/AboutPage'
import FollowList from './pages/FollowList'
import ChatDetail from './pages/ChatDetail'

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
        <Route path="/profile/:userId" element={<Profile />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/market" element={<Market />} />
        <Route path="/search" element={<Search />} />
      </Route>
      {/* 编辑资料/设置页面有自定义顶部栏，不在 Layout 中 */}
      <Route path="/edit-profile" element={<EditProfileLayout />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/settings/account" element={<AccountSecurity />} />
      <Route path="/settings/general" element={<GeneralSettings />} />
      <Route path="/settings/storage" element={<StorageSettings />} />
      <Route path="/settings/about" element={<AboutPage />} />
      <Route path="/switch-account" element={<SwitchAccount />} />
      <Route path="/following" element={<FollowList />} />
      <Route path="/followers" element={<FollowList />} />
      <Route path="/chat/:userId" element={<ChatDetail />} />
    </Routes>
  )
}

export default App
