<template>
  <div class="page">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h2 class="page-title">案件管理</h2>
      <el-button v-if="auth.isAdmin" type="primary" :icon="Plus" @click="router.push('/cases/new')">
        新增案件
      </el-button>
    </div>

    <div class="filters">
      <el-select v-model="q.city" placeholder="城市" clearable style="width:120px" @change="reload">
        <el-option v-for="c in meta.cities" :key="c" :label="c" :value="c" />
      </el-select>
      <el-select v-model="q.status" placeholder="状态" clearable style="width:140px" @change="reload">
        <el-option v-for="s in meta.statuses" :key="s" :label="s" :value="s" />
      </el-select>
      <el-select v-model="q.entity_id" placeholder="诉讼主体" clearable filterable style="width:240px" @change="reload">
        <el-option v-for="e in meta.entities" :key="e.id" :label="e.name" :value="e.id" />
      </el-select>
      <el-select v-model="q.cause" placeholder="案由" clearable style="width:140px" @change="reload">
        <el-option v-for="c in meta.causes" :key="c" :label="c" :value="c" />
      </el-select>
      <el-input v-model="q.keyword" placeholder="搜被告 / 案号 / 法院" clearable style="width:220px"
        :prefix-icon="Search" @keyup.enter="reload" @clear="reload" />
      <el-button type="primary" plain :icon="Search" @click="reload">查询</el-button>
      <el-button :icon="RefreshLeft" @click="resetFilters">重置</el-button>
    </div>

    <el-table :data="items" v-loading="loading" border stripe @row-click="goDetail"
      style="cursor:pointer">
      <el-table-column type="index" label="#" width="48" :index="indexBase" />
      <el-table-column prop="parties" label="当事人" min-width="200" show-overflow-tooltip />
      <el-table-column prop="city" label="城市" width="68" />
      <el-table-column prop="case_no" label="案号" min-width="150" show-overflow-tooltip />
      <el-table-column prop="court" label="法院" min-width="140" show-overflow-tooltip />
      <el-table-column label="状态" width="104">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" effect="plain" size="small">{{ row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="诉讼金额" width="108" align="right">
        <template #default="{ row }"><span class="mono">{{ yuan(row.amount) }}</span></template>
      </el-table-column>
      <el-table-column label="收款" width="74" align="center">
        <template #default="{ row }">
          <el-tag :type="row.collected === 1 ? 'success' : 'info'" effect="plain" size="small">
            {{ row.collected === 1 ? '已收' : '未收' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="auth.isAdmin" label="操作" width="116">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click.stop="router.push(`/cases/${row.id}/edit`)">编辑</el-button>
          <el-button link type="danger" size="small" @click.stop="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="display:flex;justify-content:flex-end;margin-top:16px">
      <el-pagination layout="total, prev, pager, next, sizes" :total="total"
        v-model:current-page="q.page" v-model:page-size="q.pageSize" :page-sizes="[20, 50, 100]"
        @current-change="load" @size-change="reload" />
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus, Search, RefreshLeft } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import api from '../api';
import { useAuth, useMeta } from '../store';
import { statusType } from '../status';

const router = useRouter();
const auth = useAuth();
const meta = useMeta();

const yuan = (v) => (v != null && v !== ''
  ? '¥' + Number(v).toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : '—');

const q = reactive({ city: '', status: '', entity_id: '', cause: '', keyword: '', page: 1, pageSize: 20 });
const items = ref([]);
const total = ref(0);
const loading = ref(false);
const indexBase = (i) => (q.page - 1) * q.pageSize + i + 1;

async function load() {
  loading.value = true;
  try {
    const params = {};
    for (const k of ['city', 'status', 'entity_id', 'cause', 'keyword', 'page', 'pageSize'])
      if (q[k] !== '' && q[k] != null) params[k] = q[k];
    const d = await api.get('/cases', { params });
    items.value = d.items;
    total.value = d.total;
  } finally { loading.value = false; }
}
function reload() { q.page = 1; load(); }
function resetFilters() {
  Object.assign(q, { city: '', status: '', entity_id: '', cause: '', keyword: '', page: 1 });
  load();
}
function goDetail(row) { router.push(`/cases/${row.id}`); }
async function onDelete(row) {
  const r = await ElMessageBox.confirm(`确定删除案件「${row.parties}」？`, '删除确认',
    { type: 'warning' }).catch(() => false);
  if (!r) return;
  await api.delete(`/cases/${row.id}`);
  ElMessage.success('已删除');
  load();
}

onMounted(async () => { await meta.load(); load(); });
</script>
