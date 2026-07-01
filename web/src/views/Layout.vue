<template>
  <el-container class="layout">
    <el-aside width="210px" class="aside">
      <div class="logo">房骑士 <span>// 诉讼管理</span></div>
      <el-menu :default-active="active" router background-color="transparent" text-color="#8294c4"
        active-text-color="#00f0ff">
        <el-menu-item index="/dashboard"><el-icon><DataBoard /></el-icon><span>看板概览</span></el-menu-item>
        <el-menu-item index="/cases"><el-icon><Folder /></el-icon><span>案件管理</span></el-menu-item>
        <el-menu-item v-if="auth.isAdmin" index="/entities"><el-icon><OfficeBuilding /></el-icon><span>主体管理</span></el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div class="crumb">{{ title }}</div>
        <el-dropdown @command="onCommand">
          <span class="user">
            <el-icon><UserFilled /></el-icon>
            {{ auth.user?.name }}
            <el-tag size="small" :type="auth.isAdmin ? 'success' : 'info'" effect="plain" style="margin-left:6px">
              {{ auth.isAdmin ? '录入' : '只读' }}
            </el-tag>
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import { useAuth, useMeta } from '../store';

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const meta = useMeta();

const titles = { dashboard: '看板概览', cases: '案件管理', 'case-detail': '案件详情',
  'case-new': '新增案件', 'case-edit': '编辑案件', entities: '主体管理' };
const title = computed(() => titles[route.name] || '');
const active = computed(() => '/' + (route.path.split('/')[1] || 'dashboard'));

onMounted(() => meta.load());

async function onCommand(cmd) {
  if (cmd === 'logout') {
    await ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning' }).catch(() => null)
      .then(async (r) => { if (r) { await auth.logout(); router.push('/login'); } });
  }
}
</script>

<style scoped>
.layout { height: 100%; }
.aside {
  background: linear-gradient(180deg, rgba(10, 13, 28, 0.95), rgba(6, 8, 18, 0.95));
  border-right: 1px solid var(--cyber-border);
  box-shadow: 2px 0 18px rgba(0, 240, 255, 0.08);
  backdrop-filter: blur(6px);
}
.logo {
  font-family: 'Orbitron', sans-serif;
  color: #fff; font-size: 21px; font-weight: 900; padding: 20px 18px; letter-spacing: 1px;
  text-shadow: 0 0 12px rgba(0, 240, 255, 0.7);
  border-bottom: 1px solid var(--cyber-border);
}
.logo span {
  font-family: 'Share Tech Mono', monospace;
  font-size: 11px; font-weight: 400; color: var(--neon-pink); margin-left: 4px;
  text-shadow: 0 0 8px rgba(255, 42, 109, 0.6);
}
.aside :deep(.el-menu) { border-right: none; padding: 8px; }
.aside :deep(.el-menu-item) {
  margin: 4px 0; border-radius: 0; font-weight: 600; letter-spacing: 0.5px;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
}
.aside :deep(.el-menu-item:hover) { background: rgba(0, 240, 255, 0.07) !important; color: #cfe9ff !important; }
.aside :deep(.el-menu-item.is-active) {
  background: rgba(0, 240, 255, 0.10) !important;
  border-left: 3px solid var(--neon-cyan);
  box-shadow: inset 0 0 16px rgba(0, 240, 255, 0.18);
  text-shadow: 0 0 8px var(--neon-cyan);
}
.header {
  background: rgba(9, 12, 26, 0.7);
  backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: space-between;
  border-bottom: 1px solid var(--cyber-border);
}
.crumb {
  font-family: 'Orbitron', sans-serif; font-weight: 700; letter-spacing: 1px;
  color: #eaf2ff; text-shadow: 0 0 8px rgba(0, 240, 255, 0.4);
}
.user { display: flex; align-items: center; gap: 4px; cursor: pointer; color: var(--cyber-text); }
.main { background: transparent; padding: 0; }
</style>
