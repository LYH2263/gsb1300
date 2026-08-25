/**
 * 认证工具函数
 */

// 检查用户是否已登录
export function isAuthenticated() {
    if (typeof window === 'undefined') return false;
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    return !!(token && user);
}

// 检查用户是否是管理员
export function isAdmin() {
    if (typeof window === 'undefined') return false;
    try {
        const userStr = localStorage.getItem('user');
        if (!userStr) return false;
        const user = JSON.parse(userStr);
        return ['ADMIN', 'OPERATOR', 'AUDITOR'].includes(user.role);
    } catch (e) {
        return false;
    }
}

// 获取当前用户信息
export function getCurrentUser() {
    if (typeof window === 'undefined') return null;
    try {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    } catch (e) {
        return null;
    }
}

// 清除认证信息
export function clearAuth() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('adminRole');
    localStorage.removeItem('userName'); // 清除可能的旧键名
};

// 保存认证信息
export const saveAuth = (token, user) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    
    // 如果是普通客户，清除可能残留的管理员角色
    if (user.role === 'CLIENT') {
        localStorage.removeItem('adminRole');
    } else {
        localStorage.setItem('adminRole', user.role);
    }
};

// 检查token是否过期（简单检查）
export function isTokenExpired() {
    if (typeof window === 'undefined') return true;
    const token = localStorage.getItem('token');
    if (!token) return true;
    
    try {
        // JWT token格式: header.payload.signature
        const payload = token.split('.')[1];
        if (!payload) return true;
        
        const decoded = JSON.parse(atob(payload));
        if (!decoded.exp) return false; // 如果没有过期时间，认为未过期
        
        const exp = decoded.exp * 1000; // 转换为毫秒
        const now = Date.now();
        
        // 添加5秒的缓冲时间，避免边界情况
        return now >= (exp - 5000);
    } catch (e) {
        console.error('Token解析失败:', e);
        return true;
    }
}
