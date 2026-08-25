import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import api from '../lib/api';
import Layout from '../components/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, CreditCard, Smartphone, CheckCircle2, Clock, ChevronLeft } from 'lucide-react';
import { useToast } from '../components/Toast';
import { MANDATORY_FEE, formatPremium } from '../lib/premium';

const API_BASE = 'http://localhost:61300';

export default function CheckoutPage() {
    const router = useRouter();
    const { show: showToast } = useToast();
    const { amount = '3,520.00', plate = '粤B·88888' } = router.query;
    const amountText = Array.isArray(amount) ? amount[0] : amount;
    const plateText = Array.isArray(plate) ? plate[0] : plate;
    const totalPremium = Number.parseFloat(String(amountText).replace(/,/g, '')) || 0;
    const premium = Math.max(Number((totalPremium - MANDATORY_FEE).toFixed(2)), 0);

    const [timeLeft, setTimeLeft] = useState(900); // 15 minutes
    const [paymentMethod, setPaymentMethod] = useState('wechat');
    const [status, setStatus] = useState('pending'); // pending, processing, success

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const handlePay = async () => {
        setStatus('processing');

        try {
            const pendingPolicy = localStorage.getItem('pendingPolicy');
            if (pendingPolicy) {
                const data = JSON.parse(pendingPolicy);
                let payload = data;

                // 兼容旧版 pendingPolicy: { vehicle_info, owner_info, ... }
                if (!data?.vehicle || typeof data?.total_premium !== 'number') {
                    payload = {
                        vehicle: {
                            plate_number: data?.vehicle_info?.plate_number || plateText,
                            model_name: data?.vehicle_info?.model_name || '',
                            owner_name: data?.owner_info?.name || '',
                        },
                        premium,
                        total_premium: totalPremium
                    };
                }

                if (!payload?.vehicle?.plate_number) {
                    throw new Error('缺少车牌信息，无法创建保单');
                }

                await api.post('/policies', payload);
                localStorage.removeItem('pendingPolicy');
            }

            setTimeout(() => {
                setStatus('success');
                setTimeout(() => {
                    router.push('/policies');
                }, 2500);
            }, 1500);
        } catch (error) {
            console.error('Payment/Policy creation failed:', error);
            showToast('支付过程发生异常，请重试', 'error');
            setStatus('pending');
        }
    };

    const paymentMethods = [
        { id: 'wechat', name: '微信支付', icon: <Smartphone className="text-green-500" />, desc: '推荐使用，极速支付' },
        { id: 'alipay', name: '支付宝', icon: <Smartphone className="text-blue-500" />, desc: '支持蚂蚁花呗分期' },
        { id: 'card', name: '银行卡', icon: <CreditCard className="text-gray-600" />, desc: '支持各大银行储蓄卡/信用卡' },
    ];

    if (status === 'success') {
        return (
            <Layout>
                <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-6 text-center">
                    <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', damping: 12 }}
                        className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center"
                    >
                        <CheckCircle2 size={56} />
                    </motion.div>
                    <div className="space-y-2">
                        <h2 className="text-3xl font-black">支付成功</h2>
                        <p className="text-gray-500">保单已生效，电子保单已发送至您的邮箱。</p>
                    </div>
                    <div className="text-sm text-blue-600 font-bold animate-pulse">
                        正在为您跳转至保单中心...
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="max-w-4xl mx-auto space-y-8 pb-20">
                <div className="flex items-center gap-4">
                    <button onClick={() => router.back()} className="p-2 hover:bg-white rounded-full transition-colors border-2 border-transparent hover:border-gray-100">
                        <ChevronLeft />
                    </button>
                    <h1 className="text-3xl font-black">收银台</h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left: Order Info */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="glass-card p-8 bg-gradient-to-br from-blue-600 to-indigo-700 text-white relative overflow-hidden">
                            <ShieldCheck size={120} className="absolute -right-8 -bottom-8 opacity-10" />
                            <div className="flex justify-between items-start relative z-10">
                                <div className="space-y-1">
                                    <span className="text-xs font-black uppercase tracking-widest opacity-60">待支付保费合计</span>
                                    <div className="text-5xl font-black">¥{amountText}</div>
                                </div>
                                <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl flex items-center gap-2 border border-white/20">
                                    <Clock size={16} />
                                    <span className="font-mono font-bold">{formatTime(timeLeft)}</span>
                                </div>
                            </div>
                            <div className="mt-8 pt-6 border-t border-white/10 flex gap-12 relative z-10">
                                <div>
                                    <div className="text-[10px] font-bold opacity-60 mb-1">投保车辆</div>
                                    <div className="font-black text-lg">{plateText}</div>
                                </div>
                                <div>
                                    <div className="text-[10px] font-bold opacity-60 mb-1">保险状态</div>
                                    <div className="font-black text-lg">待支付</div>
                                </div>
                            </div>
                        </div>

                        <div className="glass-card p-8 space-y-6">
                            <h3 className="text-xl font-bold">选择支付方式</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {paymentMethods.map(m => (
                                    <div
                                        key={m.id}
                                        onClick={() => setPaymentMethod(m.id)}
                                        className={`p-6 rounded-3xl border-2 transition-all cursor-pointer flex items-center gap-4 ${paymentMethod === m.id ? 'border-blue-500 bg-blue-50/50' : 'border-gray-100 hover:border-gray-200'
                                            }`}
                                    >
                                        <div className="p-3 bg-white rounded-2xl shadow-sm">{m.icon}</div>
                                        <div className="flex-1">
                                            <div className="font-bold">{m.name}</div>
                                            <div className="text-xs text-gray-400">{m.desc}</div>
                                        </div>
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === m.id ? 'border-blue-500 bg-blue-500 text-white' : 'border-gray-200'
                                            }`}>
                                            {paymentMethod === m.id && <CheckCircle2 size={14} />}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right: Summary & Pay */}
                    <div className="space-y-6 text-center">
                        <div className="glass-card p-8 space-y-6 sticky top-24">
                            <h3 className="text-lg font-bold border-b border-gray-100 pb-4">投保确认单</h3>
                            <div className="space-y-4 text-left">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-400">商业险合计</span>
                                    <span className="font-bold">¥{formatPremium(premium)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-400">交强险+车船税</span>
                                    <span className="font-bold">¥{formatPremium(MANDATORY_FEE)}</span>
                                </div>
                                <div className="border-t border-dashed border-gray-200 pt-4 flex justify-between items-end">
                                    <span className="font-bold">应付金额</span>
                                    <div className="text-2xl font-black text-blue-600">¥{amountText}</div>
                                </div>
                            </div>

                            <button
                                disabled={status === 'processing'}
                                onClick={handlePay}
                                className={`btn-primary w-full py-4 text-lg font-black shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 ${status === 'processing' ? 'opacity-70 cursor-not-allowed' : ''
                                    }`}
                            >
                                {status === 'processing' ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        正在支付...
                                    </>
                                ) : '立即支付'}
                            </button>

                            <div className="text-[10px] text-gray-400 leading-relaxed">
                                请在倒计时结束前完成支付，若支付遇到问题请咨询 <span className="text-blue-600">在线客服</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
