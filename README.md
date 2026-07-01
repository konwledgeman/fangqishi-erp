# 房骑士 · 诉讼案件管理系统

深圳 / 成都 / 广州 / 北京 等主体的违约客户诉讼案件管理。网页端先行，后续接小程序查看端。

## 技术栈
- **后端**：Node.js（零依赖，使用内置 `node:sqlite`），数据存 `server/data.db`
- **前端**：Vue 3 + Element Plus + Vite

## 角色
| 账号 | 角色 | 权限 | 默认密码 |
|------|------|------|----------|
| `zhuli` | 总经理助理 | 录入/编辑/删除 | `123456` |
| `laoban` | 老板 | 只读查看 | `123456` |
> ⚠️ 上线前请改密码（见下方"修改密码"）。

## 启动（开发模式）
```bash
cd /Users/ziya/fangqishi-erp
sh start.sh
```
浏览器打开 http://localhost:5173

或分开启动：
```bash
# 终端1：后端
cd server && node server.js          # http://localhost:3000
# 终端2：前端
cd web && npm run dev                # http://localhost:5173
```

## 初始化数据
首次已导入总助表格中的 **117 条真实案件 + 778 条进展记录**。
如需重置数据库：删除 `server/data.db*`，再运行 `cd server && node seed.js`。

## 功能（v1）
- 登录 + 角色权限（录入 / 只读）
- 看板概览（总数、按城市、按状态）
- 案件管理：列表 + 筛选（城市/状态/主体/案由/关键词）+ 分页
- 案件详情：案件信息 + **进展台账（按日期时间线）**
- 案件录入/编辑、进展逐条增删
- 主体管理（诉讼原告公司清单，下拉来源）

## 待办 / 下一步
- [ ] 总助核对「主体管理」里的标准公司清单（初稿按表格去重生成，有错别字/简写需归并）
- [ ] v2：Excel 批量导入/导出、统计看板细化
- [ ] v3：微信小程序查看端（uni-app，复用本套 API）、附件上传（合同/起诉状/截图）
- [ ] 上线部署：换正式服务器 + HTTPS（小程序要求）

## 修改密码（临时方案）
目前无改密页面，可用脚本：
```bash
cd server && node -e "import('./db.js').then(async({db})=>{const{hashPassword}=await import('./auth.js');db.prepare('UPDATE users SET password=? WHERE username=?').run(hashPassword('新密码'),'zhuli');console.log('done')})"
```
