import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/AdminLayout';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../components/Toast';
import Pagination from '../../components/Pagination';
import api, { getErrorMessage } from '../../lib/api';
import {
    MessageSquare,
    Clock,
    AlertTriangle,
    Image as ImageIcon,
    CheckCircle2,
    XCircle,
    Eye,
    ChevronRight,
    Search,
    Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminClaimsPage() {
    const { show: showToast } = useToast();
    const [claims, setClaims] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [role, setRole] = useState(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [targetClaim, setTargetClaim] = useState(null);
    const [actionType, setActionType] = useState(null);
    const [selectedClaim, setSelectedClaim] = useState(null); // For detail view
    
    // 分页状态
    const [page, setPage] = useState(1);
    const [pageSize] = useState(5); // 列表页比较窄，每页少放几个
    const [total, setTotal] = useState(0);

    useEffect(() => {
        const storedRole = localStorage.getItem('adminRole');
        setRole(storedRole);
    }, []);

    useEffect(() => {
        fetchClaims();
    }, [page, filterStatus]);

    const fetchClaims = useCallback(async () => {
        setLoading(true);
        try {
            const skip = (page - 1) * pageSize;
            const res = await api.get('/claims', {
                params: { skip, limit: pageSize }
            });
            const { items, total } = res.data;
            setClaims(items || []);
            setTotal(total || 0);
        } catch (error) {
            console.error('Failed to fetch claims:', error);
            showToast(getErrorMessage(error), 'error');
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, showToast]);

    const handleActionClick = (claim, type) => {
        if (role === 'operator') {
            showToast('普通操作员无权执行审核操作，请联系审核员或管理员。', 'warning');
            return;
        }
        setTargetClaim(claim);
        setActionType(type);
        setIsConfirmOpen(true);
    };

    const handleConfirmAction = async () => {
        try {
            const newStatus = actionType === 'APPROVE' ? 'APPROVED' : 'REJECTED';
            
            // 审批金额逻辑 (如果是同意，通常需要确认金额)
            const amountInput = document.querySelector('input[type="number"]');
            const approvedAmount = amountInput ? parseFloat(amountInput.value) : targetClaim.amount_requested;

            await api.patch(`/admin/claims/${targetClaim.id}`, {
                status: newStatus,
                amount_approved: approvedAmount
            });

            showToast(actionType === 'APPROVE' ? '理赔支付申请已核准' : '理赔申请已驳回', 'success');
            fetchClaims();
            setIsConfirmOpen(false);
            
            if (selectedClaim?.id === targetClaim.id) {
                setSelectedClaim({ ...selectedClaim, status: newStatus, amount_approved: approvedAmount });
            }
        } catch (error) {
            console.error('Action failed:', error);
            showToast(getErrorMessage(error), 'error');
        }
    };

    const filteredClaims = claims.filter(c => {
        if (filterStatus === 'ALL') return true;
        return c.status === filterStatus;
    });

    const getStatusLabel = (status) => {
        switch (status) {
            case 'SUBMITTED': return '待审核';
            case 'APPROVED': return '已结案';
            case 'REJECTED': return '已驳回';
            case 'PROCESSING': return '查勘中';
            default: return '未知';
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'APPROVED': return 'bg-green-100 text-green-600';
            case 'SUBMITTED': return 'bg-orange-100 text-orange-600';
            case 'REJECTED': return 'bg-red-100 text-red-600';
            case 'PROCESSING': return 'bg-blue-100 text-blue-600';
            default: return 'bg-gray-100 text-gray-500';
        }
    };

    return (
        <AdminLayout>
            <div className="flex gap-8 relative min-h-[calc(100vh-12rem)]">
                {/* Left Side: Claims List */}
                <div className={`flex-1 space-y-8 transition-all duration-500 ${selectedClaim ? 'max-w-xl' : 'max-w-full'}`}>
                    <div className="flex justify-between items-end">
                        <div className="space-y-1">
                            <h1 className="text-3xl font-black text-gray-900 flex items-center gap-3">
                                <MessageSquare size={36} className="text-blue-600" />
                                理赔审核中心
                            </h1>
                            <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Claims Adjudication Hub</p>
                        </div>
                        <div className="flex items-center gap-2 bg-white/50 p-1 rounded-xl border border-gray-100 shadow-sm">
                            {['ALL', 'SUBMITTED', 'APPROVED', 'REJECTED'].map(s => (
                                <button
                                    key={s}
                                    onClick={() => setFilterStatus(s)}
                                    className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all ${filterStatus === s ? 'bg-gray-900 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600'}`}
                                >
                                    {s === 'ALL' ? '全部' : getStatusLabel(s)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        {filteredClaims.map((c) => (
                            <motion.div
                                key={c.id}
                                layoutId={`claim-${c.id}`}
                                onClick={() => setSelectedClaim(c)}
                                className={`glass-card p-6 cursor-pointer border-2 transition-all hover:shadow-xl ${selectedClaim?.id === c.id ? 'border-blue-500 bg-blue-50/10' : 'border-transparent hover:border-blue-100'}`}
                            >
                                <div className="flex justify-between items-start">
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3">
                                            <span className="font-black text-gray-900">CLAIM-{c.id}</span>
                                            <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${getStatusStyle(c.status)}`}>
                                                {getStatusLabel(c.status)}
                                            </span>
                                        </div>
                                        <h3 className="text-sm font-bold text-gray-700 line-clamp-1">{c.description}</h3>
                                        <div className="flex items-center gap-4 text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                                            <span className="flex items-center gap-1"><Clock size={12} /> {new Date(c.created_at).toLocaleDateString()}</span>
                                            <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded">¥{c.amount_requested} 申请</span>
                                        </div>
                                    </div>
                                    <ChevronRight className={`text-gray-300 transition-transform ${selectedClaim?.id === c.id ? 'rotate-90 text-blue-500' : ''}`} />
                                </div>
                            </motion.div>
                        ))}
                        
                        <Pagination 
                            current={page}
                            total={total}
                            pageSize={pageSize}
                            onChange={setPage}
                            simple
                        />
                    </div>
                </div>

                {/* Right Side: Claim Detail Panel */}
                <AnimatePresence>
                    {selectedClaim && (
                        <motion.div
                            initial={{ opacity: 0, x: 50 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 50 }}
                            className="w-[450px] sticky top-28 h-fit space-y-6"
                        >
                            <div className="glass-card p-8 space-y-8 border-blue-100 shadow-2xl">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em]">案件详情专详细报告</p>
                                        <h2 className="text-2xl font-black text-gray-900">CLAIM-{selectedClaim.id}</h2>
                                    </div>
                                    <button onClick={() => setSelectedClaim(null)} className="text-gray-300 hover:text-gray-900 transition-colors">
                                        <XCircle size={24} />
                                    </button>
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">单证材料</label>
                                        <div className="grid grid-cols-2 gap-3">
                                            {[1, 2].map(i => (
                                                <div key={i} className="aspect-video bg-gray-100 rounded-xl flex flex-col items-center justify-center text-gray-300 border border-dashed border-gray-300 group hover:border-blue-400 hover:text-blue-400 transition-all cursor-zoom-in">
                                                    <ImageIcon size={24} />
                                                    <span className="text-[8px] font-bold mt-2 uppercase">现场照片 0{i}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-4 border-t border-gray-100">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-gray-500 uppercase">报案人</span>
                                            <span className="text-xs font-black text-gray-900">{selectedClaim.policy?.user?.full_name || '匿名'} ({selectedClaim.policy?.user?.phone || '无号码'})</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-gray-500 uppercase">事发地点</span>
                                            <span className="text-xs font-black text-gray-900">深圳市南山区深南大道</span>
                                        </div>
                                        <div className="p-4 bg-gray-50 rounded-2xl">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">事故描述</label>
                                            <p className="text-xs font-medium text-gray-700 leading-relaxed italic">"{selectedClaim.description}"</p>
                                        </div>
                                    </div>

                                    {selectedClaim.status === 'SUBMITTED' ? (
                                        <div className="space-y-4 pt-4">
                                            <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest block">核定给付金额 (¥)</label>
                                            <input
                                                type="number"
                                                placeholder="输入审批金额"
                                                className="w-full bg-blue-50/30 border border-blue-100 rounded-2xl py-4 px-6 text-lg font-black text-blue-600 outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                                                defaultValue={selectedClaim.amount_requested}
                                            />
                                            <div className="grid grid-cols-2 gap-4">
                                                <button
                                                    onClick={() => handleActionClick(selectedClaim, 'APPROVE')}
                                                    className="bg-green-600 text-white rounded-2xl py-4 font-black text-xs uppercase tracking-widest hover:bg-green-700 shadow-xl shadow-green-900/10 transition-all active:scale-95 flex items-center justify-center gap-2"
                                                >
                                                    <CheckCircle2 size={16} /> 确认支付
                                                </button>
                                                <button
                                                    onClick={() => handleActionClick(selectedClaim, 'REJECT')}
                                                    className="bg-white border border-red-100 text-red-600 rounded-2xl py-4 font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-all active:scale-95 flex items-center justify-center gap-2"
                                                >
                                                    <XCircle size={16} /> 拒绝赔付
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className={`p-6 rounded-2xl text-center shadow-inner ${selectedClaim.status === 'APPROVED' ? 'bg-green-50' : 'bg-red-50'}`}>
                                            <p className={`text-[10px] font-black uppercase tracking-[0.2em] mb-1 ${selectedClaim.status === 'APPROVED' ? 'text-green-600' : 'text-red-600'}`}>
                                                {selectedClaim.status === 'APPROVED' ? '案件已结案' : '案件已驳回'}
                                            </p>
                                            <p className="text-2xl font-black text-gray-900">¥{selectedClaim.amount_requested}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="glass-card p-6 bg-orange-50/30 border-orange-100 flex items-start gap-4">
                                <AlertTriangle className="text-orange-600 shrink-0" size={20} />
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest">风险提示</p>
                                    <p className="text-[10px] font-bold text-orange-800 leading-tight">该用户今年已发生 3 次理赔申请，建议详审报案材料以排除骗保风险。</p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <ConfirmModal
                isOpen={isConfirmOpen}
                onClose={() => setIsConfirmOpen(false)}
                onConfirm={handleConfirmAction}
                title={actionType === 'APPROVE' ? "理赔划款确认" : "驳回赔付确认"}
                message={actionType === 'APPROVE' ? "划款确认后，赔偿金将通过银行渠道于 24 小时内汇入报案人预留账户。" : "确认不予赔付？驳回原因将通过站内信和短信同步告知客户。"}
                type={actionType === 'APPROVE' ? 'success' : 'danger'}
            />
        </AdminLayout>
    );
}
