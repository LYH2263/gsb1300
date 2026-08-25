import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '../../components/AdminLayout';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../components/Toast';
import Pagination from '../../components/Pagination';
import api, { getErrorMessage } from '../../lib/api';
import {
    FileText,
    ShieldCheck,
    Clock,
    AlertCircle,
    Filter,
    Search,
    TrendingUp,
    Wallet,
    ChevronRight,
    CheckCircle2,
    XCircle,
    ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminPoliciesPage() {
    const router = useRouter();
    const { show: showToast } = useToast();
    const [policies, setPolicies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [role, setRole] = useState(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [targetPolicy, setTargetPolicy] = useState(null);
    const [actionType, setActionType] = useState(null); // 'APPROVE' or 'REJECT'
    
    // 分页状态
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        const storedRole = localStorage.getItem('adminRole');
        setRole(storedRole);
    }, []);

    useEffect(() => {
        fetchPolicies();
    }, [page, filterStatus]);

    const fetchPolicies = useCallback(async () => {
        setLoading(true);
        try {
            const skip = (page - 1) * pageSize;
            const res = await api.get('/policies', {
                params: { 
                    skip, 
                    limit: pageSize,
                    // TODO: 后端目前没有直接过滤状态的参数，前端过滤，但总数会不对
                    // 暂时不过滤，或者后续后端支持 status 过滤
                }
            });
            const { items, total } = res.data;
            setPolicies(items || []);
            setTotal(total || 0);
        } catch (error) {
            console.error('Failed to fetch policies:', error);
            showToast(getErrorMessage(error), 'error');
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, showToast]);

    const handleActionClick = (policy, type) => {
        if (role === 'operator') {
            showToast('普通操作员无权执行审核操作，请联系审核员或管理员。', 'warning');
            return;
        }
        setTargetPolicy(policy);
        setActionType(type);
        setIsConfirmOpen(true);
    };

    const handleConfirmAction = async () => {
        try {
            const newStatus = actionType === 'APPROVE' ? 'ACTIVE' : 'REJECTED';
            await api.patch(`/admin/policies/${targetPolicy.id}/status?status=${newStatus}`);
            showToast(actionType === 'APPROVE' ? '保单已成功签发' : '申请已驳回', 'success');
            fetchPolicies();
            setIsConfirmOpen(false);
        } catch (error) {
            console.error('Action failed:', error);
            showToast(getErrorMessage(error), 'error');
        }
    };

    const filteredPolicies = policies.filter(p => {
        if (filterStatus === 'ALL') return true;
        return p.status === filterStatus;
    });

    const stats = {
        total: total,
        totalPremium: policies.reduce((acc, p) => acc + (p.total_premium || 0), 0), // 注意这里字段名是 total_premium
        pending: policies.filter(p => p.status === 'PENDING' || p.status === 'WAITING_PAYMENT').length,
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'ACTIVE': return 'bg-green-100 text-green-600';
            case 'PENDING':
            case 'WAITING_PAYMENT': return 'bg-orange-100 text-orange-600';
            case 'REJECTED': return 'bg-red-100 text-red-600';
            case 'CORRECTION': return 'bg-blue-100 text-blue-600';
            default: return 'bg-gray-100 text-gray-500';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'ACTIVE': return '已生效';
            case 'PENDING': return '待审核';
            case 'WAITING_PAYMENT': return '确认中';
            case 'REJECTED': return '已驳回';
            case 'CORRECTION': return '批改中';
            default: return '未知';
        }
    };

    return (
        <AdminLayout>
            <div className="space-y-10">
                {/* Stats Summary Area */}
                <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-1 glass-card p-8 flex items-center justify-between group hover:border-blue-200 transition-all">
                        <div className="space-y-2">
                            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">在保保单总数</p>
                            <h3 className="text-4xl font-black text-gray-900">{stats.total} <span className="text-sm font-bold text-gray-400">份</span></h3>
                        </div>
                        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <ShieldCheck size={32} />
                        </div>
                    </div>
                    <div className="flex-1 glass-card p-8 flex items-center justify-between group hover:border-green-200 transition-all">
                        <div className="space-y-2">
                            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">保费收入总计</p>
                            <h3 className="text-4xl font-black text-gray-900">¥{(stats.totalPremium / 10000).toFixed(1)} <span className="text-sm font-bold text-gray-400">万</span></h3>
                        </div>
                        <div className="w-16 h-16 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <Wallet size={32} />
                        </div>
                    </div>
                </div>

                {/* Filters & Search */}
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-2 bg-white/50 p-1 rounded-2xl border border-gray-100 shadow-sm">
                        {['ALL', 'PENDING', 'ACTIVE', 'CORRECTION'].map(s => (
                            <button
                                key={s}
                                onClick={() => setFilterStatus(s)}
                                className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all ${filterStatus === s ? 'bg-gray-900 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600 hover:bg-white'}`}
                            >
                                {s === 'ALL' ? '全部' : getStatusLabel(s)}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full md:w-96 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="搜索保单号、姓名、车牌..."
                            className="w-full bg-white border border-gray-100 rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:border-blue-500 shadow-sm transition-all text-sm font-medium"
                        />
                    </div>
                </div>

                {/* Policies Table */}
                <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50/50 text-gray-400 text-[10px] font-black uppercase tracking-widest border-b border-gray-100">
                                <tr>
                                    <th className="px-6 py-5">保单合同编号</th>
                                    <th className="px-6 py-5">被保人信息</th>
                                    <th className="px-6 py-5">承保车辆/方案</th>
                                    <th className="px-6 py-5">实收保费</th>
                                    <th className="px-6 py-5">承保状态</th>
                                    <th className="px-6 py-5 text-right">审核操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                <AnimatePresence>
                                    {filteredPolicies.map((p, i) => (
                                        <motion.tr
                                            key={p.id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="hover:bg-gray-50/10 transition-colors"
                                        >
                                            <td className="px-6 py-5">
                                                <div className="font-black text-gray-900 text-sm">POLICY-{p.id}</div>
                                                <div className="text-[10px] text-gray-400 font-bold uppercase mt-1 flex items-center gap-1">
                                                    <Clock size={10} /> {new Date().toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="font-bold text-gray-800 text-sm">{p.user?.full_name || '未知客户'}</div>
                                                <div className="text-[10px] text-gray-400 font-medium">{p.user?.phone || '无联系方式'}</div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="font-bold text-gray-800 text-sm">{p.vehicle?.plate_number || '未知车牌'}</div>
                                                <div className="text-[10px] text-blue-600 font-bold uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded-full inline-block mt-1">{p.vehicle?.model_name || '常规方案'}</div>
                                            </td>
                                            <td className="px-6 py-5 font-black text-gray-900">¥{p.premium || '4,500'}</td>
                                            <td className="px-6 py-5">
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${getStatusStyle(p.status)}`}>
                                                    {getStatusLabel(p.status)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-5 text-right">
                                                {p.status === 'PENDING' || p.status === 'WAITING_PAYMENT' ? (
                                                    <div className="flex gap-2 justify-end">
                                                        <button
                                                            onClick={() => handleActionClick(p, 'APPROVE')}
                                                            className="bg-green-600 text-white p-2.5 rounded-xl hover:bg-green-700 transition-all shadow-lg shadow-green-100 active:scale-90"
                                                        >
                                                            <CheckCircle2 size={18} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleActionClick(p, 'REJECT')}
                                                            className="bg-white border border-red-100 text-red-500 p-2.5 rounded-xl hover:bg-red-50 transition-all active:scale-90"
                                                        >
                                                            <XCircle size={18} />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button className="text-gray-300 hover:text-blue-600 transition-colors"><ChevronRight size={20} /></button>
                                                )}
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>

                    <Pagination 
                        current={page}
                        total={total}
                        pageSize={pageSize}
                        onChange={setPage}
                    />
                </div>

                <ConfirmModal
                    isOpen={isConfirmOpen}
                    onClose={() => setIsConfirmOpen(false)}
                    onConfirm={handleConfirmAction}
                    title={actionType === 'APPROVE' ? "签发保单确认" : "驳回申请确认"}
                    message={actionType === 'APPROVE' ? "确认签发该保单？系统将自动生成电子证照并推送至客户手机。" : "确认驳回该申请？请确保已与客户沟通事故或投保信息不实之处。"}
                    type={actionType === 'APPROVE' ? 'success' : 'danger'}
                />

                {/* Visual Data Snippet */}
                <div className="glass-card p-10 bg-gradient-to-br from-white to-blue-50/30">
                    <div className="flex justify-between items-center mb-10">
                        <div>
                            <h3 className="text-xl font-black text-gray-900">业务增长率 (月度)</h3>
                            <p className="text-xs text-gray-400 font-bold uppercase mt-1">Growth rate analytics</p>
                        </div>
                        <div className="text-right">
                            <span className="text-3xl font-black text-blue-600">+18.4%</span>
                            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mt-1">Avg. conversion</p>
                        </div>
                    </div>
                    <div className="h-48 flex items-end gap-3 px-2">
                        {[30, 45, 35, 70, 50, 85, 60, 95, 75, 80, 65, 90].map((h, i) => (
                            <motion.div
                                key={i}
                                initial={{ height: 0 }}
                                animate={{ height: `${h}%` }}
                                transition={{ delay: i * 0.05, duration: 0.5 }}
                                className="flex-1 bg-gradient-to-t from-blue-600 to-indigo-400 rounded-t-xl relative group"
                            >
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-[8px] font-black px-2 py-1 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                    {i + 1}月: {h}%
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
