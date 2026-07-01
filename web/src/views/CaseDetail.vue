<template>
  <div class="page" v-loading="loading">
    <el-page-header :content="c.parties || '案件详情'" @back="router.push('/cases')" style="margin-bottom:16px">
      <template #extra v-if="auth.isAdmin">
        <el-button type="primary" :icon="Edit" @click="router.push(`/cases/${c.id}/edit`)">编辑</el-button>
      </template>
    </el-page-header>

    <el-row :gutter="16">
      <el-col :span="14">
        <el-card shadow="never">
          <template #header>
            <span>案件信息</span>
            <el-tag :type="statusType(c.status)" effect="plain" size="small" style="margin-left:10px">{{ c.status }}</el-tag>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="诉讼主体">{{ c.entity_name || c.plaintiff || '—' }}</el-descriptions-item>
            <el-descriptions-item label="城市">{{ c.city || '—' }}</el-descriptions-item>
            <el-descriptions-item label="被告">{{ c.defendant || '—' }}</el-descriptions-item>
            <el-descriptions-item label="案由">{{ c.cause || '—' }}</el-descriptions-item>
            <el-descriptions-item label="案号" :span="2">{{ c.case_no || '—' }}</el-descriptions-item>
            <el-descriptions-item label="法院" :span="2">{{ c.court || '—' }}</el-descriptions-item>
            <el-descriptions-item label="承办法官/联系方式" :span="2">
              <span class="nowrap-cell">{{ c.judge_contact || '—' }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="原始状态" :span="2">{{ c.status_raw || '—' }}</el-descriptions-item>
            <el-descriptions-item label="备注" :span="2">
              <span class="nowrap-cell">{{ c.remark || '—' }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <el-card shadow="never" style="margin-top:16px">
          <template #header>
            <span>金额与收款</span>
            <el-tag :type="c.collected === 1 ? 'success' : 'danger'" effect="plain" size="small" style="margin-left:10px">
              {{ c.collected === 1 ? '已完成收款' : '未收款' }}
            </el-tag>
          </template>
          <div class="money-grid">
            <div class="money-item"><div class="mlabel">诉讼金额</div><div class="mval cyan">{{ yuan(c.amount) }}</div></div>
            <div class="money-item"><div class="mlabel">法院支持金额</div><div class="mval green">{{ yuan(c.awarded_amount) }}</div></div>
            <div class="money-item"><div class="mlabel">诉讼成本合计</div><div class="mval pink">{{ yuan(costTotal) }}</div></div>
          </div>
          <el-descriptions :column="3" border style="margin-top:14px">
            <el-descriptions-item label="诉讼费">{{ yuan(c.court_fee) }}</el-descriptions-item>
            <el-descriptions-item label="律师费">{{ yuan(c.lawyer_fee) }}</el-descriptions-item>
            <el-descriptions-item label="开庭费">{{ yuan(c.hearing_fee) }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>

      <el-col :span="10">
        <el-card shadow="never">
          <template #header>
            <span>案件进展 / 台账（{{ c.progress?.length || 0 }} 条）</span>
          </template>
          <div v-if="auth.isAdmin" class="add-prog">
            <el-input v-model="np.date" placeholder="日期(如 6.16)" style="width:130px" />
            <el-input v-model="np.content" placeholder="新增一条进展…" @keyup.enter="addProgress" />
            <el-button type="primary" :icon="Plus" :loading="adding" @click="addProgress" />
          </div>
          <el-empty v-if="!c.progress?.length" description="暂无进展" :image-size="60" />
          <el-timeline v-else style="margin-top:14px">
            <el-timeline-item v-for="p in c.progress" :key="p.id" :timestamp="p.date || ''" placement="top">
              <div class="prog-content">
                <span class="nowrap-cell">{{ p.content }}</span>
                <el-button v-if="auth.isAdmin" link type="danger" size="small"
                  :icon="Delete" @click="delProgress(p)" />
              </div>
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Edit, Plus, Delete } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import api from '../api';
import { useAuth } from '../store';
import { statusType } from '../status';

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const c = ref({});
const loading = ref(false);
const np = reactive({ date: '', content: '' });
const adding = ref(false);

const yuan = (v) => (v != null && v !== ''
  ? '¥' + Number(v).toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : '—');
const costTotal = computed(() => {
  const parts = [c.value.court_fee, c.value.lawyer_fee, c.value.hearing_fee];
  if (parts.every(v => v == null)) return null;
  return parts.reduce((a, v) => a + (v || 0), 0);
});

async function load() {
  loading.value = true;
  try { c.value = await api.get(`/cases/${route.params.id}`); }
  finally { loading.value = false; }
}
async function addProgress() {
  if (!np.content.trim()) return ElMessage.warning('请输入进展内容');
  adding.value = true;
  try {
    await api.post(`/cases/${route.params.id}/progress`, { date: np.date, content: np.content });
    np.date = ''; np.content = '';
    await load();
  } finally { adding.value = false; }
}
async function delProgress(p) {
  await api.delete(`/progress/${p.id}`);
  await load();
}

onMounted(load);
</script>

<style scoped>
.add-prog { display: flex; gap: 8px; }
.prog-content { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.money-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.money-item {
  border: 1px solid var(--cyber-border);
  background: rgba(255, 255, 255, 0.02);
  padding: 12px 14px;
  clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%);
}
.mlabel { color: var(--cyber-muted); font-size: 12px; font-family: 'Share Tech Mono', monospace; }
.mval { font-family: 'Orbitron', sans-serif; font-size: 21px; font-weight: 700; margin-top: 6px; }
.mval.cyan { color: var(--neon-cyan); text-shadow: 0 0 10px rgba(0, 240, 255, 0.55); }
.mval.green { color: var(--neon-green); text-shadow: 0 0 10px rgba(5, 255, 161, 0.55); }
.mval.pink { color: var(--neon-pink); text-shadow: 0 0 10px rgba(255, 42, 109, 0.55); }
</style>
