import request from './request'
import type { ApiResponse } from './request'
import type {
  User,
  LoginDTO,
  RegisterDTO,
  UserUpdateDTO,
  UserStats,
  Note,
  NoteCreateDTO,
  Comment,
  CommentCreateDTO,
  LikeStatus,
  PageResult,
} from '../types'

// ==================== 用户模块 ====================

/** 注册 */
export function register(data: RegisterDTO) {
  return request.post<ApiResponse<null>>('/user/register', data)
}

/** 登录，返回 Token 字符串 */
export function login(data: LoginDTO) {
  return request.post<ApiResponse<string>>('/user/login', data)
}

/** 获取当前用户信息 */
export function getUserInfo() {
  return request.get<ApiResponse<User>>('/user/info')
}

/** 上传用户头像 */
export function uploadAvatar(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<ApiResponse<string>>('/user/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/** 更新用户资料（昵称、简介） */
export function updateProfile(data: UserUpdateDTO) {
  return request.put<ApiResponse<null>>('/user/profile', data)
}

/** 获取用户统计数据（关注、粉丝、获赞） */
export function getUserStats() {
  return request.get<ApiResponse<UserStats>>('/user/stats')
}

// ==================== 笔记模块 ====================

/** 发布笔记 */
export function publishNote(data: NoteCreateDTO) {
  return request.post<ApiResponse<null>>('/note/publish', data)
}

/** 笔记分页列表 */
export function getNoteList(page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/list', {
    params: { page, size },
  })
}

/** 笔记详情 */
export function getNoteDetail(id: number) {
  return request.get<ApiResponse<Note>>(`/note/detail/${id}`)
}

/** 搜索笔记 */
export function searchNotes(keyword: string, page = 1, size = 10) {
  return request.get<ApiResponse<PageResult<Note>>>('/note/search', {
    params: { keyword, page, size },
  })
}

// ==================== 评论模块 ====================

/** 发布评论 / 回复 */
export function publishComment(data: CommentCreateDTO) {
  return request.post<ApiResponse<null>>('/comment/publish', data)
}

/** 删除评论（逻辑删除） */
export function deleteComment(id: number) {
  return request.delete<ApiResponse<null>>(`/comment/delete/${id}`)
}

/** 获取笔记评论列表（树形） */
export function getCommentList(noteId: number) {
  return request.get<ApiResponse<Comment[]>>(`/comment/list/${noteId}`)
}

// ==================== 点赞模块 ====================

/** 点赞 / 取消点赞 */
export function toggleLike(noteId: number) {
  return request.post<ApiResponse<LikeStatus>>(`/like/toggle/${noteId}`)
}

/** 查询点赞状态 */
export function getLikeStatus(noteId: number) {
  return request.get<ApiResponse<LikeStatus>>(`/like/status/${noteId}`)
}

// ==================== 文件上传 ====================

/** 上传图片，返回图片路径 */
export function uploadImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<ApiResponse<string>>('/file/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/** 获取图片完整 URL */
export function getImageUrl(path: string): string {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `/api${path}`
}
