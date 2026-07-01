<template>
  <div class="login-wrap">
    <div class="login-card">
      <div class="brand">
        <div class="logo" data-text="房骑士">房骑士</div>
        <div class="sub">// 诉讼案件管理系统 _</div>
      </div>
      <el-form :model="form" @submit.prevent="onSubmit">
        <el-form-item>
          <el-input v-model="form.username" size="large" placeholder="用户名" :prefix-icon="User" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" type="password" size="large" placeholder="密码"
            :prefix-icon="Lock" show-password @keyup.enter="onSubmit" />
        </el-form-item>
        <el-button type="primary" size="large" style="width: 100%" :loading="loading" @click="onSubmit">
          登 录
        </el-button>
      </el-form>
      <div class="tips muted">总助录入用 zhuli / 老板查看用 laoban（默认密码 123456）</div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { User, Lock } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { useAuth } from '../store';

const form = reactive({ username: '', password: '' });
const loading = ref(false);
const auth = useAuth();
const router = useRouter();

async function onSubmit() {
  if (!form.username || !form.password) return ElMessage.warning('请输入用户名和密码');
  loading.value = true;
  try {
    await auth.login(form.username, form.password);
    ElMessage.success('登录成功');
    router.push('/dashboard');
  } catch { /* 拦截器已提示 */ } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-wrap {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.login-card {
  width: 380px;
  background: rgba(10, 13, 28, 0.85);
  backdrop-filter: blur(10px);
  border: 1px solid var(--neon-cyan);
  padding: 40px 34px 26px;
  position: relative;
  box-shadow: 0 0 30px rgba(0, 240, 255, 0.25), inset 0 0 30px rgba(0, 240, 255, 0.05);
  clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 22px 100%, 0 calc(100% - 22px));
}
.login-card::before {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
  background: linear-gradient(90deg, var(--neon-pink), var(--neon-cyan));
  box-shadow: 0 0 14px var(--neon-cyan);
}
.brand { text-align: center; margin-bottom: 28px; }
.logo {
  font-family: 'Orbitron', sans-serif;
  font-size: 40px; font-weight: 900; letter-spacing: 4px; color: #fff;
  position: relative; display: inline-block;
  text-shadow: 0 0 12px rgba(0, 240, 255, 0.9);
}
.logo::before, .logo::after {
  content: attr(data-text); position: absolute; top: 0; left: 0; width: 100%;
  overflow: hidden; opacity: 0.85;
}
.logo::before { color: var(--neon-pink); transform: translate(-2px, 0); clip-path: inset(0 0 55% 0); }
.logo::after { color: var(--neon-cyan); transform: translate(2px, 0); clip-path: inset(55% 0 0 0); }
.sub {
  color: var(--neon-cyan); margin-top: 10px; letter-spacing: 2px;
  font-family: 'Share Tech Mono', monospace; font-size: 13px;
}
.tips {
  font-size: 12px; text-align: center; margin-top: 14px;
  font-family: 'Share Tech Mono', monospace; color: var(--cyber-muted);
}
:deep(.el-input__wrapper) { background: rgba(0, 240, 255, 0.04); }
</style>
