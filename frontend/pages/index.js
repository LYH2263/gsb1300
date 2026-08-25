import { useState } from 'react';
import Link from 'next/link';
import { Car, ShieldCheck, ClipboardCheck, LifeBuoy, MessageSquare, Phone, ChevronRight, Star, ArrowRight } from 'lucide-react';
import Layout from '../components/Layout';
import { motion } from 'framer-motion';
import ConfirmModal from '../components/ConfirmModal';
import { normalizePlateInput } from '../lib/plate';

export default function Home() {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [plate, setPlate] = useState('');
    const insuranceTypes = [
        { title: '交强险', badge: '国家强制', desc: '法律强制购买，提供基础保障', price: '¥950起', color: 'blue' },
        { title: '全能商业险', badge: '热门推荐', desc: '包含三者、车损等全方位护航', price: '¥2400起', color: 'indigo' },
        { title: '高配尊享险', badge: '额度更高', desc: '更高保额，专享极速理赔通道', price: '¥4800起', color: 'purple' },
    ];

    const features = [
        { title: '理赔报案', icon: <LifeBuoy className="text-orange-600" />, desc: '报案简单，极速理赔', link: '/claims' },
        { title: '理赔指南', icon: <ClipboardCheck className="text-green-600" />, desc: '流程清晰，一目了然', link: '/help' },
        { title: '常见问题', icon: <MessageSquare className="text-blue-600" />, desc: '您想知道的都在这里', link: '/help' },
    ];

    return (
        <Layout>
            <div className="space-y-16 pb-20">
                {/* Hero Section with Quick Quote */}
                <section className="relative py-10 md:py-20 overflow-hidden">
                    <div className="absolute top-0 right-0 -z-10 w-1/2 h-full bg-gradient-to-l from-blue-50 to-transparent blur-3xl opacity-50"></div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                        <div className="space-y-8">
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                                <span className="text-blue-600 font-black tracking-widest text-sm uppercase">CareInsure 车险专家</span>
                                <h1 className="text-5xl md:text-7xl font-black tracking-tighter leading-tight mt-4">
                                    让您的驾驶 <br />
                                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">更少担忧</span>
                                </h1>
                                <p className="text-xl text-gray-500 mt-6 max-w-lg leading-relaxed">
                                    全方位车险保障，极速报价 30 秒，告别繁琐流程。
                                </p>
                            </motion.div>
                            <div className="flex gap-4">
                                <Link href="/quote" className="btn-primary px-10 py-4 text-lg">立即计价</Link>
                                <Link href="/help" className="flex items-center gap-2 font-bold px-8 hover:text-blue-600 transition-all">理赔指南 <ArrowRight size={18} /></Link>
                            </div>
                        </div>

                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-8 bg-white/40 shadow-2xl space-y-6">
                            <h3 className="text-2xl font-black">快捷报价入口</h3>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase">车牌号码</label>
                                    <input
                                        className="input-field w-full text-lg font-bold"
                                        placeholder="例如：粤B·88888"
                                        value={plate}
                                        onChange={(e) => setPlate(e.target.value)}
                                        onBlur={(e) => setPlate(normalizePlateInput(e.target.value))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-400 uppercase">行驶城市</label>
                                    <select className="input-field w-full">
                                        <option>深圳</option>
                                        <option>广州</option>
                                        <option>上海</option>
                                        <option>北京</option>
                                    </select>
                                </div>
                                <Link
                                    href={{
                                        pathname: '/quote',
                                        query: { plate: normalizePlateInput(plate) }
                                    }}
                                    className="btn-primary w-full py-4 block text-center text-lg font-black shadow-blue-200"
                                >
                                    开始极速报价
                                </Link>
                                <p className="text-center text-[10px] text-gray-400">点击报价即代表您同意《隐私保护条款》</p>
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* Insurance Type Recommendation */}
                <section className="space-y-8">
                    <div className="text-center space-y-2">
                        <h2 className="text-3xl font-black">车险产品推荐</h2>
                        <p className="text-gray-500">根据车主口碑与保费性价比为您精心挑选</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {insuranceTypes.map((type, i) => (
                            <div key={i} className="glass-card p-8 group hover:-translate-y-2 transition-all cursor-pointer border-2 border-transparent hover:border-blue-500">
                                <div className={`text-[10px] w-fit px-2 py-0.5 rounded-full font-black uppercase tracking-wider mb-4 ${type.color === 'blue' ? 'bg-blue-100 text-blue-600' :
                                    type.color === 'indigo' ? 'bg-indigo-100 text-indigo-600' : 'bg-purple-100 text-purple-600'
                                    }`}>
                                    {type.badge}
                                </div>
                                <h3 className="text-2xl font-black mb-2">{type.title}</h3>
                                <p className="text-sm text-gray-500 leading-relaxed mb-8">{type.desc}</p>
                                <div className="flex justify-between items-end">
                                    <div>
                                        <span className="text-xs text-gray-400">参考价</span>
                                        <div className="text-2xl font-black text-gray-900">{type.price}</div>
                                    </div>
                                    <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                        <ChevronRight />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Grid Sections: Activities, Reviews, Guides */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        <h3 className="text-2xl font-black">热门活动</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="relative h-48 rounded-3xl overflow-hidden group shadow-xl">
                                <div className="absolute inset-0 bg-blue-600"></div>
                                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?ixlib=rb-1.2.1&auto=format&fit=crop&w=400&q=80')] bg-cover opacity-30 group-hover:scale-110 transition-transform duration-500"></div>
                                <div className="absolute inset-0 p-8 flex flex-col justify-end text-white">
                                    <h4 className="text-xl font-bold">新车首保福利</h4>
                                    <p className="text-sm opacity-80 mt-1">立享 200 元现金折扣 + 精品洗车券</p>
                                </div>
                            </div>
                            <div className="relative h-48 rounded-3xl overflow-hidden group shadow-xl">
                                <div className="absolute inset-0 bg-indigo-600"></div>
                                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?ixlib=rb-1.2.1&auto=format&fit=crop&w=400&q=80')] bg-cover opacity-30 group-hover:scale-110 transition-transform duration-500"></div>
                                <div className="absolute inset-0 p-8 flex flex-col justify-end text-white">
                                    <h4 className="text-xl font-bold">安全驾驶回馈</h4>
                                    <p className="text-sm opacity-80 mt-1">一年内无事故续保，保费直降 15%</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                            {features.map((f, i) => (
                                <Link key={i} href={f.link} className="glass-card p-6 hover:bg-white/95 transition-colors">
                                    <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">{f.icon}</div>
                                    <h4 className="font-bold">{f.title}</h4>
                                    <p className="text-xs text-gray-500 mt-1">{f.desc}</p>
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-8">
                        <h3 className="text-2xl font-black">真实评价</h3>
                        <div className="space-y-4">
                            {[
                                { name: '张智明', role: '特斯拉 Model 3 车主', comment: '报价很透明，理赔客服响应也很快，真的很方便！' },
                                { name: '李晓青', role: '奔驰 C级 车主', comment: '对比了好几家，这家的服务体验最好，强烈推荐。' }
                            ].map((review, i) => (
                                <div key={i} className="glass-card p-6 space-y-3">
                                    <div className="flex gap-1 text-yellow-400">
                                        {[...Array(5)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
                                    </div>
                                    <p className="text-sm text-gray-600 italic">“{review.comment}”</p>
                                    <div className="flex items-center gap-3 pt-2">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-[10px]">{review.name[0]}</div>
                                        <div>
                                            <div className="text-xs font-black">{review.name}</div>
                                            <div className="text-[10px] text-gray-400">{review.role}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="glass-card p-8 bg-gradient-to-br from-gray-900 to-gray-800 text-white space-y-4 shadow-xl">
                            <h4 className="text-xl font-bold">需要帮助？</h4>
                            <p className="text-xs opacity-60">我们的保险专家 7×24 小时在线为您解答投保及理赔问题。</p>
                            <div className="flex gap-3">
                                <button
                                    className="flex-1 py-3 bg-white text-gray-900 rounded-xl text-xs font-black flex items-center justify-center gap-2 hover:bg-gray-100 transition-colors"
                                    onClick={() => setIsChatOpen(true)}
                                >
                                    <MessageSquare size={16} /> 在线客服
                                </button>
                                <a
                                    href="tel:400888888"
                                    className="p-3 bg-white/10 rounded-xl hover:bg-white/20 transition-colors"
                                    title="拨打电话"
                                >
                                    <Phone size={16} />
                                </a>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* Floating Customer Service */}
            <div className="fixed bottom-8 right-8 z-50 flex flex-col gap-4">
                <a
                    href="tel:400888888"
                    className="w-14 h-14 bg-white shadow-2xl rounded-full flex items-center justify-center text-gray-600 hover:text-blue-600 transition-all group"
                >
                    <Phone />
                    <span className="absolute right-full mr-4 bg-gray-900 text-white px-3 py-1 rounded-lg text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">咨询：400-888-888</span>
                </a>
                <button
                    className="w-14 h-14 bg-blue-600 shadow-2xl rounded-full shadow-blue-500/50 flex items-center justify-center text-white hover:scale-110 active:scale-90 transition-all pointer-events-auto"
                    onClick={() => setIsChatOpen(true)}
                >
                    <MessageSquare fill="white" />
                </button>
            </div>

            <ConfirmModal
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                onConfirm={() => setIsChatOpen(false)}
                title="在线客服正在接入"
                message="正在为您转接高级保险顾问，请稍候。我们的平均接入时间约为 30 秒。"
                type="info"
            />
        </Layout>
    );
}
