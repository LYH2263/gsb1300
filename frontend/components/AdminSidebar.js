import Link from 'next/link';
import { useRouter } from 'next/router';
import {
    LayoutDashboard,
    ShieldCheck,
    MessageSquare,
    Users,
    Package,
    BarChart3,
    LogOut,
    Menu,
    X
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { clearAuth, getCurrentUser } from '../lib/auth';

export default function AdminSidebar() {
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(true);
    const [role, setRole] = useState(null);

    useEffect(() => {
        const user = getCurrentUser();
        if (user) setRole(user.role);
    }, []);

    const navItems = [
        { name: '工作台概览', icon: <LayoutDashboard size={20} />, path: '/admin', roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] },
        { name: '保单管理', icon: <ShieldCheck size={20} />, path: '/admin/policies', roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] },
        { name: '理赔审核', icon: <MessageSquare size={20} />, path: '/admin/claims', roles: ['ADMIN', 'AUDITOR'] },
        { name: '客户管理', icon: <Users size={20} />, path: '/admin/customers', roles: ['ADMIN', 'OPERATOR'] },
        { name: '产品配置', icon: <Package size={20} />, path: '/admin/products', roles: ['ADMIN'] },
        { name: '数据统计', icon: <BarChart3 size={20} />, path: '/admin/stats', roles: ['ADMIN', 'AUDITOR'] },
    ];
 
    const filteredItems = navItems.filter(item =>
        item.roles.includes(role?.toString().toUpperCase())
    );

    const handleLogout = () => {
        clearAuth();
        router.push('/admin/login');
    };

    return (
        <>
            {/* Mobile Toggle */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="lg:hidden fixed bottom-6 right-6 z-50 p-4 bg-blue-600 text-white rounded-full shadow-2xl"
            >
                {isOpen ? <X /> : <Menu />}
            </button>

            <aside className={`fixed top-0 left-0 h-screen bg-[#0f172a] text-white transition-all duration-300 z-40 ${isOpen ? 'w-64' : 'w-0 -translate-x-full lg:w-20 lg:translate-x-0'}`}>
                <div className="flex flex-col h-full p-4 overflow-hidden">
                    {/* Logo Area */}
                    <div className="flex items-center gap-3 px-2 py-6 mb-8 border-b border-white/5">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shrink-0">
                            <ShieldCheck size={24} />
                        </div>
                        {isOpen && <span className="text-lg font-black tracking-tight whitespace-nowrap">全方位后台</span>}
                    </div>

                    {/* Nav Links */}
                    <nav className="flex-1 space-y-2">
                        {filteredItems.map((item) => (
                            <Link
                                key={item.path}
                                href={item.path}
                                className={`flex items-center gap-4 px-4 py-4 rounded-2xl transition-all group ${router.pathname === item.path ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                            >
                                <div className={`${router.pathname === item.path ? 'text-white' : 'group-hover:text-blue-400'} transition-colors`}>
                                    {item.icon}
                                </div>
                                {isOpen && <span className="font-bold text-sm">{item.name}</span>}
                            </Link>
                        ))}
                    </nav>

                    {/* Footer / Logout */}
                    <div className="pt-4 mt-4 border-t border-white/5">
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all group"
                        >
                            <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
                            {isOpen && <span className="font-bold text-sm">退出登录</span>}
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}
