import { defineStore } from 'pinia';
import api from './api';

export const useAuth = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    token: localStorage.getItem('token') || '',
  }),
  getters: {
    isLoggedIn: (s) => !!s.token,
    isAdmin: (s) => s.user?.role === 'admin',
  },
  actions: {
    async login(username, password) {
      const data = await api.post('/login', { username, password });
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
    },
    async logout() {
      try { await api.post('/logout'); } catch { /* ignore */ }
      this.token = '';
      this.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
  },
});

// 全局元数据(下拉项),登录后加载一次
export const useMeta = defineStore('meta', {
  state: () => ({ statuses: [], causes: [], cities: [], entities: [], loaded: false }),
  actions: {
    async load(force = false) {
      if (this.loaded && !force) return;
      const d = await api.get('/meta');
      this.statuses = d.statuses;
      this.causes = d.causes;
      this.cities = d.cities;
      this.entities = d.entities;
      this.loaded = true;
    },
  },
});
