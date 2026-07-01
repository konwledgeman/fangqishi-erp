#!/usr/bin/env bash
# ===========================================================
# 房骑士诉讼案件管理系统 —— 腾讯云一键部署脚本
# 用法(在服务器上,root 身份):
#   curl -fsSL https://raw.githubusercontent.com/konwledgeman/fangqishi-erp/master/deploy.sh | sudo bash
# 作用:装 Node22 + 拉代码 + 编译前端 + 初始化数据 + pm2 常驻 + 开机自启
# ===========================================================
set -e

REPO="https://github.com/konwledgeman/fangqishi-erp.git"
APPDIR="/opt/fangqishi-erp"
# root 用 80 端口(网址不带端口号),否则用 3000
if [ -z "$PORT" ]; then
  if [ "$(id -u)" = "0" ]; then PORT=80; else PORT=3000; fi
fi

echo "==> [1/6] 安装基础工具与 Node.js 22"
if command -v apt-get >/dev/null 2>&1; then
  apt-get update -y
  apt-get install -y curl git
  if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -c2-3)" -lt 22 ] 2>/dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
    apt-get install -y nodejs
  fi
elif command -v dnf >/dev/null 2>&1; then
  dnf install -y curl git
  if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -c2-3)" -lt 22 ] 2>/dev/null; then
    curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -
    dnf install -y nodejs
  fi
elif command -v yum >/dev/null 2>&1; then
  yum install -y curl git
  if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -c2-3)" -lt 22 ] 2>/dev/null; then
    curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -
    yum install -y nodejs
  fi
else
  echo "未识别的系统,请手动安装 Node.js 22 后重试"; exit 1
fi
echo "    Node 版本: $(node -v)"

echo "==> [2/6] 拉取代码到 $APPDIR"
if [ -d "$APPDIR/.git" ]; then
  git -C "$APPDIR" pull
else
  git clone "$REPO" "$APPDIR"
fi

echo "==> [3/6] 编译前端"
cd "$APPDIR/web"
npm install --no-audit --no-fund
npm run build

echo "==> [4/6] 初始化数据库(仅首次导入 117 条,已存在则跳过)"
cd "$APPDIR/server"
node --experimental-sqlite seed.js || true

echo "==> [5/6] 用 pm2 常驻运行(端口 $PORT)"
command -v pm2 >/dev/null 2>&1 || npm install -g pm2
pm2 delete fangqishi >/dev/null 2>&1 || true
PORT=$PORT pm2 start server.js --name fangqishi --node-args="--experimental-sqlite" --update-env
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true

echo "==> [6/6] 完成"
IP=$(curl -s --max-time 3 http://metadata.tencentyun.com/latest/meta-data/public-ipv4 2>/dev/null || curl -s --max-time 3 ifconfig.me 2>/dev/null || echo "<你的公网IP>")
echo "======================================================"
echo "  部署成功!浏览器打开:  http://$IP${PORT:+:$PORT}" | sed "s/:80$//"
echo "  账号 zhuli / laoban   密码 123456"
echo ""
echo "  ⚠️ 还要在【腾讯云控制台 → 安全组】放通 $PORT 端口,"
echo "     否则外网打不开(80 端口通常默认已开)。"
echo "  常用命令: pm2 status | pm2 logs fangqishi | pm2 restart fangqishi"
echo "======================================================"
