import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import AdminLayout from '../../components/AdminLayout';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../components/Toast';
import api, { getErrorMessage } from '../../lib/api';
import { isAdmin, isAuthenticated } from '../../lib/auth';
import {
    Package,
    Plus,
    Settings2,
    ToggleRight,
    ToggleLeft,
    ShieldCheck,
    Car,
    AlertCircle,
    ChevronRight,
    Search,
    Edit3,
    Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminProductsPage() {
    const router = useRouter();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', type: 'info', onConfirm: null });
    const [form, setForm] = useState({ name: '', description: '', base_price: '', is_required: false });
    const [errors, setErrors] = useState({});
    const [rateOffset, setRateOffset] = useState(6);
    const { show: showToast } = useToast();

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
        fetchProducts();
    }, [router, showToast]);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const res = await api.get('/products');
            const data = res.data?.items || [];
            setProducts(data.map(p => ({
                ...p,
                category: p.is_required ? '强制险' : '商业险',
                baseRate: `¥${p.base_price}`,
                rules: p.description
            })));
        } catch (error) {
            console.error('Failed to fetch products:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'ONLINE' ? 'OFFLINE' : 'ONLINE';
        try {
            await api.patch(`/admin/products/${id}/status?status=${newStatus}`);
            showToast(`产品状态已更新为${newStatus === 'ONLINE' ? '在线' : '下线'}`, 'success');
            fetchProducts();
        } catch (error) {
            showToast(`状态更新失败：${getErrorMessage(error)}`, 'error');
        }
    };

    const deleteProduct = (id) => {
        setModalConfig({
            isOpen: true,
            title: '确认删除',
            message: '您确定要永久删除此险种吗？此操作将无法撤销。',
            type: 'danger',
            onConfirm: async () => {
                try {
                    await api.delete(`/admin/products/${id}`);
                    showToast('险种产品已删除', 'success');
                    fetchProducts();
                } catch (error) {
                    showToast(`删除失败：${getErrorMessage(error)}`, 'error');
                }
            }
        });
    };

    const createMockProduct = async () => {
        try {
            await api.post('/admin/products', {
                name: '新险种产品 ' + Math.floor(Math.random() * 1000),
                description: '核心规则：按车辆年限及出险频次自动计算系数',
                base_price: 500.0,
                is_required: false
            });
            fetchProducts();
            showModal('新增成功', '新险种产品已成功入库并同步至精算引擎。', 'success');
        } catch (error) {
            showToast(getErrorMessage(error), 'error');
        }
    };

    const showModal = (title, message, type = 'info') => {
        setModalConfig({ isOpen: true, title, message, type });
    };

    const validateProduct = () => {
        const newErrors = {};
        if (!form.name || form.name.length < 2) newErrors.name = '请输入产品名称';
        if (!form.base_price || isNaN(form.base_price)) newErrors.base_price = '请输入合理的基础费率';
        if (!form.description) newErrors.description = '规则描述不能为空';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const openCreateForm = () => {
        setSelectedProduct(null);
        setForm({ name: '', description: '', base_price: '', is_required: false });
        setErrors({});
        setIsEditing(true);
    };

    const openEditForm = (p) => {
        setSelectedProduct(p);
        setForm({
            name: p.name,
            description: p.description,
            base_price: p.base_price,
            is_required: p.is_required
        });
        setErrors({});
        setIsEditing(true);
    };

    const handleSaveProduct = async () => {
        if (!validateProduct()) return;
        try {
            if (selectedProduct) {
                await api.put(`/admin/products/${selectedProduct.id}`, form);
                showToast('产品更新成功', 'success');
            } else {
                await api.post('/admin/products', form);
                showToast('产品新增成功', 'success');
            }
            setIsEditing(false);
            fetchProducts();
        } catch (error) {
            console.error('Save product error:', error);
            showToast(`保存失败：${getErrorMessage(error)}`, 'error');
        }
    };

    return (
        <AdminLayout>
            <div className="space-y-10">
                {/* Header with Add Button */}
                <div className="flex justify-between items-center">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-black text-gray-900 flex items-center gap-3">
                            <Package size={36} className="text-blue-600" />
                            产品与费率配置
                        </h1>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Insurance Product Catalog</p>
                    </div>
                    <button
                        onClick={openCreateForm}
                        className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-3 shadow-xl shadow-blue-900/10 hover:bg-blue-700 transition-all active:scale-95"
                    >
                        <Plus size={20} /> 新增险种产品
                    </button>
                </div>

                {/* Dashboard Snippets */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="glass-card p-8 bg-[#0f172a] text-white space-y-4">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-white/10 rounded-xl text-blue-400">
                                <Settings2 size={24} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">核心配置层</span>
                        </div>
                        <h3 className="text-xl font-black">费率计算引擎 v2.1</h3>
                        <p className="text-[10px] text-gray-400 font-bold leading-relaxed uppercase">当前运行环境：生产集群 A • 算法：线性回归风险因子模型</p>
                    </div>
                    <div className="glass-card p-8 bg-white space-y-4">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-green-50 rounded-xl text-green-600">
                                <ToggleRight size={24} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-green-600">在线状态</span>
                        </div>
                        <h3 className="text-xl font-black">在线产品：12 款</h3>
                        <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div className="bg-green-500 h-full w-[80%]"></div>
                            </div>
                            <span className="text-[10px] font-black text-gray-400">80%</span>
                        </div>
                    </div>
                    <div className="glass-card p-8 bg-white space-y-4">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-red-50 rounded-xl text-red-600">
                                <AlertCircle size={24} />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-red-600">待调优</span>
                        </div>
                        <h3 className="text-xl font-black">高理赔率险种：2 款</h3>
                        <p className="text-[10px] text-gray-400 font-bold leading-relaxed uppercase">建议：调升 15% 基础费率或增加不计免赔条款</p>
                    </div>
                </div>

                {/* Product List */}
                <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50/50 text-gray-400 text-[10px] font-black uppercase tracking-widest border-b border-gray-100">
                                <tr>
                                    <th className="px-8 py-6">险种产品名称</th>
                                    <th className="px-8 py-6">业务分类</th>
                                    <th className="px-8 py-6">基础费率 / 定价</th>
                                    <th className="px-8 py-6">核心精算规则</th>
                                    <th className="px-8 py-6">售卖状态</th>
                                    <th className="px-8 py-6 text-right">配置管理</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {products.map((p, i) => (
                                    <tr key={p.id} className="hover:bg-gray-50/20 transition-colors group">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all">
                                                    <ShieldCheck size={20} />
                                                </div>
                                                <div className="font-black text-gray-900 text-sm">{p.name}</div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 font-bold text-gray-500 text-xs">
                                            {p.category}
                                        </td>
                                        <td className="px-8 py-6 font-black text-blue-600 text-xs">
                                            {p.baseRate}
                                        </td>
                                        <td className="px-8 py-6 font-bold text-gray-400 text-[10px] uppercase">
                                            {p.rules}
                                        </td>
                                        <td className="px-8 py-6">
                                            <button
                                                onClick={() => toggleStatus(p.id, p.status)}
                                                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black transition-all ${p.status === 'ONLINE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
                                            >
                                                {p.status === 'ONLINE' ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                                                {p.status === 'ONLINE' ? '正在售卖' : '已下线'}
                                            </button>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openEditForm(p)}
                                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                >
                                                    <Edit3 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => deleteProduct(p.id)}
                                                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Rate Config Modal Mockup (Info Area) */}
                <div className="bg-blue-600 rounded-[32px] p-12 text-white relative overflow-hidden shadow-2xl">
                    <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                        <div className="space-y-6">
                            <h2 className="text-4xl font-black leading-tight">全局精算费率调整</h2>
                            <p className="text-blue-100 font-medium leading-relaxed italic opacity-80">"在此可以统一调整所有商业险种的基础波动系数。调增将平滑增加整体保费收入，调减将增强市场竞争力。"</p>
                            <div className="flex gap-4 pt-4">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-300">当前全局系数</p>
                                    <p className="text-3xl font-black">1.025</p>
                                </div>
                                <div className="w-px bg-blue-500/50"></div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-300">上次调整时间</p>
                                    <p className="text-lg font-black italic">2026-02-01</p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-xl rounded-[24px] p-8 border border-white/10 space-y-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-blue-200">费率波动偏移量 (%)</label>
                                <div className="relative h-2 bg-white/20 rounded-full mt-4">
                                    <input
                                        type="range"
                                        min="-20"
                                        max="20"
                                        value={rateOffset}
                                        onChange={(e) => setRateOffset(parseInt(e.target.value))}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    />
                                    <div
                                        className="absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-white rounded-full shadow-lg border-4 border-blue-600 transition-all pointer-events-none"
                                        style={{ left: `${((rateOffset + 20) / 40) * 100}%`, transform: 'translate(-50%, -50%)' }}
                                    ></div>
                                    <div
                                        className="bg-white h-full rounded-full transition-all"
                                        style={{ width: `${((rateOffset + 20) / 40) * 100}%` }}
                                    ></div>
                                </div>
                                <div className="flex justify-between text-[10px] font-bold mt-2">
                                    <span>-20% (降费)</span>
                                    <span className="text-white bg-blue-500 px-2 py-0.5 rounded-full">{rateOffset > 0 ? `+${rateOffset}%` : `${rateOffset}%`} (当前)</span>
                                    <span>+20% (加费)</span>
                                </div>
                            </div>
                            <button
                                onClick={() => showModal('全局配置提交', `已提交 ${rateOffset > 0 ? '+' : ''}${rateOffset}% 费率精算偏移量至风控审核决策链，预计生效时间：下一自然日 00:00。`, 'success')}
                                className="w-full bg-white text-blue-600 rounded-2xl py-4 font-black text-sm uppercase tracking-widest hover:bg-blue-50 transition-all active:scale-95"
                            >
                                应用全局配置更改
                            </button>
                        </div>
                    </div>
                    {/* Abstract Circle in background */}
                    <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/2 w-96 h-96 bg-white/5 rounded-full blur-3xl -z-0"></div>
                </div>
                {/* Product Form Overlay */}
                <AnimatePresence>
                    {isEditing && (
                        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-6 bg-gray-900/40 backdrop-blur-md">
                            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white w-full max-w-lg rounded-[32px] overflow-hidden shadow-2xl">
                                <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                    <h3 className="text-xl font-black">{selectedProduct ? '编辑险种规则' : '新增精算险种'}</h3>
                                    <button onClick={() => setIsEditing(false)} className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:bg-white hover:text-gray-900 transition-all"><Plus style={{ transform: 'rotate(45deg)' }} /></button>
                                </div>
                                <div className="p-8 space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">产品名称</label>
                                        <input className={`input-field w-full ${errors.name ? 'border-red-500 bg-red-50' : ''}`} value={form.name} onChange={e => { setForm({ ...form, name: e.target.value }); setErrors({ ...errors, name: null }); }} placeholder="例如：机动车损失险" />
                                        {errors.name && <p className="text-[10px] text-red-500 font-bold">{errors.name}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">基础费率 (定价)</label>
                                        <input type="number" className={`input-field w-full ${errors.base_price ? 'border-red-500 bg-red-50' : ''}`} value={form.base_price} onChange={e => { setForm({ ...form, base_price: e.target.value }); setErrors({ ...errors, base_price: null }); }} placeholder="例如：1000.00" />
                                        {errors.base_price && <p className="text-[10px] text-red-500 font-bold">{errors.base_price}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">核心精算规则描述</label>
                                        <textarea rows="3" className={`input-field w-full py-4 resize-none ${errors.description ? 'border-red-500 bg-red-50' : ''}`} value={form.description} onChange={e => { setForm({ ...form, description: e.target.value }); setErrors({ ...errors, description: null }); }} placeholder="描述该险种的计算逻辑或适用范围..." />
                                        {errors.description && <p className="text-[10px] text-red-500 font-bold">{errors.description}</p>}
                                    </div>
                                    <div className="flex items-center gap-4 py-2">
                                        <input type="checkbox" id="is_required" checked={form.is_required} onChange={e => setForm({ ...form, is_required: e.target.checked })} className="w-5 h-5 accent-blue-600 rounded cursor-pointer" />
                                        <label htmlFor="is_required" className="text-sm font-bold text-gray-700 cursor-pointer">设为必选险种 (如交强险)</label>
                                    </div>
                                    <div className="flex gap-4 pt-4">
                                        <button onClick={() => setIsEditing(false)} className="flex-1 py-4 glass-card hover:bg-gray-50 font-black text-xs uppercase tracking-widest transition-all">取消</button>
                                        <button onClick={handleSaveProduct} className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95">提交保存</button>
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
