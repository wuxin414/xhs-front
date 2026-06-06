import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

// ===== 全局初始化：从 localStorage 恢复用户设置（避免页面闪烁）=====
;(function initGlobalSettings() {
  // 深色模式
  const savedDark = localStorage.getItem('darkMode')
  if (savedDark === '1') {
    document.documentElement.classList.add('dark')
  } else if (savedDark === null) {
    // 首次使用，跟随系统
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark')
    }
  }

  // 字体大小 — 设置 html 根元素 font-size（rem 基准值）
  const savedFontSize = localStorage.getItem('fontSize')
  if (savedFontSize !== null) {
    const size = parseInt(savedFontSize, 10)
    const px = size === -1 ? '14px' : size === 1 ? '17px' : '15px'
    document.documentElement.style.fontSize = px
  }

  // 系统默认字体
  const savedUseSystemFont = localStorage.getItem('useSystemFont')
  if (savedUseSystemFont === '0') {
    document.body.style.fontFamily = '"PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif'
  }
})()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
