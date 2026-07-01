<template>
  <div class="page">
    <el-page-header :content="isEdit ? '编辑案件' : '新增案件'" @back="router.back()" style="margin-bottom:16px" />
    <el-card shadow="never" v-loading="loading">
      <el-form :model="form" label-width="120px" style="max-width:760px">
        <el-divider content-position="left">当事人 & 主体</el-divider>
        <el-form-item label="诉讼主体(原告)">
          <el-select v-model="form.entity_id" placeholder="选择标准主体" filterable clearable
            style="width:100%" @change="onEntityChange">
            <el-option v-for="e in meta.entities" :key="e.id" :label="`${e.name}（${e.city}）`" :value="e.id" />
          </el-select>
          <div class="muted" style="font-size:12px">没有合适主体？去「主体管理」新增。</div>
        </el-form-item>
        <el-form-item label="城市">
          <el-select v-model="form.city" placeholder="城市" style="width:200px">
            <el-option v-for="c in meta.cities" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="被告">
          <el-input v-model="form.defendant" placeholder="如：刘炅、欧佳欣" />
        </el-form-item>
        <el-form-item label="当事人名称">
          <el-input v-model="form.parties" placeholder="完整写法，如 XX公司VS刘炅" />
          <div class="muted" style="font-size:12px">留空会自动用「主体 VS 被告」拼。</div>
        </el-form-item>

        <el-divider content-position="left">诉讼信息</el-divider>
        <el-form-item label="案号"><el-input v-model="form.case_no" placeholder="如（2024）粤0305民初..." /></el-form-item>
        <el-form-item label="案由">
          <el-select v-model="form.cause" placeholder="案由" filterable allow-create style="width:240px">
            <el-option v-for="c in meta.causes" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="法院"><el-input v-model="form.court" placeholder="受理法院" /></el-form-item>
        <el-form-item label="承办法官/联系方式">
          <el-input v-model="form.judge_contact" type="textarea" :rows="2" placeholder="法官、助理、联系电话等" />
        </el-form-item>

        <el-divider content-position="left">金额与收款</el-divider>
        <el-form-item label="诉讼金额(元)">
          <el-input-number v-model="form.amount" :min="0" :precision="2" :controls="false" style="width:240px" />
          <span class="muted" style="margin-left:8px;font-size:12px">诉求标的额,选填</span>
        </el-form-item>
        <el-form-item label="法院支持金额(元)">
          <el-input-number v-model="form.awarded_amount" :min="0" :precision="2" :controls="false" style="width:240px" />
          <span class="muted" style="margin-left:8px;font-size:12px">判决/调解实际支持,选填</span>
        </el-form-item>
        <el-form-item label="是否完成收款">
          <el-switch v-model="form.collected" active-text="已收款" inactive-text="未收款" inline-prompt
            style="--el-switch-on-color:#05ffa1;--el-switch-off-color:#3c456b" />
        </el-form-item>
        <el-form-item label="诉讼成本(元)">
          <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end">
            <div>
              <div class="muted" style="font-size:12px;margin-bottom:2px">诉讼费</div>
              <el-input-number v-model="form.court_fee" :min="0" :precision="2" :controls="false" style="width:140px" />
            </div>
            <div>
              <div class="muted" style="font-size:12px;margin-bottom:2px">律师费</div>
              <el-input-number v-model="form.lawyer_fee" :min="0" :precision="2" :controls="false" style="width:140px" />
            </div>
            <div>
              <div class="muted" style="font-size:12px;margin-bottom:2px">开庭费</div>
              <el-input-number v-model="form.hearing_fee" :min="0" :precision="2" :controls="false" style="width:140px" />
            </div>
            <div style="padding-bottom:4px;color:var(--neon-cyan)">合计 ¥{{ costTotal }}</div>
          </div>
        </el-form-item>

        <el-divider content-position="left">状态 & 备注</el-divider>
        <el-form-item label="案件状态">
          <el-select v-model="form.status" placeholder="标准状态" style="width:240px">
            <el-option v-for="s in meta.statuses" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" />
        </el-form-item>

        <el-divider content-position="left" v-if="!isEdit">初始进展(选填)</el-divider>
        <el-form-item label="进展记录" v-if="!isEdit">
          <div style="width:100%">
            <div v-for="(p, i) in form.progress" :key="i" style="display:flex;gap:8px;margin-bottom:8px">
              <el-input v-model="p.date" placeholder="日期" style="width:130px" />
              <el-input v-model="p.content" placeholder="进展内容" />
              <el-button :icon="Delete" @click="form.progress.splice(i, 1)" />
            </div>
            <el-button :icon="Plus" @click="form.progress.push({ date: '', content: '' })">添加一条进展</el-button>
            <div class="muted" style="font-size:12px">编辑已有案件时，进展在详情页里加。</div>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
          <el-button @click="router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Plus, Delete } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import api from '../api';
import { useMeta } from '../store';

const route = useRoute();
const router = useRouter();
const meta = useMeta();
const isEdit = computed(() => !!route.params.id);
const loading = ref(false);
const saving = ref(false);

const form = reactive({
  entity_id: null, city: '', defendant: '', parties: '', case_no: '', cause: '服务合同纠纷',
  court: '', judge_contact: '', amount: null, status: '待起诉', remark: '',
  awarded_amount: null, collected: false, court_fee: null, lawyer_fee: null, hearing_fee: null,
  progress: [{ date: '', content: '' }],
});

const costTotal = computed(() =>
  ((form.court_fee || 0) + (form.lawyer_fee || 0) + (form.hearing_fee || 0)).toFixed(2));

function onEntityChange(id) {
  const e = meta.entities.find(x => x.id === id);
  if (e) form.city = e.city;
}

async function onSave() {
  saving.value = true;
  try {
    const entity = meta.entities.find(x => x.id === form.entity_id);
    const plaintiff = entity ? entity.name : '';
    let parties = form.parties.trim();
    if (!parties && plaintiff) parties = form.defendant ? `${plaintiff}VS${form.defendant}` : plaintiff;
    const payload = { ...form, plaintiff, parties };
    if (isEdit.value) {
      delete payload.progress;
      await api.put(`/cases/${route.params.id}`, payload);
      ElMessage.success('已保存');
      router.push(`/cases/${route.params.id}`);
    } else {
      payload.progress = form.progress.filter(p => p.content);
      const d = await api.post('/cases', payload);
      ElMessage.success('已新增');
      router.push(`/cases/${d.id}`);
    }
  } finally { saving.value = false; }
}

onMounted(async () => {
  await meta.load();
  if (isEdit.value) {
    loading.value = true;
    try {
      const c = await api.get(`/cases/${route.params.id}`);
      for (const k of ['entity_id', 'city', 'defendant', 'parties', 'case_no', 'cause', 'court',
        'judge_contact', 'amount', 'status', 'remark',
        'awarded_amount', 'court_fee', 'lawyer_fee', 'hearing_fee']) form[k] = c[k];
      form.collected = c.collected === 1;
    } finally { loading.value = false; }
  }
});
</script>
