# NOVA® — 视觉过载，情绪精准

一个「堆料感」创意工作室单页。零依赖，纯 HTML / CSS / 原生 JS 实现，所有动效都跑在 `requestAnimationFrame` 与 IntersectionObserver 上。

## 快速开始

直接双击 `index.html` 即可（图片全部本地）。

或起一个本地服务（推荐，行为最接近线上）：

```powershell
cd C:\Users\fc\codearts\2026-11-30-16-57-59
python -m http.server 8080
```

然后访问 <http://localhost:8080>。

## 文件结构

```
index.html      页面结构（9 个区块）
styles.css      设计令牌 + 组件 + 动效 + 响应式（含 reduced-motion）
main.js         动效引擎（载入器、光标、磁吸、倾斜、堆叠、粒子、计数…）
assets/img/     本地图片素材（shot-1~4.jpg，来自 picsum.photos）
```

## 动效清单

| 模块 | 实现 |
| --- | --- |
| 载入器 | 进度条 + 百分比跳动 + 上下幕布式退场 |
| 自定义光标 | 双层 lerp 跟随；`data-cursor` 元素放大并显示动作词 |
| 磁吸按钮 | 鼠标偏移 ×0.3 的位移，离开回弹 |
| 背景 | 三层流动光斑 + 视角网格 + SVG 噪点 + 扫描线 + Canvas 星尘 + 鼠标聚光 |
| 标题拆字 | 逐字符 `translateY(110%)` 交错入场（带元素嵌套保护） |
| Hero 卡片 | 鼠标驱动的 `rotateX/rotateY` 视差，浮层组件反向位移 |
| 作品 Bento | 3D 倾斜 + 鼠标径向高光 + 图片缓慢放大 |
| 方法区 | 三张 sticky 卡片滚动堆叠，被覆盖时缩放 / 旋转 / 降亮 |
| 能力列表 | hover 时行展开 + 跟随光标的浮动预览图 |
| 数字 | 进入视口后 easeOutQuart 计数 |
| FAQ / 菜单 / 表单 | 高度过渡手风琴、全屏移动端菜单、提交反馈 |
| 进度 | 顶部渐变进度条、导航滚动隐藏、回到顶部 |

## 适配与可访问性

- 390 / 768 / 1024 / 1440 宽度断点已适配，无横向溢出。
- `prefers-reduced-motion` 下自动关闭动画。
- 键盘可操作：菜单 `Esc` 关闭，链接锚点平滑滚动。
- 触屏设备隐藏自定义光标与鼠标聚光，改为原生交互。

## 素材说明

图片来自 [picsum.photos](https://picsum.photos) 的占位图服务，仅用于演示排版与动效；正式上线请替换为项目实拍。