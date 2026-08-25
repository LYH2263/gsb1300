import axios from 'axios';
import { clearAuth, isTokenExpired } from './auth';

export const API_BASE = 'http://localhost:61300';

// 创建axios实例
const api = axios.create({
    baseURL: API_BASE,
    timeout: 10000,
});

// 请求拦截器 - 添加认证token与Request-ID
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        
        // 添加 Request-ID 用于调试追踪
        if (typeof window !== 'undefined') {
            const requestId = Math.random().toString(36).substr(2, 9);
            config.headers['X-Request-ID'] = requestId;
        }

        // 检查token是否过期
        if (token && isTokenExpired()) {
            console.warn('Token已过期，清除认证信息');
            clearAuth();
            if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
                window.location.href = window.location.pathname.includes('/admin') ? '/admin/login' : '/login';
            }
            return Promise.reject(new Error('Token已过期，请重新登录'));
        }
        
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 响应拦截器 - 统一错误处理
api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        const status = error.response?.status;
        const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
        
        if (status === 401) {
            // 未授权，清除token并跳转登录
            console.error('401 未授权：', error.response?.data?.detail);
            clearAuth();
            if (typeof window !== 'undefined' && !pathname.includes('/login')) {
                const loginPath = pathname.includes('/admin') ? '/admin/login' : '/login';
                window.location.href = loginPath;
            }
        } else if (status === 403) {
            // 权限不足：不执行退出逻辑，由页面自行处理
            console.error('403 权限不足：', error.response?.data?.detail);
        } else if (status === 404) {
            console.error('404 资源不存在：', error.response?.data?.detail);
        } else if (status >= 500) {
            console.error('服务器错误：', error.response?.data?.detail);
        }
        
        return Promise.reject(error);
    }
);

export default api;

// 辅助函数：获取详细错误消息
export function getErrorMessage(error) {
    if (error.response?.data?.detail) {
        const detail = error.response.data.detail;
        if (Array.isArray(detail)) {
            return detail.map(d => {
                const field = d.loc && d.loc.length > 0 ? d.loc[d.loc.length - 1] : '数据';
                return `${field}: ${d.msg}`;
            }).join('; ');
        }
        return detail;
    }
    
    if (error.message === 'Network Error') {
        return '网络连接失败，请检查后端服务是否启动';
    }
    
    return error.message || '操作失败，请重试';
}
