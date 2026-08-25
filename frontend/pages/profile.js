import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';
import api from '../lib/api';
import { isAuthenticated, getCurrentUser, clearAuth } from '../lib/auth';
import { User, ShieldCheck, History, Settings, ChevronRight, LogOut, Car, Lock, Smartphone, CreditCard, CheckCircle, X, Shield, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConfirmModal from '../components/ConfirmModal';

const API_BASE = 'http://localhost:61300';

export default function ProfilePage() {
    const router = useRouter();
    const [user, setUser] = useState({
        name: '加载中...',
        phone: '---',
        id_number: '---',
        email: '---',
        avatar: '',
        level: '普通会员'
    });
    const [vehicle, setVehicle] = useState(null);
    const [stats, setStats] = useState({ policies: 0, claims: 0 });
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isPassOpen, setIsPassOpen] = useState(false);
    const [isManageVehicleOpen, setIsManageVehicleOpen] = useState(false);
    const [isAddressOpen, setIsAddressOpen] = useState(false);
    const [editForm, setEditForm] = useState({ ...user });

    useEffect(() => {
        if (!isAuthenticated()) {
            router.push('/login');
            return;
        }

        const currentUser = getCurrentUser();
        if (currentUser) {
            setUser({
                name: currentUser.full_name || '未命名',
                phone: currentUser.phone || '未绑定',
                id_number: currentUser.id_card || '未认证',
                email: currentUser.email || '未设置',
                avatar: '',
                level: currentUser.role === 'ADMIN' ? '管理员' : '核心会员'
            });
        }

        api.get('/policies')
            .then(res => setStats(prev => ({ ...prev, policies: res.data?.total || 0 })))
            .catch(err => console.error('获取保单失败:', err));
            
        api.get('/claims')
            .then(res => setStats(prev => ({ ...prev, claims: res.data?.total || 0 })))
            .catch(err => console.error('获取理赔失败:', err));
    }, []);

    const handleLogout = () => {
        clearAuth();
        router.push('/login');
    };

    const menuItems = [
        { title: '我的保单', icon: <ShieldCheck className="text-blue-600" />, count: stats.policies, link: '/policies' },
        { title: '理赔记录', icon: <History className="text-orange-600" />, count: stats.claims, link: '/claims' },
        { title: '消息中心', icon: <Bell className="text-purple-600" />, link: '#' },
    ];

    const Modal = ({ isOpen, onClose, title, children }) => (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="glass-card max-w-md w-full p-8 space-y-6 shadow-2xl border-white/30"
                    >
                        <div className="flex justify-between items-center">
                            <h3 className="text-xl font-black">{title}</h3>
                            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={20} /></button>
                        </div>
                        {children}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );

    return (
        <Layout>
            <div className="max-w-2xl mx-auto space-y-6 pb-20">
                {/* Profile Header */}
                <div className="glass-card p-8 flex items-center gap-6 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-blue-600/20 transition-all duration-700"></div>
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-xl">
                        <User size={40} />
                    </div>
                    <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-black">{user.name}</h1>
                            <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-[10px] font-black rounded-full uppercase">{user.level}</span>
                        </div>
                        <p className="text-gray-400 text-sm font-medium">{user.phone}</p>
                    </div>
                    <button
                        onClick={() => {
                            setEditForm({ ...user });
                            setIsEditOpen(true);
                        }}
                        className="px-4 py-2 bg-gray-50 text-gray-400 text-xs font-black rounded-xl hover:bg-gray-100 transition-colors"
                    >
                        编辑资料
                    </button>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <a href="/policies" className="glass-card p-6 flex flex-col items-center gap-2 hover:border-blue-200 transition-all group border-2 border-transparent">
                        <div className="text-3xl font-black text-blue-600 group-hover:scale-110 transition-transform">{stats.policies}</div>
                        <div className="text-xs text-gray-500 font-bold">有效保单</div>
                    </a>
                    <a href="/claims" className="glass-card p-6 flex flex-col items-center gap-2 hover:border-orange-200 transition-all group border-2 border-transparent">
                        <div className="text-3xl font-black text-orange-600 group-hover:scale-110 transition-transform">{stats.claims}</div>
                        <div className="text-xs text-gray-500 font-bold">理赔记录</div>
                    </a>
                </div>

                {/* Vehicle Section */}
                <div className="glass-card p-6 space-y-4">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="font-black text-lg flex items-center gap-2">
                            <Car size={20} className="text-blue-600" /> 我的车辆
                        </h3>
                        <button
                            onClick={() => setIsManageVehicleOpen(true)}
                            className="text-xs font-bold text-blue-600 hover:opacity-70"
                        >
                            管理车辆
                        </button>
                    </div>
                    {vehicle ? (
                        <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100 flex items-center gap-4">
                            <div className="p-3 bg-white rounded-xl shadow-sm"><Car size={24} className="text-gray-400" /></div>
                            <div className="flex-1 leading-tight">
                                <div className="font-black text-gray-900">{vehicle.plate}</div>
                                <div className="text-[10px] text-gray-400 font-bold uppercase mt-0.5">{vehicle.brand} {vehicle.model}</div>
                            </div>
                            <div className="text-[10px] font-black text-green-500 bg-green-50 px-2 py-1 rounded-full uppercase">已认证</div>
                        </div>
                    ) : (
                        <div className="p-10 border-2 border-dashed border-gray-100 rounded-3xl text-center space-y-2">
                            <div className="text-gray-300 font-bold text-sm">暂无绑定车辆</div>
                            <button onClick={() => router.push('/quote')} className="text-xs text-blue-600 font-black hover:underline underline-offset-4">立即去投保绑定 →</button>
                        </div>
                    )}
                </div>

                {/* Settings Menu */}
                <div className="glass-card divide-y divide-gray-100">
                    {menuItems.map((item, i) => (
                        <a key={i} href={item.link} className="flex items-center justify-between p-5 hover:bg-gray-50/50 transition-colors group">
                            <div className="flex items-center gap-4">
                                <div className="p-2.5 bg-gray-50 rounded-xl group-hover:scale-110 transition-transform">{item.icon}</div>
                                <span className="font-bold text-gray-700">{item.title}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                {item.count !== undefined && <span className="bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full text-[10px] font-black">{item.count}</span>}
                                <ChevronRight className="text-gray-300" size={18} />
                            </div>
                        </a>
                    ))}
                    <button
                        onClick={() => setIsPassOpen(true)}
                        className="w-full flex items-center justify-between p-5 hover:bg-gray-50/50 transition-colors group"
                    >
                        <div className="flex items-center gap-4">
                            <div className="p-2.5 bg-gray-50 rounded-xl group-hover:scale-110 transition-transform"><Lock size={18} className="text-red-500" /></div>
                            <span className="font-bold text-gray-700">修改登录密码</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black text-orange-500 px-2 py-1 bg-orange-50 rounded-full">安全等级：中</span>
                            <ChevronRight className="text-gray-300" size={18} />
                        </div>
                    </button>
                    <button
                        onClick={() => setIsAddressOpen(true)}
                        className="w-full flex items-center justify-between p-5 hover:bg-gray-50/50 transition-colors group"
                    >
                        <div className="flex items-center gap-4">
                            <div className="p-2.5 bg-gray-50 rounded-xl group-hover:scale-110 transition-transform"><CreditCard size={18} className="text-green-600" /></div>
                            <span className="font-bold text-gray-700">收货地址管理</span>
                        </div>
                        <ChevronRight className="text-gray-300" size={18} />
                    </button>
                </div>

                {/* Footer Actions */}
                <button
                    onClick={handleLogout}
                    className="w-full py-4 text-gray-400 font-bold hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all flex items-center justify-center gap-2 group"
                >
                    <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" /> 退出当前账号
                </button>
            </div>

            {/* Edit Profile Modal */}
            <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="编辑个人资料">
                <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase">真实姓名</label>
                        <input
                            type="text"
                            className="input-field w-full outline-none"
                            value={editForm.name}
                            onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase">手机号码</label>
                        <input
                            type="tel"
                            className="input-field w-full outline-none"
                            value={editForm.phone}
                            onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase">身份证号</label>
                        <input
                            type="text"
                            className="input-field w-full outline-none"
                            value={editForm.id_number}
                            onChange={e => setEditForm({ ...editForm, id_number: e.target.value })}
                        />
                    </div>
                    <button
                        onClick={() => {
                            setUser({ ...user, ...editForm });
                            setIsEditOpen(false);
                        }}
                        className="btn-primary w-full py-4 mt-4 font-black text-sm uppercase flex items-center justify-center gap-2"
                    >
                        保存修改 <CheckCircle size={18} />
                    </button>
                </div>
            </Modal>

            {/* Change Password Modal */}
            <Modal isOpen={isPassOpen} onClose={() => setIsPassOpen(false)} title="修改登录密码">
                <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase">当前密码</label>
                        <input type="password" placeholder="请输入当前密码" className="input-field w-full outline-none" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase">新密码</label>
                        <input type="password" placeholder="请输入新密码" className="input-field w-full outline-none" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase">确认新密码</label>
                        <input type="password" placeholder="请再次输入新密码" className="input-field w-full outline-none" />
                    </div>
                    <button
                        onClick={() => setIsPassOpen(false)}
                        className="btn-primary w-full py-4 mt-4 font-black text-sm uppercase"
                    >
                        确认重置
                    </button>
                    <p className="text-[10px] text-center text-gray-400 font-medium italic">建议使用字母、数字及特殊符号的组合以增强安全性</p>
                </div>
            </Modal>

            <ConfirmModal
                isOpen={isManageVehicleOpen}
                onClose={() => setIsManageVehicleOpen(false)}
                onConfirm={() => setIsManageVehicleOpen(false)}
                title="车辆库管理"
                message="系统检测到您已绑定当前车辆。如需更新车辆信息或解绑，请前往 CareInsure 线下网点进行人工核验，或上传最新的行驶证原件影像资料。"
                type="info"
            />

            <ConfirmModal
                isOpen={isAddressOpen}
                onClose={() => setIsAddressOpen(false)}
                onConfirm={() => setIsAddressOpen(false)}
                title="地址管理"
                message="您的收货地址信息已同步至顺丰保价系统。目前仅支持保单纸质原件寄送地址管理，电子保单将直接发送至您的预留邮箱。"
                type="info"
            />
        </Layout>
    );
}
