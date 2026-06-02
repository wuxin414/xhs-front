import { useState, useRef, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { publishNote, uploadImage, getImageUrl } from '../api'
import Toast from '../components/Toast'

export default function PublishNote() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isLoggedIn = !!localStorage.getItem('token')

  // 选择图片并上传
  const handleSelectImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    if (images.length + files.length > 9) {
      setToast('最多上传9张图片')
      return
    }

    setUploading(true)
    const uploadedPaths: string[] = []

    for (const file of Array.from(files)) {
      // 校验类型
      if (!file.type.startsWith('image/')) {
        setToast('请选择图片文件')
        continue
      }
      // 校验大小（10MB）
      if (file.size > 10 * 1024 * 1024) {
        setToast('图片大小不能超过10MB')
        continue
      }

      try {
        const res = await uploadImage(file)
        uploadedPaths.push(res.data.data)
      } catch {
        setToast('图片上传失败')
      }
    }

    setImages((prev) => [...prev, ...uploadedPaths])
    setUploading(false)

    // 清空 input 以便重复选择同一文件
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // 删除图片
  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  // 发布笔记
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (!isLoggedIn) {
      setToast('请先登录')
      setTimeout(() => navigate('/login'), 1000)
      return
    }

    if (!title.trim()) {
      setToast('请输入标题')
      return
    }

    setSubmitting(true)
    try {
      await publishNote({
        title: title.trim(),
        content: content.trim(),
        images: images.join(','),
      })
      setToast('发布成功！')
      setTimeout(() => navigate('/'), 800)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '发布失败'
      setToast(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ padding: '16px', background: 'var(--white)', minHeight: '100vh' }}>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}

      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24 }}>
        发布笔记
      </h2>

      <form onSubmit={handleSubmit}>
        {/* 图片上传区 */}
        <div style={{ marginBottom: 20 }}>
          <label className="input-label">添加图片（最多9张）</label>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            {images.map((img, idx) => (
              <div
                key={idx}
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 8,
                  overflow: 'hidden',
                  position: 'relative',
                  border: '1px solid var(--border)',
                }}
              >
                <img
                  src={getImageUrl(img)}
                  alt={`图片 ${idx + 1}`}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  style={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: 'rgba(0,0,0,0.5)',
                    color: '#fff',
                    fontSize: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              </div>
            ))}

            {images.length < 9 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                style={{
                  width: 100,
                  height: 100,
                  borderRadius: 8,
                  border: '2px dashed var(--border)',
                  background: 'var(--bg)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  color: 'var(--text-secondary)',
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {uploading ? (
                  <div className="spinner" style={{ width: 24, height: 24 }} />
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                    <span>添加图片</span>
                  </>
                )}
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleSelectImages}
              style={{ display: 'none' }}
            />
          </div>
        </div>

        {/* 标题 */}
        <div className="input-group">
          <label className="input-label">标题 *</label>
          <input
            className="input-field"
            type="text"
            placeholder="请输入笔记标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
          />
        </div>

        {/* 正文 */}
        <div className="input-group">
          <label className="input-label">正文</label>
          <textarea
            className="textarea-field"
            placeholder="分享你的想法..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
          />
        </div>

        {/* 发布按钮 */}
        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={submitting || uploading}
          style={{ marginTop: 16 }}
        >
          {submitting ? '发布中...' : '发布笔记'}
        </button>
      </form>
    </div>
  )
}
