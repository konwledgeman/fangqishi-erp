#!/usr/bin/env bash
# 房骑士诉讼案件管理系统 —— 一键启动(开发模式)
# 同时启动 后端API(:3000) 和 前端Vite(:5173)，浏览器打开 http://localhost:5173
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> 启动后端 API (http://localhost:3000)"
(cd "$ROOT/server" && node server.js) &
API_PID=$!

echo "==> 启动前端 (http://localhost:5173)"
(cd "$ROOT/web" && npm run dev) &
WEB_PID=$!

trap "echo; echo '正在停止...'; kill $API_PID $WEB_PID 2>/dev/null" INT TERM
echo
echo "已启动。浏览器打开 http://localhost:5173"
echo "  录入账号 zhuli / 查看账号 laoban (默认密码 123456)"
echo "按 Ctrl+C 停止。"
wait
