<template>
  <div class="page">
    <h2 class="page-title">看板概览</h2>
    <el-row :gutter="16" class="top-stats">
      <el-col :span="6">
        <el-card shadow="never" class="stat">
          <div class="num">{{ stats.total }}</div>
          <div class="label">案件总数</div>
        </el-card>
      </el-col>
      <el-col :span="6" v-for="c in topCities" :key="c.city">
        <el-card shadow="never" class="stat">
          <div class="num">{{ c.n }}</div>
          <div class="label">{{ c.city }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="6">
        <el-card shadow="never" class="stat money-card">
          <div class="num cyan">{{ wan(stats.money?.claim) }}</div>
          <div class="label">诉讼金额合计</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="never" class="stat money-card">
          <div class="num green">{{ wan(stats.money?.awarded) }}</div>
          <div class="label">法院支持金额合计</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="never" class="stat money-card">
          <div class="num pink">{{ wan(stats.money?.cost) }}</div>
          <div class="label">诉讼成本合计</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="never" class="stat money-card">
          <div class="num">{{ stats.money?.collectedCount || 0 }}<span class="unit">/{{ stats.total }}</span></div>
          <div class="label">已完成收款案件</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>按城市分布</template>
          <div v-for="c in stats.byCity" :key="c.city" class="bar-row">
            <span class="bar-label">{{ c.city }}</span>
            <div class="bar"><div class="bar-fill" :style="{ width: pct(c.n, maxCity) }"></div></div>
            <span class="bar-num">{{ c.n }}</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>按案件状态分布</template>
          <div v-for="s in stats.byStatus" :key="s.status" class="bar-row">
            <span class="bar-label">
              <el-tag size="small" :type="statusType(s.status)" effect="plain">{{ s.status }}</el-tag>
            </span>
            <div class="bar"><div class="bar-fill alt" :style="{ width: pct(s.n, maxStatus) }"></div></div>
            <span class="bar-num">{{ s.n }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../api';
import { statusType } from '../status';

const stats = ref({ total: 0, byCity: [], byStatus: [], money: {} });
const topCities = computed(() => [...stats.value.byCity].sort((a, b) => b.n - a.n).slice(0, 3));
const maxCity = computed(() => Math.max(1, ...stats.value.byCity.map(c => c.n)));
const maxStatus = computed(() => Math.max(1, ...stats.value.byStatus.map(s => s.n)));
const pct = (n, max) => (n / max * 100).toFixed(0) + '%';

// 金额：>=1万显示“x万”，否则显示原值
const wan = (v) => {
  const n = Number(v || 0);
  if (n >= 10000) return (n / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 1 }) + '万';
  return n.toLocaleString('zh-CN');
};

onMounted(async () => { stats.value = await api.get('/stats'); });
</script>

<style scoped>
.stat { text-align: center; }
.stat .num {
  font-family: 'Orbitron', sans-serif;
  font-size: 34px; font-weight: 900; color: var(--neon-cyan);
  text-shadow: 0 0 14px rgba(0, 240, 255, 0.7);
}
.stat .label {
  color: var(--cyber-muted); margin-top: 6px; letter-spacing: 1px;
  font-family: 'Share Tech Mono', monospace; font-size: 13px;
}
/* 顶部城市卡片用品红色霓虹做区分(仅第一行) */
.top-stats .el-col:not(:first-child) .stat .num { color: var(--neon-pink); text-shadow: 0 0 14px rgba(255, 42, 109, 0.7); }
/* 金额卡片配色 */
.money-card .num { font-size: 24px; }
.money-card .num .unit { font-size: 15px; color: var(--cyber-muted); }
.stat .num.cyan { color: var(--neon-cyan); text-shadow: 0 0 14px rgba(0, 240, 255, 0.7); }
.stat .num.green { color: var(--neon-green); text-shadow: 0 0 14px rgba(5, 255, 161, 0.7); }
.stat .num.pink { color: var(--neon-pink); text-shadow: 0 0 14px rgba(255, 42, 109, 0.7); }
.bar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 11px; }
.bar-label { width: 100px; flex: none; text-align: right; color: #b6c2ea; }
.bar { flex: 1; background: rgba(255, 255, 255, 0.04); height: 14px; overflow: hidden; border: 1px solid var(--cyber-border); }
.bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--neon-pink), var(--neon-purple));
  box-shadow: 0 0 10px rgba(255, 42, 109, 0.6);
}
.bar-fill.alt {
  background: linear-gradient(90deg, var(--neon-cyan), #2c7fff);
  box-shadow: 0 0 10px rgba(0, 240, 255, 0.6);
}
.bar-num { width: 36px; flex: none; text-align: right; color: var(--neon-cyan); font-family: 'Share Tech Mono', monospace; }
</style>
