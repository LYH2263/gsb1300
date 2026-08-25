import { useState, useMemo } from 'react';
import Layout from '../components/Layout';
import { Search, ChevronDown, MessageSquare, Phone, BookOpen, ShieldCheck, CreditCard, HelpCircle, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function HelpPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedIds, setExpandedIds] = useState(new Set());
    const [showChat, setShowChat] = useState(false);
    const [showBook, setShowBook] = useState(false);

    const faqs = [
        {
            category: '投保指南',
            icon: <ShieldCheck size={18} className="text-blue-500" />,
            questions: [
                { id: '1-1', q: '如何在线购买车险？', a: '您可以通过首页的“立即报价”进入，录入车辆信息并选择险种方案，最后在线支付即可完成投保。' },
                { id: '1-2', q: '身份证过期了还能投保吗？', a: '为了保证合法权益，建议您先更新身份证。部分情况下支持临时身份证投保。' },
                { id: '1-3', q: '可以为他人名下的车辆投保吗？', a: '可以，但投保人需获得车主授权，且部分优惠政策可能受限。' }
            ]
        },
        {
            category: '理赔服务',
            icon: <HelpCircle size={18} className="text-orange-500" />,
            questions: [
                { id: '2-1', q: '发生意外后如何报案？', a: '请第一时间拨打报警电话并保护现场，随后点击本平台的“理赔报案”上传事故材料。建议拍摄事故全景及车辆受损细节。' },
                { id: '2-2', q: '理赔款多久能到账？', a: '事实清楚、案件简单的案件，通常在结案后 1-3 个工作日内到账。' },
                { id: '2-3', q: '异地发生事故如何理赔？', a: '我们支持全国联保。您可通过平台在线报案，系统会指派最近的查勘专员。' }
            ]
        },
        {
            category: '保单与续保',
            icon: <CreditCard size={18} className="text-green-500" />,
            questions: [
                { id: '3-1', q: '如何修改保单信息？', a: '您可以进入“保单中心”，选择对应的保单点击“保单批改”，即可在线申请修改联系方式、地址等信息。' },
                { id: '3-2', q: '保单到期前多久可以续保？', a: '通常在保单到期前 30-90 天可以开始办理续保，建议尽早办理以防脱保。' },
                { id: '3-3', q: '电子保单有法律效力吗？', a: '电子保单与纸质保单具有同等法律效力，您可以在保单中心随时下载并打印。' }
            ]
        }
    ];

    const terms = [
        { title: '交强险', desc: '全称“机动车交通事故责任强制保险”，国家强制要求购买。' },
        { title: '三者险', desc: '即“机动车第三者责任保险”，用于赔付事故中对方的损失。' },
        { title: '车损险', desc: '即“机动车损失保险”，用于赔付自己车辆的维修费用。' },
        { title: '不计免赔', desc: '一种附加险，让保险公司全额赔偿，不扣除免赔额。' },
        { title: '绝对免赔', desc: '发生事故时需由车主自行承担的固定金额。' },
    ];

    const filteredFaqs = useMemo(() => {
        if (!searchQuery.trim()) return faqs;
        return faqs.map(cat => ({
            ...cat,
            questions: cat.questions.filter(q =>
                q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
                q.a.toLowerCase().includes(searchQuery.toLowerCase())
            )
        })).filter(cat => cat.questions.length > 0);
    }, [searchQuery]);

    const toggleQuestion = (id) => {
        const next = new Set(expandedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setExpandedIds(next);
    };

    return (
        <Layout>
            <div className="max-w-4xl mx-auto space-y-12 pb-20 text-gray-900">
                {/* Hero Section */}
                <section className="text-center space-y-6 py-16 relative">
                    <div className="absolute inset-0 -z-10 bg-gradient-to-b from-blue-50/50 to-transparent rounded-full blur-3xl opacity-50 scale-150"></div>
                    <h1 className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-gray-900 via-blue-800 to-gray-900 leading-tight">
                        您好，需要什么帮助？
                    </h1>
                    <div className="relative max-w-2xl mx-auto group">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-blue-500 transition-colors" />
                        <input
                            className="w-full bg-white border-2 border-transparent focus:border-blue-500 shadow-2xl shadow-blue-500/10 rounded-[2rem] py-6 pl-16 pr-6 outline-none transition-all text-xl font-medium"
                            placeholder="搜索您遇到的问题（如：理赔、续保）..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                </section>

                {/* Quick Access Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        { title: '新手宝典', desc: '保险术语百科', icon: <BookOpen />, color: 'blue', onClick: () => setShowBook(true) },
                        { title: '在线客服', desc: '7×24小时在线', icon: <MessageSquare />, color: 'green', onClick: () => setShowChat(true) },
                        { title: '电话人工', desc: '紧急专员直连', icon: <Phone />, color: 'orange', onClick: () => window.location.href = 'tel:400888888' }
                    ].map((card, i) => (
                        <motion.div
                            key={i}
                            whileHover={{ y: -8 }}
                            onClick={card.onClick}
                            className="glass-card p-8 text-center space-y-4 cursor-pointer relative group overflow-hidden border-2 border-transparent hover:border-white/50"
                        >
                            <div className={`w-14 h-14 bg-${card.color}-50 text-${card.color}-600 rounded-2xl flex items-center justify-center mx-auto transition-transform group-hover:scale-110 group-hover:rotate-3`}>
                                {card.icon}
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-black text-gray-900 leading-none">{card.title}</h4>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{card.desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* FAQ Accordion */}
                <div className="space-y-12">
                    {filteredFaqs.length > 0 ? (
                        filteredFaqs.map((cat, i) => (
                            <div key={i} className="space-y-6">
                                <div className="flex items-center gap-3 pl-2">
                                    <div className="p-2 bg-gray-100 rounded-lg">{cat.icon}</div>
                                    <h3 className="text-xl font-black text-gray-900">{cat.category}</h3>
                                </div>
                                <div className="space-y-4">
                                    {cat.questions.map((item) => (
                                        <div key={item.id} className="glass-card overflow-hidden transition-all hover:bg-white/90 shadow-sm hover:shadow-md">
                                            <button
                                                onClick={() => toggleQuestion(item.id)}
                                                className="w-full p-6 flex justify-between items-center text-left transition-colors hover:bg-gray-50/50"
                                            >
                                                <span className="font-extrabold text-gray-800">{item.q}</span>
                                                <motion.div
                                                    animate={{ rotate: expandedIds.has(item.id) ? 180 : 0 }}
                                                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                                >
                                                    <ChevronDown className="text-gray-400" size={20} />
                                                </motion.div>
                                            </button>
                                            <AnimatePresence>
                                                {expandedIds.has(item.id) && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: "auto", opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        transition={{ duration: 0.3, ease: "easeInOut" }}
                                                    >
                                                        <div className="px-6 pb-6 text-sm text-gray-500 leading-relaxed font-medium">
                                                            <div className="pt-4 border-t border-gray-100/50">
                                                                {item.a}
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="glass-card p-20 text-center space-y-6 border-dashed border-2 border-gray-200">
                            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                                <Search size={40} />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-xl font-black text-gray-900">未找到相关结果</h3>
                                <p className="text-sm text-gray-400">试试换个关键词，或者直接咨询人工客服。</p>
                            </div>
                            <button onClick={() => setSearchQuery('')} className="btn-primary px-8">清除搜索</button>
                        </div>
                    )}
                </div>

                {/* Footer Assistance */}
                <div className="glass-card p-8 bg-gradient-to-br from-gray-900 to-blue-950 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
                    <div className="space-y-1 text-center md:text-left">
                        <h4 className="text-lg font-black">还没解决您的问题？</h4>
                        <p className="opacity-60 text-xs">我们的理赔专家及客服人员为您提供一对一专业服务。</p>
                    </div>
                    <div className="flex gap-4">
                        <button onClick={() => setShowChat(true)} className="px-6 py-3 bg-white text-gray-900 rounded-xl text-xs font-black shadow-lg hover:bg-gray-100 transition-all active:scale-95">在线咨询</button>
                        <a href="tel:400888888" className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-black transition-all">拨打热线</a>
                    </div>
                </div>
            </div>

            {/* Beginner's Book Modal */}
            <AnimatePresence>
                {showBook && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="glass-card max-w-lg w-full p-8 space-y-6 shadow-2xl border-white/30"
                        >
                            <div className="flex justify-between items-center">
                                <h3 className="text-2xl font-black flex items-center gap-2">
                                    <BookOpen className="text-blue-600" /> 新手宝典
                                </h3>
                                <button onClick={() => setShowBook(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={20} /></button>
                            </div>
                            <div className="grid grid-cols-1 gap-4 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">
                                {terms.map((term, i) => (
                                    <div key={i} className="p-5 bg-gray-50 rounded-2xl space-y-2 border border-transparent hover:border-blue-100 transition-all">
                                        <div className="font-black text-blue-600 flex items-center gap-2">
                                            <Check size={14} /> {term.title}
                                        </div>
                                        <p className="text-sm text-gray-500 leading-relaxed">{term.desc}</p>
                                    </div>
                                ))}
                            </div>
                            <button onClick={() => setShowBook(false)} className="btn-primary w-full py-4 uppercase font-black tracking-widest text-sm">我知道了</button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Chat Simulation Popup */}
            <AnimatePresence>
                {showChat && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 100 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 100 }}
                        className="fixed bottom-8 right-8 z-[60] w-96 glass-card shadow-2xl border-white/40 overflow-hidden"
                    >
                        <div className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center"><MessageSquare size={20} /></div>
                                <div>
                                    <h5 className="font-black text-sm">在线专家 - 小保</h5>
                                    <p className="text-[10px] opacity-70">正在为您服务...</p>
                                </div>
                            </div>
                            <button onClick={() => setShowChat(false)} className="hover:bg-white/10 p-2 rounded-full transition-colors"><X size={20} /></button>
                        </div>
                        <div className="h-96 p-6 flex flex-col justify-end gap-4 overflow-y-auto bg-gray-50/30">
                            <div className="bg-white p-4 rounded-2xl rounded-bl-none shadow-sm max-w-[80%]">
                                <p className="text-xs font-medium text-gray-700 leading-relaxed text-blue-600">您好！我是您的保险管家小保，请问有什么可以帮您的？您可以直接输入问题，我会第一时间为您解答。</p>
                            </div>
                        </div>
                        <div className="p-4 bg-white border-t border-gray-100">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    // Simulated send
                                }}
                                className="flex gap-2 p-1 bg-gray-50 rounded-2xl"
                            >
                                <input
                                    placeholder="说点什么..."
                                    className="flex-1 bg-transparent px-4 py-2 text-xs outline-none"
                                />
                                <button type="submit" className="bg-blue-600 text-white p-2 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">
                                    <X size={16} className="rotate-45" />
                                </button>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </Layout>
    );
}
