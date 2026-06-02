# 小红书前端项目

仿小红书移动端 Web 应用，基于 React + TypeScript + Vite 构建。

## 技术栈

- **React 18** + **TypeScript**
- **Vite 5**（构建工具）
- **React Router v6**（路由）
- **Axios**（HTTP 请求）

## 项目结构

```
xhs-front/
├── index.html                    # 入口 HTML
├── package.json                  # 依赖配置
├── tsconfig.json                 # TypeScript 配置
├── vite.config.ts                # Vite 配置（含 API 代理）
├── README.md
└── src/
    ├── main.tsx                  # 应用入口
    ├── App.tsx                   # 路由配置
    ├── index.css                 # 全局样式（CSS 变量驱动）
    ├── vite-env.d.ts
    ├── api/
    │   ├── request.ts            # Axios 封装 + Token 拦截器
    │   └── index.ts              # 所有 API 接口定义
    ├── types/
    │   └── index.ts              # TypeScript 类型定义
    ├── components/
    │   ├── Layout.tsx            # 页面布局（导航栏 + 底部栏 + 内容区）
    │   ├── Navbar.tsx            # 顶部导航栏
    │   ├── BottomBar.tsx         # 底部导航栏（首页 / 发布 / 我的）
    │   └── Toast.tsx             # Toast 消息提示
    └── pages/
        ├── Home.tsx              # 首页：瀑布流笔记列表 + 无限滚动
        ├── Login.tsx             # 用户登录
        ├── Register.tsx          # 用户注册
        ├── NoteDetail.tsx        # 笔记详情（图片 + 内容 + 评论 + 点赞）
        ├── PublishNote.tsx       # 发布笔记（多图上传 + 表单）
        └── Profile.tsx           # 个人中心
```

## 功能清单

| 模块 | 功能 | 状态 |
|------|------|:----:|
| 用户 | 注册 / 登录 / Token 自动携带 | ✅ |
| 首页 | 笔记瀑布流 + 无限滚动加载 | ✅ |
| 笔记 | 发布笔记（多图上传） | ✅ |
| 笔记 | 笔记详情（图片轮播） | ✅ |
| 评论 | 树形评论列表 + 发表评论 / 回复 | ✅ |
| 评论 | 删除评论（逻辑删除） | ✅ |
| 点赞 | 点赞 / 取消点赞 + 状态高亮 | ✅ |
| 个人 | 个人中心 / 退出登录 | ✅ |
| 通用 | Toast 提示 / 未登录拦截 | ✅ |

## 快速开始

### 前置条件

- Node.js >= 18（推荐 20.x LTS）
- 后端服务已启动（默认 `http://localhost:8080`）

### 安装与启动

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器
npm run dev
```

浏览器打开 `http://localhost:3000` 即可访问。

### 构建生产版本

```bash
npm run build    # 输出到 dist/ 目录
npm run preview  # 预览构建结果
```

## API 代理配置

开发环境下，Vite 自动将 `/api` 前缀的请求代理到后端：

```
前端请求: /api/user/login
    ↓ 代理
后端实际: http://localhost:8080/user/login
```

图片请求同理：`/api/images/xxx.jpg` → `http://localhost:8080/images/xxx.jpg`

配置位于 `vite.config.ts`：

```ts
server: {
  port: 3000,
  proxy: {
    '/api': {
      target: 'http://localhost:8080',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
  },
},
```

## 认证机制

- 登录后 Token 存储在 `localStorage`
- 请求拦截器自动在请求头添加 `token: <jwt_string>`
- 401 响应自动清除登录态并跳转登录页

## UI 定制

全局样式变量集中在 `src/index.css` 的 `:root` 中：

```css
:root {
  --primary: #ff2442;       /* 主题色 */
  --bg: #f5f5f5;            /* 背景色 */
  --max-width: 640px;       /* 最大页面宽度 */
  --nav-height: 50px;       /* 导航栏高度 */
  --radius: 12px;           /* 圆角 */
}
```

修改这些变量即可全局换肤。页面级样式在各 `pages/*.tsx` 中以内联 `style` 方式编写。

## 后端接口对照

| 方法 | 路径 | 认证 | 说明 |
|------|------|:----:|------|
| POST | `/user/register` | ❌ | 注册 |
| POST | `/user/login` | ❌ | 登录 |
| GET | `/user/info` | ✅ | 用户信息 |
| POST | `/file/upload` | ❌ | 上传图片 |
| POST | `/note/publish` | ✅ | 发布笔记 |
| GET | `/note/list` | ❌ | 笔记列表 |
| GET | `/note/detail/{id}` | ❌ | 笔记详情 |
| POST | `/comment/publish` | ✅ | 发布评论 |
| DELETE | `/comment/delete/{id}` | ✅ | 删除评论 |
| GET | `/comment/list/{noteId}` | ❌ | 评论列表 |
| POST | `/like/toggle/{noteId}` | ✅ | 点赞/取消 |
| GET | `/like/status/{noteId}` | ✅ | 点赞状态 |
