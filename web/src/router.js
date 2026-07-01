import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  { path: '/login', name: 'login', component: () => import('./views/Login.vue'), meta: { public: true } },
  {
    path: '/',
    component: () => import('./views/Layout.vue'),
    children: [
      { path: '', redirect: '/dashboard' },
      { path: 'dashboard', name: 'dashboard', component: () => import('./views/Dashboard.vue') },
      { path: 'cases', name: 'cases', component: () => import('./views/CaseList.vue') },
      { path: 'cases/new', name: 'case-new', component: () => import('./views/CaseForm.vue'), meta: { admin: true } },
      { path: 'cases/:id', name: 'case-detail', component: () => import('./views/CaseDetail.vue') },
      { path: 'cases/:id/edit', name: 'case-edit', component: () => import('./views/CaseForm.vue'), meta: { admin: true } },
      { path: 'entities', name: 'entities', component: () => import('./views/Entities.vue'), meta: { admin: true } },
    ],
  },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!to.meta.public && !token) return { name: 'login' };
  if (to.meta.admin && user?.role !== 'admin') return { name: 'cases' };
  if (to.name === 'login' && token) return { name: 'dashboard' };
  return true;
});

export default router;
