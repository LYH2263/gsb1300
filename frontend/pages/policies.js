import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';
import Pagination from '../components/Pagination';
import api, { getErrorMessage } from '../lib/api';
import { FileText, Download, AlertCircle, Settings, X, Calendar, Car, ShieldCheck as ShieldIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmModal from '../components/ConfirmModal';
import { useToast } from '../components/Toast';
import { MANDATORY_FEE, formatPremium } from '../lib/premium';

const API_BASE = 'http://localhost:61300';

export default function PoliciesPage() {
    const { show: showToast } = useToast();
    const [policies, setPolicies] = useState([]);
    const [selectedPolicy, setSelectedPolicy] = useState(null);
    const [isAmendmentOpen, setIsAmendmentOpen] = useState(false);
    const [amendmentForm, setAmendmentForm] = useState({ address: '', phone: '' });
    const [loading, setLoading] = useState(false);
    
    // 分页状态
    const [page, setPage] = useState(1);
    const [pageSize] = useState(5);
    const [total, setTotal] = useState(0);

    const toDate = (value) => {
        if (!value) return null;
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d;
    };

    const getPolicyNumber = (p) => p?.policy_number || `TR${String(p?.id || '').padStart(8, '0')}`;

    const getPolicyStartDate = (p) => toDate(p?.start_date) || toDate(p?.created_at);

    const getPolicyEndDate = (p) => {
        const explicit = toDate(p?.end_date);
        if (explicit) return explicit;
        const start = getPolicyStartDate(p);
        if (!start) return null;
        const end = new Date(start);
        end.setFullYear(end.getFullYear() + 1);
        return end;
    };

    const formatPolicyDate = (value, fallback = '--') => {
        const d = toDate(value);
        return d ? d.toLocaleDateString() : fallback;
    };

    const fetchPolicies = useCallback(async () => {
        setLoading(true);
        try {
            const skip = (page - 1) * pageSize;
            const res = await api.get('/policies', {
                params: { skip, limit: pageSize }
            });
            const { items, total } = res.data;
            setPolicies(items || []);
            setTotal(total || 0);
        } catch (err) {
            console.error('获取保单失败:', err);
            showToast(`获取保单失败：${getErrorMessage(err)}`, 'error');
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, showToast]);

    useEffect(() => {
        fetchPolicies();
    }, [fetchPolicies]);


    const handleDownload = (p) => {
        const content = `
        车险电子保单 (模拟生成)
        -------------------------
        保单号: ${getPolicyNumber(p)}
        车牌号: ${p.vehicle?.plate_number || '未知'}
        车辆型号: ${p.vehicle?.model_name || '常规型号'}
        投保人: ${p.user?.full_name || '张先生'}
        保费总计: ¥${p.total_premium.toLocaleString()}
        有效期: ${formatPolicyDate(getPolicyStartDate(p))} 至 ${formatPolicyDate(getPolicyEndDate(p))}
        -------------------------
        由 Antigravity 保险系统签发
        `;
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Policy_${getPolicyNumber(p)}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('电子保单下载成功！', 'success');
    };

    const handlePrint = () => {
        showToast('正在连接打印机并生成预览... (模拟打印)', 'info');
    };

    return (
        <Layout>
            <div className="space-y-8">
                <div className="flex justify-between items-end">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-black">保单中心</h1>
                        <p className="text-gray-500">查看您的保障详情及理赔历史</p>
                    </div>
                </div>

                {policies.length === 0 ? (
                    <div className="glass-card p-20 text-center space-y-4">
                        <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto text-gray-300">
                            <FileText size={40} />
                        </div>
                        <p className="text-gray-500 font-medium">暂无保单记录</p>
                        <a href="/quote" className="btn-primary inline-block">立即购买保险</a>
                    </div>
                ) : (
                    <div className="grid gap-6">
                        {policies.map(p => {
                            const policyEndDate = getPolicyEndDate(p);
                            const isExpiring = policyEndDate ? policyEndDate < new Date(new Date().getTime() + 30 * 24 * 60 * 60 * 1000) : false;
                            return (
                                <div key={p.id} className="glass-card p-6 flex flex-col md:flex-row gap-6 items-start md:items-center hover:shadow-xl hover:border-blue-100 transition-all border-2 border-transparent">
                                    <div className="bg-blue-50 p-4 rounded-2xl text-blue-600 relative shrink-0">
                                        <ShieldIcon size={32} />
                                        {isExpiring && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-white"></span>}
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center gap-3">
                                            <span className="font-black text-xl text-gray-900 tracking-tight">{p.vehicle?.plate_number || '粤B·88888'}</span>
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${p.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                                                {p.status === 'ACTIVE' ? '保障中' : '已失效'}
                                            </span>
                                            {isExpiring && <span className="text-[10px] bg-red-50/80 text-red-600 px-2 py-0.5 rounded-full font-black border border-red-100">即将到期</span>}
                                        </div>
                                        <div className="text-xs text-gray-400 font-medium flex items-center gap-4">
                                            <span>保单号：{getPolicyNumber(p)}</span>
                                            <div className="flex items-center gap-1">
                                                <Calendar size={12} />
                                                <span>到期日：{formatPolicyDate(policyEndDate)}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right space-y-3 w-full md:w-auto">
                                        <div className="text-2xl font-black text-gray-900 leading-none">¥{p.total_premium.toLocaleString()}</div>
                                        <div className="flex gap-2 justify-end">
                                            <button
                                                className="p-2.5 hover:bg-gray-100 rounded-xl text-gray-400 hover:text-blue-600 transition-colors"
                                                title="保单批改"
                                                onClick={() => {
                                                    setSelectedPolicy(p);
                                                    setIsAmendmentOpen(true);
                                                    setAmendmentForm({ address: '深圳市南山区某街道', phone: '138****0000' });
                                                }}
                                            >
                                                <Settings size={18} />
                                            </button>
                                            <button
                                                className="p-2.5 hover:bg-gray-100 rounded-xl text-gray-400 hover:text-blue-600 transition-colors"
                                                title="下载保单"
                                                onClick={() => handleDownload(p)}
                                            >
                                                <Download size={20} />
                                            </button>
                                            <button
                                                className={`px-6 py-2 rounded-xl text-sm font-black transition-all ${isExpiring
                                                    ? 'bg-orange-600 text-white shadow-lg shadow-orange-200 hover:bg-orange-700'
                                                    : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                                                    }`}
                                                onClick={() => setSelectedPolicy(p)}
                                            >
                                                {isExpiring ? '立即续期' : '查看详情'}
                                            </button>
                                        </div>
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

                {/* Policy Detail Modal */}
                <AnimatePresence>
                    {selectedPolicy && !isAmendmentOpen && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="glass-card max-w-2xl w-full p-8 space-y-8 max-h-[90vh] overflow-y-auto relative">
                                <button onClick={() => setSelectedPolicy(null)} className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full text-gray-400"><X /></button>
                                <div className="space-y-1">
                                    <h2 className="text-2xl font-black">保单详情</h2>
                                    <p className="text-gray-400 text-sm">保单号：{getPolicyNumber(selectedPolicy)}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-8 py-6 border-y border-gray-100">
                                    <div className="space-y-4">
                                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest">车辆及被保人</h4>
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-sm"><span>车牌号</span><span className="font-bold">{selectedPolicy.vehicle?.plate_number || '粤B·88888'}</span></div>
                                            <div className="flex justify-between text-sm"><span>被保险人</span><span className="font-bold">{selectedPolicy.user?.full_name || '张*明'}</span></div>
                                            <div className="flex justify-between text-sm"><span>生效日期</span><span className="font-bold">{formatPolicyDate(getPolicyStartDate(selectedPolicy))}</span></div>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest">保费合计</h4>
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-sm"><span>商业险</span><span className="font-bold">¥{formatPremium(selectedPolicy.total_premium - MANDATORY_FEE)}</span></div>
                                            <div className="flex justify-between text-sm"><span>交强险+车船税</span><span className="font-bold">¥{formatPremium(MANDATORY_FEE)}</span></div>
                                            <div className="flex justify-between text-xl font-black text-blue-600 pt-2 border-t border-gray-100 mt-2"><span>总金额</span><span>¥{selectedPolicy.total_premium.toLocaleString()}</span></div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest">保障详情</h4>
                                    <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                                        <div className="flex justify-between text-sm"><span>机动车损失险</span><span className="font-bold">有效</span></div>
                                        <div className="flex justify-between text-sm"><span>第三者责任保险</span><span className="font-bold">200万</span></div>
                                        <div className="flex justify-between text-sm"><span>车上人员责任险</span><span className="font-bold">1万/座</span></div>
                                    </div>
                                </div>

                                <div className="flex gap-4">
                                    <button onClick={handlePrint} className="flex-1 py-4 glass-card font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition-all">打印副本</button>
                                    <button onClick={() => setSelectedPolicy(null)} className="flex-[2] btn-primary py-4 font-black">返回列表</button>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

                {/* Amendment (Endorsement) Modal */}
                <ConfirmModal
                    isOpen={isAmendmentOpen}
                    onClose={() => setIsAmendmentOpen(false)}
                    onConfirm={() => {
                        showToast('保单批改申请已提交，审核周期通常为1个工作日。', 'success');
                        setIsAmendmentOpen(false);
                    }}
                    title="保单资料批改"
                    message={
                        <div className="space-y-4 text-left mt-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase">联系地址</label>
                                <input className="input-field w-full" value={amendmentForm.address} onChange={e => setAmendmentForm({ ...amendmentForm, address: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase">手机号</label>
                                <input className="input-field w-full" value={amendmentForm.phone} onChange={e => setAmendmentForm({ ...amendmentForm, phone: e.target.value })} />
                            </div>
                            <p className="text-[10px] text-gray-400">注：修改车牌号、过户等复杂业务请致电客服办理。</p>
                        </div>
                    }
                    type="info"
                />
            </div>
        </Layout>
    );
}

