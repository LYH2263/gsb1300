import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import api, { getErrorMessage } from '../lib/api';
import { Camera, Send, History, CheckCircle, MapPin, Phone, Info, ClipboardList, ShieldCheck, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../components/Toast';

const API_BASE = 'http://localhost:61300';

export default function ClaimsPage() {
    const { show: showToast } = useToast();
    const [activeTab, setActiveTab] = useState('new');
    const [claim, setClaim] = useState({
        policy_id: '',
        description: '',
        incident_date: new Date().toISOString().split('T')[0],
        amount_requested: ''
    });
    const [policies, setPolicies] = useState([]);
    const [claimsList, setClaimsList] = useState([]);
    const [submitted, setSubmitted] = useState(false);
    const [fileName, setFileName] = useState('');
    const [loading, setLoading] = useState(false);

    // 分页状态
    const [page, setPage] = useState(1);
    const [pageSize] = useState(3); // 历史记录卡片比较厚，每页少放点
    const [total, setTotal] = useState(0);

    const getPolicyLabel = (policy) => {
        const number = policy?.policy_number || `TR${String(policy?.id || '').padStart(8, '0')}`;
        const plate = policy?.vehicle?.plate_number || '未绑定车牌';
        return `${number} · ${plate}`;
    };

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            // 获取保单用于下拉菜单
            const policiesRes = await api.get('/policies');
            setPolicies(policiesRes.data.items || []);

            // 获取分页理赔记录
            const skip = (page - 1) * pageSize;
            const claimsRes = await api.get('/claims', {
                params: { skip, limit: pageSize }
            });
            const { items, total } = claimsRes.data;
            setClaimsList(items || []);
            setTotal(total || 0);
        } catch (err) {
            console.error('获取数据失败:', err);
        } finally {
            setLoading(false);
        }
    }, [page, pageSize]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...claim,
                policy_id: Number(claim.policy_id),
                amount_requested: Number(claim.amount_requested),
                // 后端兼容 date / datetime，这里统一传 datetime 规避格式差异
                incident_date: claim.incident_date ? `${claim.incident_date}T00:00:00` : null
            };
            await api.post('/claims', payload);
            setSubmitted(true);
            // Refresh list
            fetchData();
            setClaim({
                policy_id: '',
                description: '',
                incident_date: new Date().toISOString().split('T')[0],
                amount_requested: ''
            });
            showToast('报案提交成功', 'success');
        } catch (err) {
            console.error('Submit claim failed:', err);
            showToast(`提交理赔报案失败：${getErrorMessage(err)}`, 'error');
        }
    };

    const handleFileClick = () => {
        document.getElementById('claim-file-input').click();
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFileName(e.target.files[0].name);
        }
    };

    return (
        <Layout>
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex bg-gray-100 p-1.5 rounded-2xl w-fit mx-auto">
                    <button
                        onClick={() => { setActiveTab('new'); setSubmitted(false); }}
                        className={`px-8 py-2.5 rounded-xl font-bold transition-all ${activeTab === 'new' ? 'bg-white shadow-lg text-blue-600' : 'text-gray-500'}`}
                    >
                        新理赔报案
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`px-8 py-2.5 rounded-xl font-bold transition-all ${activeTab === 'history' ? 'bg-white shadow-lg text-blue-600' : 'text-gray-500'}`}
                    >
                        理赔进度
                    </button>
                    <button
                        onClick={() => setActiveTab('guide')}
                        className={`px-8 py-2.5 rounded-xl font-bold transition-all ${activeTab === 'guide' ? 'bg-white shadow-lg text-blue-600' : 'text-gray-500'}`}
                    >
                        理赔指南
                    </button>
                </div>

                {activeTab === 'new' && !submitted ? (
                    <div className="glass-card p-8">
                        <h2 className="text-2xl font-bold mb-6">报案信息填写</h2>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">选择保单</label>
                                    <select className="input-field w-full" value={claim.policy_id} onChange={e => setClaim({ ...claim, policy_id: e.target.value })} required>
                                        <option value="">请选择需理赔的保单</option>
                                        {policies.map(p => <option key={p.id} value={p.id}>{getPolicyLabel(p)}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">事发时间</label>
                                    <input type="date" className="input-field w-full" value={claim.incident_date} onChange={e => setClaim({ ...claim, incident_date: e.target.value })} required />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">预估损失金额 (元)</label>
                                    <input type="number" className="input-field w-full" placeholder="输入预估金额" value={claim.amount_requested} onChange={e => setClaim({ ...claim, amount_requested: e.target.value })} required />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">事故经过描述</label>
                                <textarea rows="4" className="input-field w-full" placeholder="请简述事故发生经过..." value={claim.description} onChange={e => setClaim({ ...claim, description: e.target.value })} required />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">现场照片</label>
                                <input
                                    type="file"
                                    id="claim-file-input"
                                    className="hidden"
                                    onChange={handleFileChange}
                                    accept="image/*"
                                />
                                <div
                                    onClick={handleFileClick}
                                    className="border-2 border-dashed border-gray-200 rounded-2xl p-10 text-center hover:border-blue-400 cursor-pointer transition-colors group"
                                >
                                    <Camera className="mx-auto text-gray-300 group-hover:text-blue-500 mb-2" size={32} />
                                    <p className="text-sm text-gray-400">
                                        {fileName ? `已选择: ${fileName}` : '点击上传事故现场照片，需包含车辆及环境'}
                                    </p>
                                </div>
                            </div>
                            <button type="submit" className="btn-primary w-full py-4 flex items-center justify-center gap-2">
                                <Send size={20} /> 提交报案申请
                            </button>
                        </form>
                    </div>
                ) : activeTab === 'new' && submitted ? (
                    <div className="glass-card p-16 text-center space-y-6">
                        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                            <CheckCircle size={40} />
                        </div>
                        <h2 className="text-3xl font-black">报案提交成功</h2>
                        <p className="text-gray-500 max-w-sm mx-auto">您的理赔报案已收到，我们的工作人员将在 24 小时内联系您。报案号：R{Math.floor(Math.random() * 1000000)}</p>
                        <button onClick={() => setActiveTab('history')} className="btn-primary px-10">查看处理进度</button>
                    </div>
                ) : activeTab === 'history' ? (
                    <div className="space-y-4">
                        {claimsList.length === 0 ? (
                            <div className="glass-card p-20 text-center text-gray-400">无理赔记录</div>
                        ) : (
                            <div className="space-y-4">
                                {claimsList.map(c => {
                                    const steps = ['报案受理', '查勘中', '损余核定', '支付完成'];
                                    const currentIdx = c.status === 'SUBMITTED' ? 1 : 4;
                                    return (
                                        <div key={c.id} className="glass-card p-6 space-y-6 group hover:border-blue-200 transition-all border-2 border-transparent">
                                            <div className="flex justify-between items-start">
                                                <div className="flex gap-4">
                                                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><History size={24} /></div>
                                                    <div>
                                                        <h4 className="font-black text-lg">理赔单 #{c.id}</h4>
                                                        <p className="text-sm text-gray-400 font-medium">保单号：{getPolicyLabel(policies.find(p => p.id == c.policy_id) || { id: c.policy_id })}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-2xl font-black text-gray-900 leading-none">¥{c.amount_requested.toLocaleString()}</div>
                                                    <p className="text-[10px] text-gray-400 mt-1 font-bold">预计赔付金额</p>
                                                </div>
                                            </div>

                                            {/* Progress Bar */}
                                            <div className="relative pt-4 pb-2">
                                                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-100 -translate-y-11"></div>
                                                <div className="relative flex justify-between">
                                                    {steps.map((step, idx) => (
                                                        <div key={step} className="flex flex-col items-center gap-2 relative z-10 w-24">
                                                            <div className={`w-6 h-6 rounded-full border-4 flex items-center justify-center transition-all ${idx < currentIdx ? 'bg-blue-600 border-blue-100' :
                                                                idx === currentIdx ? 'bg-white border-blue-500 animate-pulse' : 'bg-white border-gray-100'
                                                                }`}>
                                                                {idx < currentIdx && <CheckCircle size={10} className="text-white" fill="currentColor" />}
                                                            </div>
                                                            <span className={`text-[10px] font-black ${idx <= currentIdx ? 'text-gray-900' : 'text-gray-300'}`}>{step}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="bg-blue-50/50 p-4 rounded-2xl flex items-center gap-3">
                                                <Info size={14} className="text-blue-500" />
                                                <p className="text-xs text-blue-800/70 font-medium">
                                                    {c.status === 'SUBMITTED' ? '保险公司已收到您的报案，正在安排查勘员前往现场或进行线上定损。' : '理赔已结案，赔款已汇入您的预留银行账户。'}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                                
                                <Pagination 
                                    current={page}
                                    total={total}
                                    pageSize={pageSize}
                                    onChange={setPage}
                                />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                        <div className="glass-card p-8 bg-gradient-to-br from-blue-600 to-indigo-700 text-white relative overflow-hidden">
                            <ShieldCheck size={160} className="absolute -right-12 -bottom-12 opacity-10" />
                            <h3 className="text-2xl font-black mb-2 relative z-10">极速理赔指南</h3>
                            <p className="opacity-80 text-sm relative z-10">了解理赔流程，让您的保障更简单、更快捷。</p>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8 relative z-10">
                                {[
                                    { step: '1', title: '报案', desc: '事发48小时内拨打95511或在线报案' },
                                    { step: '2', title: '查勘', desc: '查勘员现场核实或线上视频查勘' },
                                    { step: '3', title: '定损', desc: '确认维修方案及损失金额' },
                                    { step: '4', title: '领款', desc: '资料齐全后闪电赔付' }
                                ].map(s => (
                                    <div key={s.step} className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                                        <div className="w-6 h-6 bg-white text-blue-600 rounded-full flex items-center justify-center text-xs font-black mb-2">{s.step}</div>
                                        <div className="font-bold text-sm">{s.title}</div>
                                        <div className="text-[10px] opacity-60 mt-1">{s.desc}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="glass-card p-8 space-y-6">
                                <div className="flex items-center gap-3">
                                    <ClipboardList className="text-blue-600" />
                                    <h4 className="font-black text-lg">理赔必备材料</h4>
                                </div>
                                <div className="space-y-3">
                                    {[
                                        '被保人身份证件', '车辆行驶证及驾驶证', '现场高清照片（多角度）', '第三方损失证明（如有）', '银行收款账号'
                                    ].map(item => (
                                        <div key={item} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group">
                                            <div className="w-5 h-5 rounded-md border-2 border-gray-200 flex items-center justify-center group-hover:border-blue-400 group-hover:bg-blue-50">
                                                <CheckCircle size={12} className="text-blue-500 opacity-0 group-hover:opacity-100" />
                                            </div>
                                            <span className="text-sm font-medium text-gray-600">{item}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-6">
                                <h3 className="text-xl font-black flex items-center gap-2">
                                    <MapPin size={20} className="text-red-500" />
                                    就近定损点
                                </h3>
                                <div className="space-y-4">
                                    {[
                                        { name: '官方定损中心（南山店）', addr: '深圳市南山区海德三道 11号', tel: '0755-8888 1234', dist: '1.2km' },
                                        { name: '合作定损点-大众服务站', addr: '深圳市宝安区前进路 208号', tel: '0755-2222 3333', dist: '4.8km' }
                                    ].map((p, i) => (
                                        <div key={i} className="glass-card p-5 group hover:border-blue-200 transition-all border-2 border-transparent">
                                            <div className="flex justify-between items-start mb-2">
                                                <h5 className="font-bold text-gray-900">{p.name}</h5>
                                                <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">{p.dist}</span>
                                            </div>
                                            <p className="text-xs text-gray-400 mb-4">{p.addr}</p>
                                            <div className="flex justify-between items-center">
                                                <a href={`tel:${p.tel.replace(' ', '')}`} className="flex items-center gap-2 text-xs font-black text-blue-600 hover:text-blue-700">
                                                    <Phone size={14} /> {p.tel}
                                                </a>
                                                <button className="p-2 bg-gray-50 rounded-full text-gray-400 group-hover:text-blue-600 group-hover:bg-blue-50 transition-all">
                                                    <ChevronRight size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button className="w-full py-3 bg-gray-100 text-gray-500 rounded-2xl text-xs font-black hover:bg-gray-200 transition-colors">
                                    查看更多定损网点
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}
