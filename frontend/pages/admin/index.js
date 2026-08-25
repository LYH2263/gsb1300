import { useState, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import ConfirmModal from '../../components/ConfirmModal';
import api from '../../lib/api';
import { useToast } from '../../components/Toast';
import { Users, FileCheck, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/router';

export default function AdminDashboard() {
    const router = useRouter();
    const { show: showToast } = useToast();
    const [mounted, setMounted] = useState(false);
    const [claims, setClaims] = useState([]);
    const [statsData, setStatsData] = useState({
        today_policies: 0,
        pending_claims: 0,
        active_customers: 0,
        total_revenue: 0
    });
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [targetId, setTargetId] = useState(null);
    const [role, setRole] = useState(null);
    const normalizedRole = role?.toString().toUpperCase();

    useEffect(() => {
        setMounted(true);
        const storedRole = localStorage.getItem('adminRole');
        setRole(storedRole);
        
        // 确保有 token 后再发起请求
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('未找到认证 token，跳过数据加载');
            return;
        }
        
        // 添加错误处理，避免 API 失败导致页面崩溃
        api.get('/claims')
            .then(res => {
                const data = res.data?.items || [];
                setClaims(data);
            })
            .catch(err => console.error('加载理赔数据失败:', err));
            
        // 只有管理员可以加载统计数据
        if (storedRole === 'ADMIN') {
            api.get('/admin/stats')
                .then(res => setStatsData(res.data))
                .catch(err => console.error('加载统计数据失败:', err));
        }
    }, []);

    const handleApprove = async (id) => {
        if (normalizedRole === 'OPERATOR') {
            showToast('普通操作员无权执行审核操作，请联系审核员或管理员。', 'warning');
            return;
        }
        try {
            await api.patch(`/admin/claims/${id}?status=APPROVED&amount=5200`);
            const claimsRes = await api.get('/claims');
            setClaims(claimsRes.data?.items || []);
            const statsRes = await api.get('/admin/stats');
            setStatsData(statsRes.data);
            showToast('理赔申请已通过', 'success');
        } catch (error) {
            console.error('审核通过失败:', error);
            showToast('审核通过失败，请稍后重试', 'error');
        }
    };

    const handleReject = (id) => {
        if (normalizedRole === 'OPERATOR') {
            showToast('普通操作员无权执行驳回操作，请联系审核员或管理员。', 'warning');
            return;
        }
        setTargetId(id);
        setIsModalOpen(true);
    };

    const confirmReject = async () => {
        try {
            await api.patch(`/admin/claims/${targetId}?status=REJECTED`);
            const claimsRes = await api.get('/claims');
            setClaims(claimsRes.data?.items || []);
            const statsRes = await api.get('/admin/stats');
            setStatsData(statsRes.data);
            showToast('理赔申请已驳回', 'success');
        } catch (error) {
            console.error('驳回失败:', error);
            showToast('驳回失败，请稍后重试', 'error');
        }
    };

    // 在挂载前不通过 role 过滤，避免 hydration 错误
    const stats = [
        { label: '今日处理保单', val: statsData.today_policies.toString(), icon: <FileCheck />, link: '/admin/policies', roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] },
        { label: '待审核理赔', val: statsData.pending_claims.toString(), icon: <TrendingUp className="text-orange-500" />, link: '/admin/claims', roles: ['ADMIN', 'AUDITOR'] },
        { label: '全平台客户数', val: statsData.active_customers.toLocaleString(), icon: <Users />, link: '/admin/customers', roles: ['ADMIN', 'OPERATOR'] },
        { label: '保费总收入', val: `¥${(statsData.total_revenue / 10000).toFixed(2)}W`, icon: <TrendingUp className="text-blue-500" />, link: '/admin/policies', roles: ['ADMIN'] },
    ].filter(s => !mounted || s.roles.includes(normalizedRole));

    // 格式化日期，确保 CSR/SSR 一致
    const formatDate = (dateStr) => {
        if (!mounted) return '';
        try {
            return new Date(dateStr).toLocaleDateString();
        } catch (e) {
            return dateStr;
        }
    };

    if (!mounted) return null;

    return (
        <AdminLayout>
            <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {stats.map((s, i) => (
                        <button
                            key={i}
                            onClick={() => s.link !== '#' && router.push(s.link)}
                            className="glass-card p-6 flex justify-between items-center group text-left transition-all hover:border-blue-200 active:scale-[0.98]"
                        >
                            <div>
                                <p className="text-sm text-gray-500 mb-1">{s.label}</p>
                                <h3 className="text-2xl font-black text-gray-900">{s.val}</h3>
                            </div>
                            <div className="p-3 bg-gray-50 rounded-xl text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                                {s.icon}
                            </div>
                        </button>
                    ))}
                </div>

                {/* 只为管理员和审核员显示理赔列表 */}
                {['ADMIN', 'AUDITOR'].includes(normalizedRole) && (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-bold text-gray-900">实时理赔审核中心</h2>
                            <button onClick={() => router.push('/admin/claims')} className="text-xs font-bold text-blue-600 hover:underline">查看全部申请</button>
                        </div>
                        <div className="glass-card overflow-hidden">
                            <table className="w-full text-left">
                                <thead className="bg-gray-50/50 text-gray-500 text-[10px] font-black uppercase tracking-wider">
                                    <tr>
                                        <th className="px-6 py-5">理赔编号</th>
                                        <th className="px-6 py-5">事发时间</th>
                                        <th className="px-6 py-5">事故描述</th>
                                        <th className="px-6 py-5">报案金额</th>
                                        <th className="px-6 py-5 text-right">审核操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                    {claims.slice(0, 5).map(c => (
                                        <tr key={c.id} className="hover:bg-gray-50/10 transition-colors">
                                            <td className="px-6 py-5 font-black text-sm text-gray-900">CLAIM-{c.id}</td>
                                            <td className="px-6 py-5 text-sm text-gray-600 font-medium">{formatDate(c.incident_date)}</td>
                                            <td className="px-6 py-5 text-sm text-gray-500 truncate max-w-[240px] font-medium">{c.description}</td>
                                            <td className="px-6 py-5 font-black text-gray-900">¥{c.amount_requested}</td>
                                            <td className="px-6 py-5 text-right">
                                                {c.status === 'SUBMITTED' ? (
                                                    <div className="flex gap-2 justify-end">
                                                        <button onClick={() => handleApprove(c.id)} className="bg-green-600 text-white px-4 py-2 rounded-xl text-xs font-black shadow-lg shadow-green-100 hover:bg-green-700 transition-all active:scale-95">通过</button>
                                                        <button onClick={() => handleReject(c.id)} className="bg-white border border-red-100 text-red-600 px-4 py-2 rounded-xl text-xs font-black hover:bg-red-50 transition-all active:scale-95">驳回</button>
                                                    </div>
                                                ) : (
                                                    <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase ${c.status === 'APPROVED' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                        {c.status === 'APPROVED' ? '已审核通过' : '已驳回'}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                <ConfirmModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onConfirm={confirmReject}
                    title="确定要驳回该理赔申请吗？"
                    message="驳回前请确保已充分核实事故证明材料。驳回操作将立即通知客户。"
                />
            </div>
        </AdminLayout>
    );
}
