import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminSidebar from './AdminSidebar';
import { ShieldAlert, Bell, Search, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { isAdmin, getCurrentUser } from '../lib/auth';
import { useToast } from './Toast';

export default function AdminLayout({ children }) {
    const router = useRouter();
    const [role, setRole] = useState(null);
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showNotifications, setShowNotifications] = useState(false);
    const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
    const { show: showToast } = useToast();

    const navSuggestions = [
        { label: '查看理赔列表', route: '/admin/claims', keyword: '理赔', roles: ['ADMIN', 'AUDITOR'] },
        { label: '管理客户账号', route: '/admin/customers', keyword: '客户', roles: ['ADMIN', 'OPERATOR'] },
        { label: '配置保险产品', route: '/admin/products', keyword: '产品', roles: ['ADMIN'] },
        { label: '审核保单订单', route: '/admin/policies', keyword: '保单', roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] },
        { label: '查看统计报表', route: '/admin/stats', keyword: '统计', roles: ['ADMIN', 'AUDITOR'] }
    ];

    const notifications = [
        { id: 1, title: '欢迎登录系统', time: '刚刚', desc: `欢迎回来，${user?.full_name || '管理员'}。系统已准备就绪。`, type: 'success' },
        { id: 2, title: '安全审计日志', time: '5分钟前', desc: '您的登录 IP 已记录，系统运行状态正常。', type: 'info' }
    ];

    useEffect(() => {
        // 只在客户端且路由准备好后执行
        if (!router.isReady) return;
        
        const checkAuth = () => {
            const user = getCurrentUser();
            
            if (!user || !['ADMIN', 'OPERATOR', 'AUDITOR'].includes(user.role)) {
                router.replace('/admin/login');
                return;
            }
            
            setRole(user.role);
            setUser(user);
            localStorage.setItem('adminRole', user.role);
            setIsLoading(false);
        };
        
        checkAuth();
    }, [router.isReady]);

    const handleSearch = (e) => {
        if (e.key === 'Enter') {
            const suggestion = filteredSuggestions[0];
            if (suggestion) {
                router.push(suggestion.route);
                setSearchQuery('');
                setShowSearchSuggestions(false);
            } else {
                showToast(`未找到与“${searchQuery}”匹配的功能入口`, 'warning');
            }
        }
    };

    const filteredSuggestions = navSuggestions.filter(s =>
        (s.keyword.includes(searchQuery) || s.label.includes(searchQuery)) &&
        s.roles.includes(role?.toString().toUpperCase())
    );

    // 加载中显示空白页面，避免闪烁
    if (isLoading || !role) {
        return (
            <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-sm text-gray-500 font-medium">正在加载管理后台...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f8fafc] flex">
            <AdminSidebar />

            <div className="flex-1 lg:ml-20 xl:ml-64 transition-all duration-300">
                {/* Top Navbar */}
                <header className="sticky top-0 z-30 w-full bg-white/80 backdrop-blur-xl border-b border-gray-100 px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-[10px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1.5 rounded-full">
                            <ShieldAlert size={12} /> 当前账号：{role === 'ADMIN' ? '系统管理员' : role === 'AUDITOR' ? '高级审核员' : '业务操作员'}
                        </div>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="relative hidden md:block">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                placeholder="搜索功能 (如: 理赔, 客户)..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setShowSearchSuggestions(e.target.value.length > 0);
                                }}
                                onKeyDown={handleSearch}
                                onFocus={() => searchQuery.length > 0 && setShowSearchSuggestions(true)}
                                className="bg-gray-50 border-none rounded-xl py-2 pl-10 pr-4 text-xs font-medium w-64 focus:ring-2 focus:ring-blue-100 transition-all outline-none"
                            />

                            {/* Search Suggestions Dropdown */}
                            <AnimatePresence>
                                {showSearchSuggestions && filteredSuggestions.length > 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 p-2"
                                    >
                                        {filteredSuggestions.map((s, i) => (
                                            <button
                                                key={i}
                                                onClick={() => {
                                                    router.push(s.route);
                                                    setSearchQuery('');
                                                    setShowSearchSuggestions(false);
                                                }}
                                                className="w-full text-left px-4 py-3 hover:bg-blue-50 rounded-xl transition-colors flex items-center justify-between group"
                                            >
                                                <span className="text-xs font-bold text-gray-700">{s.label}</span>
                                                <span className="text-[10px] font-black text-blue-300 opacity-0 group-hover:opacity-100 transition-opacity">跳转 →</span>
                                            </button>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className={`transition-colors relative p-2 rounded-xl ${showNotifications ? 'bg-blue-50 text-blue-600' : 'text-gray-400 hover:text-blue-600'}`}
                            >
                                <Bell size={20} />
                                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                            </button>

                            {/* Notifications Dropdown */}
                            <AnimatePresence>
                                {showNotifications && (
                                    <>
                                        <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                                            className="absolute top-full right-0 mt-2 w-80 bg-white rounded-3xl shadow-2xl border border-gray-100 z-50 overflow-hidden"
                                        >
                                            <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                                                <h3 className="text-sm font-black text-gray-900">系统通知</h3>
                                                <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-full">{notifications.length} 未读</span>
                                            </div>
                                            <div className="max-h-[400px] overflow-y-auto">
                                                {notifications.map((n) => (
                                                    <div key={n.id} className="p-6 hover:bg-gray-50 transition-colors border-b border-gray-50 group cursor-pointer">
                                                        <div className="flex justify-between items-start mb-1">
                                                            <p className="text-xs font-bold text-gray-900">{n.title}</p>
                                                            <p className="text-[10px] text-gray-400 font-medium">{n.time}</p>
                                                        </div>
                                                        <p className="text-xs text-gray-500 leading-relaxed">{n.desc}</p>
                                                    </div>
                                                ))}
                                            </div>
                                            <button
                                                onClick={() => {
                                                    showToast('历史通知已同步完成', 'success');
                                                }}
                                                className="w-full py-4 text-[10px] font-black text-gray-400 hover:text-blue-600 uppercase tracking-widest transition-colors bg-gray-50/50"
                                            >
                                                查看全部历史通知 (已同步)
                                            </button>
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>
                        <div className="h-8 w-[1px] bg-gray-100"></div>
                        <div className="flex items-center gap-3">
                            <div className="text-right hidden sm:block">
                                <p className="text-xs font-black text-gray-900 leading-none">{user?.full_name || '管理员'}</p>
                                <p className="text-[10px] font-bold text-gray-400 mt-1 uppercase">ID: {user?.id || '---'}</p>
                            </div>
                            <div className="w-10 h-10 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400">
                                <User size={20} />
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="p-8 pb-24">
                    {children}
                </main>

                <footer className="px-8 py-6 text-center text-gray-300 text-[10px] font-bold uppercase tracking-widest">
                    © 2026 Enterprise Insurance Management System • Internal Use Only
                </footer>
            </div>
        </div>
    );
}
