import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Phone, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '../components/Toast';
import api, { getErrorMessage } from '../lib/api';
import { saveAuth } from '../lib/auth';

export default function LoginPage() {
    const router = useRouter();
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const { show: showToast } = useToast();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post('/login', { phone, password });
            const { access_token, user } = res.data;
            
            // 保存token和用户信息
            saveAuth(access_token, user);
            
            // 根据用户角色跳转到对应界面
            if (user.role === 'ADMIN' || user.role === 'OPERATOR' || user.role === 'AUDITOR') {
                localStorage.setItem('adminRole', user.role);
                router.push('/admin');
            } else {
                router.push('/');
            }
        } catch (error) {
            showToast(getErrorMessage(error), 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 bg-[url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=2000')] bg-cover bg-center">
            <div className="absolute inset-0 bg-white/40 backdrop-blur-xl"></div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md relative"
            >
                <div className="glass-card p-10 space-y-8 shadow-[0_20px_50px_rgba(0,0,0,0.1)] border-white/60">
                    <div className="text-center space-y-2">
                        <h1 className="text-4xl font-black text-gray-900 tracking-tight">欢迎回来</h1>
                        <p className="text-sm text-gray-500 font-medium">请登录您的车辆保险账户</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-4">
                            <div className="relative group">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                                <input
                                    type="tel"
                                    placeholder="手机号码"
                                    required
                                    className="w-full bg-white/50 border-2 border-transparent focus:border-blue-500 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-medium text-gray-800"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                            </div>

                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="登录密码"
                                    required
                                    className="w-full bg-white/50 border-2 border-transparent focus:border-blue-500 rounded-2xl py-4 pl-12 pr-12 outline-none transition-all font-medium text-gray-800"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-xs font-bold">
                            <label className="flex items-center gap-2 cursor-pointer group">
                                <div className="w-4 h-4 rounded border-2 border-gray-300 group-hover:border-blue-500 transition-colors flex items-center justify-center">
                                    <div className="w-2 h-2 bg-blue-600 rounded-sm scale-0 group-hover:scale-100 transition-transform"></div>
                                </div>
                                <span className="text-gray-500">记住我</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-gray-900 text-white rounded-2xl py-4 font-black flex items-center justify-center gap-3 hover:bg-black transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100 shadow-xl shadow-gray-200"
                        >
                            {loading ? (
                                <Loader2 className="animate-spin" size={20} />
                            ) : (
                                <>登录账号 <ArrowRight size={20} /></>
                            )}
                        </button>
                    </form>

                    <div className="pt-6 border-t border-gray-100 text-center">
                        <p className="text-sm text-gray-500 font-medium">
                            还没有账号？{' '}
                            <Link href="/register" className="text-blue-600 font-bold hover:underline underline-offset-4">
                                立即注册
                            </Link>
                        </p>
                    </div>
                </div>

                <p className="mt-8 text-center text-xs text-gray-400 font-medium">
                    登录即代表您同意{' '}
                    <Link href="#" className="underline">用户协议</Link> 和{' '}
                    <Link href="#" className="underline">隐私政策</Link>
                </p>
            </motion.div>
        </div>
    );
}
