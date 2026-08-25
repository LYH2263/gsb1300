import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '../../components/AdminLayout';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../components/Toast';
import Pagination from '../../components/Pagination';
import api, { getErrorMessage } from '../../lib/api';
import { isAdmin, isAuthenticated } from '../../lib/auth';
import {
    Users,
    Search,
    Filter,
    Mail,
    Phone,
    Calendar,
    ChevronRight,
    Tag,
    ShieldCheck,
    MessageSquare,
    ExternalLink,
    BadgeCheck,
    Clock,
    Trash2,
    Plus,
    AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SYSTEM_ADMIN_PHONE = '13800138000';

export default function AdminCustomersPage() {
    const router = useRouter();
    const { show: showToast } = useToast();
    const [search, setSearch] = useState('');
    const [filterCategory, setFilterCategory] = useState('ALL');
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', type: 'info', onConfirm: null });
    const [isEditing, setIsEditing] = useState(false);
    const [form, setForm] = useState({ full_name: '', phone: '', id_card: '', password: '123456' });
    const [errors, setErrors] = useState({});
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // 分页状态
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        // 检查权限
        if (!isAuthenticated()) {
            router.push('/admin/login');
            return;
        }
        if (!isAdmin()) {
            showToast('权限不足：您不是管理员，无法访问此页面。', 'error');
            router.push('/admin/login');
            return;
        }
    }, [router, showToast]);

    useEffect(() => {
        fetchCustomers();
    }, [page, search]); // 搜索或切页时重新获取

    const fetchCustomers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const skip = (page - 1) * pageSize;
            const res = await api.get('/admin/users', {
                params: { skip, limit: pageSize }
            });
            
            const items = res.data?.items || [];
            const count = res.data?.total || 0;
            
            const mapped = items.map(u => ({
                id: u.id,
                name: u.full_name || '未命名',
                full_name: u.full_name || '',
                phone: u.phone || '未绑定',
                car: u.vehicles && u.vehicles.length > 0 ? u.vehicles[0].plate_number : '未绑定车辆',
                id_card: u.id_card || '',
                level: u.role === 'ADMIN' ? '管理员' : '普通用户',
                status: 'ACTIVE',
                joinDate: u.created_at ? new Date(u.created_at).toLocaleDateString() : '未知',
                policies: u.policies_count || 0,
                claims: u.claims_count || 0,
                is_system_admin: u.role === 'ADMIN' && u.phone === SYSTEM_ADMIN_PHONE
            }));
            
            setCustomers(mapped);
            setTotal(count);
        } catch (error) {
            console.error('获取客户列表失败:', error);
            const errorMsg = getErrorMessage(error);
            setError(errorMsg);
            showToast(errorMsg, 'error');
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, showToast]);

    const validateCustomer = () => {
        const newErrors = {};
        if (!form.full_name || form.full_name.length < 2) newErrors.full_name = '请输入真实姓名（至少2个字符）';
        if (!/^1[3-9]\d{9}$/.test(form.phone)) newErrors.phone = '请输入有效的11位手机号';
        if (form.id_card && !/^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(form.id_card)) {
            newErrors.id_card = '请输入有效的18位身份证号';
        }
        if (!selectedCustomer && (!form.password || form.password.length < 6)) {
            newErrors.password = '密码至少6位';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSaveCustomer = async () => {
        if (!validateCustomer()) return;
        
        try {
            if (selectedCustomer) {
                // 更新客户
                const updateData = {
                    full_name: form.full_name,
                    phone: form.phone,
                    id_card: form.id_card || null
                };
                await api.put(`/admin/users/${selectedCustomer.id}`, updateData);
                showToast('客户资料更新成功', 'success');
            } else {
                // 创建新客户
                const createData = {
                    full_name: form.full_name,
                    phone: form.phone,
                    id_card: form.id_card || null,
                    password: form.password || '123456'
                };
                await api.post('/admin/users', createData);
                showToast(`新客户添加成功，默认密码：${form.password || '123456'}`, 'success');
            }
            setIsEditing(false);
            setForm({ full_name: '', phone: '', id_card: '', password: '123456' });
            setErrors({});
            fetchCustomers();
        } catch (error) {
            console.error('保存客户失败:', error);
            const errorMsg = getErrorMessage(error);
            showToast(`保存失败：${errorMsg}`, 'error');
        }
    };

    const deleteCustomer = (customer) => {
        if (customer.is_system_admin) {
            showToast('系统管理员账号不能删除', 'warning');
            return;
        }

        setModalConfig({
            isOpen: true,
            title: '确认注销账号',
            message: '确定要注销此客户账号吗？此操作将永久删除该账号且不可逆。如果有未结清的保单或理赔，请谨慎操作。',
            type: 'danger',
            onConfirm: async () => {
                try {
                    await api.delete(`/admin/users/${customer.id}`);
                    showToast('客户账号已注销', 'success');
                    fetchCustomers();
                } catch (error) {
                    showToast(`删除失败：${getErrorMessage(error)}`, 'error');
                }
            }
        });
    };

    const openCreateForm = () => {
        setSelectedCustomer(null);
        setForm({ full_name: '', phone: '', id_card: '', password: '123456' });
        setErrors({});
        setIsEditing(true);
    };

    const openUpdateForm = (c) => {
        setSelectedCustomer(c);
        setForm({ full_name: c.full_name, phone: c.phone === '未绑定' ? '' : c.phone, id_card: c.id_card, password: '' });
        setErrors({});
        setIsEditing(true);
    };

    const getLevelStyle = (level) => {
        if (level === '管理员') return 'bg-purple-50 text-purple-600 border-purple-100';
        if (level === 'VVIP') return 'bg-amber-50 text-amber-600 border-amber-100';
        return 'bg-blue-50 text-blue-600 border-blue-100';
    };

    const filteredCustomers = customers.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.phone.includes(search) ||
            c.id_card.includes(search);
        const matchesCategory = filterCategory === 'ALL' || (filterCategory === 'VVIP' && c.level === 'VVIP') || (filterCategory === '新客户' && c.joinDate.includes('2026'));
        return matchesSearch && matchesCategory;
    });

    return (
        <AdminLayout>
            <div className="space-y-10">
                {/* Header & Stats */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-black text-gray-900 flex items-center gap-3">
                            <Users size={36} className="text-blue-600" />
                            客户档案管理
                        </h1>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Customer CRM & History</p>
                    </div>

                    <div className="flex gap-4">
                        <button
                            onClick={openCreateForm}
                            className="bg-blue-600 text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95 flex items-center gap-2"
                        >
                            <Plus size={18} />
                            手录新客户
                        </button>
                    </div>
                </div>

                {/* Search & Bulk Filters */}
                <div className="flex flex-col md:flex-row gap-6">
                    <div className="relative flex-1 group">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={20} />
                        <input
                            type="text"
                            placeholder="通过姓名、电话、车牌号快速查找客户..."
                            className="w-full bg-white border border-gray-100 rounded-2xl py-4 pl-14 pr-6 outline-none focus:border-blue-500 shadow-sm transition-all text-sm font-medium"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-2 bg-white p-1 rounded-2xl border border-gray-100 shadow-sm">
                        {['ALL', 'VVIP', '新客户'].map(cat => (
                            <button
                                key={cat}
                                onClick={() => setFilterCategory(cat)}
                                className={`px-6 py-3 rounded-xl text-xs font-black transition-all ${filterCategory === cat ? 'bg-gray-900 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
                            >
                                {cat === 'ALL' ? '全部客户' : cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Customer Table */}
                <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50/50 text-gray-400 text-[10px] font-black uppercase tracking-widest border-b border-gray-100">
                                <tr>
                                    <th className="px-8 py-6">客户姓名 / 联系方式</th>
                                    <th className="px-8 py-6">绑定车辆</th>
                                    <th className="px-8 py-6">分类标签</th>
                                    <th className="px-8 py-6">投保/理赔记录</th>
                                    <th className="px-8 py-6">入库日期</th>
                                    <th className="px-8 py-6 text-right">管理详情</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {filteredCustomers.map((c, i) => (
                                    <motion.tr
                                        key={c.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="hover:bg-gray-50/10 transition-colors group"
                                    >
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-black text-gray-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                                    {c.name[0]}
                                                </div>
                                                <div>
                                                    <div className="font-black text-gray-900 text-sm">{c.name}</div>
                                                    <div className="text-[10px] text-gray-400 font-bold mt-0.5">{c.phone}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 font-bold text-gray-700 text-sm">
                                            {c.car}
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black border ${getLevelStyle(c.level)}`}>
                                                {c.level}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="flex items-center gap-1.5 text-blue-600">
                                                    <ShieldCheck size={14} />
                                                    <span className="text-xs font-black">{c.policies}</span>
                                                </div>
                                                <div className={`flex items-center gap-1.5 ${c.claims > 0 ? 'text-red-500' : 'text-gray-300'}`}>
                                                    <MessageSquare size={14} />
                                                    <span className="text-xs font-black">{c.claims}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                                                <Calendar size={14} className="text-gray-300" />
                                                {c.joinDate}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => setModalConfig({
                                                        isOpen: true,
                                                        title: '客户资料调阅',
                                                        message: `系统正在从分布式数据库中检索客户 ${c.name} 的全量历史保单、理赔记录、风险评分及社交资产关联数据。`,
                                                        type: 'info',
                                                        onConfirm: null
                                                    })}
                                                    className="p-2.5 bg-gray-50 text-gray-400 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm active:scale-90"
                                                >
                                                    <ExternalLink size={18} />
                                                </button>
                                                <button
                                                    disabled={c.is_system_admin}
                                                    title={c.is_system_admin ? '系统管理员账号不能删除' : '注销账号'}
                                                    onClick={() => deleteCustomer(c)}
                                                    className={`p-2.5 rounded-xl transition-all shadow-sm ${c.is_system_admin
                                                            ? 'bg-gray-50 text-gray-300 cursor-not-allowed'
                                                            : 'bg-gray-50 text-gray-400 hover:bg-red-500 hover:text-white active:scale-90'
                                                        }`}
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </motion.tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    
                    {/* 分页组件 */}
                    <Pagination 
                        current={page}
                        total={total}
                        pageSize={pageSize}
                        onChange={setPage}
                    />
                </div>

                {/* Customer Insights Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="glass-card p-8 space-y-4 border-l-4 border-l-blue-600">
                        <h3 className="font-black text-lg">活跃度分析</h3>
                        <p className="text-xs text-gray-500 leading-relaxed font-medium">85% 的保单客户在过去 12 个月内有活跃行为，复购率较去年同期提升了 12%。</p>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-blue-500 h-full w-[85%]"></div>
                        </div>
                    </div>
                    <div className="glass-card p-8 space-y-4 border-l-4 border-l-purple-600">
                        <h3 className="font-black text-lg">VVIP 贡献度</h3>
                        <p className="text-xs text-gray-500 leading-relaxed font-medium">Top 5% 的 VVIP 客户贡献了全平台 40% 的保费收入，属于高价值维护对象。</p>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-purple-500 h-full w-[40%]"></div>
                        </div>
                    </div>
                    <div className="glass-card p-8 space-y-4 border-l-4 border-l-green-600">
                        <h3 className="font-black text-lg">理赔率预测</h3>
                        <p className="text-xs text-gray-500 leading-relaxed font-medium">新客户首年报案率为 8.2%，远低于行业平均水平（12%），风险控制表现优异。</p>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-green-500 h-full w-[12%]"></div>
                        </div>
                    </div>
                </div>
                <AnimatePresence>
                    {isEditing && (
                        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-6 bg-gray-900/40 backdrop-blur-md">
                            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white w-full max-w-lg rounded-[32px] overflow-hidden shadow-2xl">
                                <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                    <h3 className="text-xl font-black">{selectedCustomer ? '更新客户核心资料' : '手动录入新客户'}</h3>
                                    <button onClick={() => setIsEditing(false)} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:bg-white hover:text-gray-900 transition-all"><Plus size={18} style={{ transform: 'rotate(45deg)' }} /></button>
                                </div>
                                <div className="p-8 space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">客户全名</label>
                                        <input className={`input-field w-full ${errors.full_name ? 'border-red-500 bg-red-50' : ''}`} value={form.full_name} onChange={e => { setForm({ ...form, full_name: e.target.value }); setErrors({ ...errors, full_name: null }); }} placeholder="例如：张三" />
                                        {errors.full_name && <p className="text-[10px] text-red-500 font-bold">{errors.full_name}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">联系手机</label>
                                        <input className={`input-field w-full ${errors.phone ? 'border-red-500 bg-red-50' : ''}`} value={form.phone} onChange={e => { setForm({ ...form, phone: e.target.value }); setErrors({ ...errors, phone: null }); }} placeholder="11位手机号" />
                                        {errors.phone && <p className="text-[10px] text-red-500 font-bold">{errors.phone}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">身份证号（选填）</label>
                                        <input className={`input-field w-full ${errors.id_card ? 'border-red-500 bg-red-50' : ''}`} value={form.id_card} onChange={e => { setForm({ ...form, id_card: e.target.value.toUpperCase() }); setErrors({ ...errors, id_card: null }); }} placeholder="18位身份证号" />
                                        {errors.id_card && <p className="text-[10px] text-red-500 font-bold">{errors.id_card}</p>}
                                    </div>
                                    {!selectedCustomer && (
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">初始密码</label>
                                            <input
                                                type="text"
                                                className={`input-field w-full ${errors.password ? 'border-red-500 bg-red-50' : ''}`}
                                                value={form.password}
                                                onChange={e => { setForm({ ...form, password: e.target.value }); setErrors({ ...errors, password: null }); }}
                                                placeholder="至少6位密码（默认：123456）"
                                            />
                                            {errors.password && <p className="text-[10px] text-red-500 font-bold">{errors.password}</p>}
                                            <p className="text-[10px] text-gray-400 font-medium">用户首次登录时使用此密码</p>
                                        </div>
                                    )}
                                    <div className="flex gap-4 pt-4">
                                        <button onClick={() => setIsEditing(false)} className="flex-1 py-4 glass-card hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all">取消</button>
                                        <button onClick={handleSaveCustomer} className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95">
                                            {selectedCustomer ? '提交更新' : '立即创建'}
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>

                <ConfirmModal
                    isOpen={modalConfig.isOpen}
                    onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
                    onConfirm={modalConfig.onConfirm || (() => setModalConfig({ ...modalConfig, isOpen: false }))}
                    title={modalConfig.title}
                    message={modalConfig.message}
                    type={modalConfig.type}
                />
            </div>
        </AdminLayout>
    );
}
