<template>
  <div class="page">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h2 class="page-title">主体管理（诉讼原告公司）</h2>
      <el-button type="primary" :icon="Plus" @click="openAdd">新增主体</el-button>
    </div>
    <el-alert type="info" :closable="false" show-icon style="margin-bottom:14px"
      title="这份清单是案件录入时「诉讼主体」下拉的来源。初始数据按表格去重生成，请核对/补全准确的公司全称。" />

    <el-table :data="list" border stripe v-loading="loading">
      <el-table-column prop="name" label="主体名称" min-width="280" />
      <el-table-column prop="city" label="城市" width="100" />
      <el-table-column label="启用" width="90">
        <template #default="{ row }">
          <el-tag size="small" :type="row.active ? 'success' : 'info'">{{ row.active ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" size="small" @click="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialog" :title="form.id ? '编辑主体' : '新增主体'" width="460px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称"><el-input v-model="form.name" placeholder="公司全称" /></el-form-item>
        <el-form-item label="城市">
          <el-select v-model="form.city" style="width:100%">
            <el-option v-for="c in meta.cities" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用"><el-switch v-model="form.active" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import api from '../api';
import { useMeta } from '../store';

const meta = useMeta();
const list = ref([]);
const loading = ref(false);
const dialog = ref(false);
const saving = ref(false);
const form = reactive({ id: null, name: '', city: '深圳', active: true });

async function load() {
  loading.value = true;
  try { list.value = await api.get('/entities'); }
  finally { loading.value = false; }
}
function openAdd() { Object.assign(form, { id: null, name: '', city: '深圳', active: true }); dialog.value = true; }
function openEdit(row) { Object.assign(form, { ...row, active: !!row.active }); dialog.value = true; }
async function onSave() {
  if (!form.name) return ElMessage.warning('请填写名称');
  saving.value = true;
  try {
    const payload = { name: form.name, city: form.city, active: form.active ? 1 : 0 };
    if (form.id) await api.put(`/entities/${form.id}`, payload);
    else await api.post('/entities', payload);
    ElMessage.success('已保存');
    dialog.value = false;
    await load();
    await meta.load(true);
  } finally { saving.value = false; }
}
async function onDelete(row) {
  const r = await ElMessageBox.confirm(`删除主体「${row.name}」？`, '提示', { type: 'warning' }).catch(() => false);
  if (!r) return;
  await api.delete(`/entities/${row.id}`);
  ElMessage.success('已删除');
  await load();
  await meta.load(true);
}

onMounted(async () => { await meta.load(); load(); });
</script>
