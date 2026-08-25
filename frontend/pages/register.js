import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Phone, Lock, User, ArrowRight, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../components/Toast';
import api, { getErrorMessage } from '../lib/api';
import { saveAuth } from '../lib/auth';

export default function RegisterPage() {
    const router = useRouter();
    const [phone, setPhone] = useState('');
    const [fullName, setFullName] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [code, setCode] = useState('');
    const [codeSent, setCodeSent] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [loading, setLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const { show: showToast } = useToast();

    useEffect(() => {
        let timer;
        if (countdown > 0) {
            timer = setTimeout(() => setCountdown(countdown - 1), 1000);
        } else {
            setCodeSent(false);
        }
        return () => clearTimeout(timer);
    }, [countdown]);


    const handleSendCode = async () => {
        if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
            showToast('请输入有效的手机号', 'error');
            return;
        }

        try {
            await api.post(`/send-code?phone=${phone}`);
            showToast('验证码已发送（Demo: 1234）', 'success');
            setCodeSent(true);
            setCountdown(60);
        } catch (error) {
            showToast(getErrorMessage(error), 'error');
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        
        if (!code) {
            showToast('请输入验证码', 'error');
            return;
        }

        if (password !== confirmPassword) {
            showToast('两次输入的密码不一致', 'error');
            return;
        }
        
        if (password.length < 6) {
            showToast('密码长度至少6位', 'error');
            return;
        }
        
        setLoading(true);
        try {
            const res = await api.post('/register', {
                phone,
                full_name: fullName,
                password,
                code
            });
            
            const { access_token, user } = res.data;
            
            // 保存token和用户信息
            saveAuth(access_token, user);
            
            setIsSuccess(true);
            
            // 2秒后自动跳转到首页
            setTimeout(() => {
                router.push('/');
            }, 2000);
        } catch (error) {
            showToast(getErrorMessage(error), 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 bg-[url('https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&q=80&w=2000')] bg-cover bg-center">
            <div className="absolute inset-0 bg-white/40 backdrop-blur-xl"></div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md relative"
            >
                <AnimatePresence mode="wait">
                    {isSuccess ? (
                        <motion.div
                            key="success"
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: -20 }}
                            className="glass-card p-10 text-center space-y-6 shadow-2xl border-white/60"
                        >
                            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-green-100">
                                <CheckCircle2 size={40} />
                            </div>
                            <div className="space-y-2">
                                <h1 className="text-3xl font-black text-gray-900">注册成功！</h1>
                                <p className="text-sm text-gray-500 font-medium">您的保险账户已创建，正在自动登录...</p>
                            </div>
                            <button
                                onClick={() => router.push('/')}
                                className="w-full bg-gray-900 text-white rounded-2xl py-4 font-black flex items-center justify-center gap-3 hover:bg-black transition-all active:scale-95 shadow-xl shadow-gray-200"
                            >
                                立即进入 <ArrowRight size={20} />
                            </button>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="form"
                            initial={{ opacity: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="glass-card p-10 space-y-8 shadow-[0_20px_50px_rgba(0,0,0,0.1)] border-white/60"
                        >
                            <div className="text-center space-y-2">
                                <h1 className="text-4xl font-black text-gray-900 tracking-tight">加入我们</h1>
                                <p className="text-sm text-gray-500 font-medium">只需几步即可享受全方位保险保障</p>
                            </div>

                            <form onSubmit={handleRegister} className="space-y-4">
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                                    <input
                                        type="text"
                                        placeholder="真实姓名"
                                        required
                                        className="w-full bg-white/50 border-2 border-transparent focus:border-blue-500 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-medium text-gray-800"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                    />
                                </div>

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

                                <div className="flex gap-3">
                                    <div className="relative group flex-1">
                                        <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                                        <input
                                            type="text"
                                            placeholder="验证码"
                                            required
                                            maxLength={6}
                                            className="w-full bg-white/50 border-2 border-transparent focus:border-blue-500 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-medium text-gray-800"
                                            value={code}
                                            onChange={(e) => setCode(e.target.value)}
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        disabled={countdown > 0}
                                        onClick={handleSendCode}
                                        className="px-6 bg-white/50 border-2 border-gray-100 rounded-2xl font-bold text-sm text-blue-600 hover:bg-blue-50 hover:border-blue-100 transition-all disabled:opacity-50 disabled:text-gray-400 min-w-[120px]"
                                    >
                                        {countdown > 0 ? `${countdown}s` : '获取验证码'}
                                    </button>
                                </div>

                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                                    <input
                                        type="password"
                                        placeholder="设置登录密码"
                                        required
                                        className="w-full bg-white/50 border-2 border-transparent focus:border-blue-500 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-medium text-gray-800"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>

                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                                    <input
                                        type="password"
                                        placeholder="确认登录密码"
                                        required
                                        className="w-full bg-white/50 border-2 border-transparent focus:border-blue-500 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-medium text-gray-800"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                </div>

                                <div className="flex items-start gap-3 pt-2 text-gray-900">
                                    <input type="checkbox" required className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                    <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                                        我已阅读并同意{' '}
                                        <Link href="#" className="text-blue-600 hover:underline">《用户服务协议》</Link>、
                                        <Link href="#" className="text-blue-600 hover:underline">《隐私权政策》</Link> 及
                                        <Link href="#" className="text-blue-600 hover:underline">《保险条款》</Link>
                                    </p>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-blue-600 text-white rounded-2xl py-4 mt-4 font-black flex items-center justify-center gap-3 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100 shadow-xl shadow-blue-200"
                                >
                                    {loading ? (
                                        <Loader2 className="animate-spin" size={20} />
                                    ) : (
                                        <>创建账户 <ArrowRight size={20} /></>
                                    )}
                                </button>
                            </form>

                            <div className="pt-6 border-t border-gray-100 text-center">
                                <p className="text-sm text-gray-500 font-medium">
                                    已有账号？{' '}
                                    <Link href="/login" className="text-blue-600 font-bold hover:underline underline-offset-4">
                                        返回登录
                                    </Link>
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
