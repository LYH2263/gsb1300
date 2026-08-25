import { useState } from 'react';
import { useRouter } from 'next/router';
import { Shield, Lock, Loader2, Phone } from 'lucide-react';
import { motion } from 'framer-motion';
import api, { getErrorMessage } from '../../lib/api';
import { saveAuth } from '../../lib/auth';
import { useToast } from '../../components/Toast';

export default function AdminLoginPage() {
    const router = useRouter();
    const { show: showToast } = useToast();
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post('/admin/login', { phone, password });
            const { access_token, user } = res.data;
            
            // 验证用户角色
            if (!['ADMIN', 'OPERATOR', 'AUDITOR'].includes(user.role)) {
                showToast('权限不足：您不是管理员用户，无法访问管理后台。', 'error');
                return;
            }
            
            // 保存认证信息
            saveAuth(access_token, user);
            router.push('/admin');
        } catch (error) {
            console.error('登录失败:', error);
            showToast(getErrorMessage(error), 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6 overflow-hidden relative">
            {/* Abstract Background Shapes */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px]"></div>
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-lg relative"
            >
                <div className="glass-card bg-white/5 border-white/10 p-12 space-y-10 shadow-2xl backdrop-blur-2xl">
                    <div className="text-center space-y-3">
                        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30 mb-4">
                            <Shield className="text-white" size={32} />
                        </div>
                        <h1 className="text-3xl font-black text-white tracking-tight">保险业务后台系统</h1>
                        <p className="text-gray-400 text-sm font-medium">请登录您的工作账号以继续访问管理面板</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-4">
                            <div className="relative group">
                                <Phone className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                                <input
                                    type="tel"
                                    placeholder="管理员手机号"
                                    required
                                    className="w-full bg-white/5 border border-white/10 focus:border-blue-500 rounded-2xl py-4 pl-14 pr-5 outline-none transition-all font-bold text-white text-sm"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                            </div>

                            <div className="relative group">
                                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                                <input
                                    type="password"
                                    placeholder="登录密码"
                                    required
                                    className="w-full bg-white/5 border border-white/10 focus:border-blue-500 rounded-2xl py-4 pl-14 pr-5 outline-none transition-all font-bold text-white text-sm"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 text-white rounded-2xl py-4 font-black flex items-center justify-center gap-3 hover:bg-blue-700 transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 shadow-xl shadow-blue-900/40 text-sm tracking-widest uppercase mt-4"
                        >
                            {loading ? (
                                <Loader2 className="animate-spin" size={20} />
                            ) : (
                                '进入系统 (Enter Portal)'
                            )}
                        </button>
                    </form>
                </div>

                <div className="mt-12 text-center text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em]">
                    Intranet Access Only • Secure Management Portal v4.0
                </div>
            </motion.div>
        </div>
    );
}
