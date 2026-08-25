import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { UserCircle } from 'lucide-react';
import { getCurrentUser } from '../lib/auth';

export default function Layout({ children }) {
    const router = useRouter();
    const [displayName, setDisplayName] = useState('个人中心');

    useEffect(() => {
        const user = getCurrentUser();
        setDisplayName(user?.full_name || '个人中心');
    }, []);

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="sticky top-0 z-40 w-full bg-white/70 backdrop-blur-lg border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                    <Link href="/" className="text-2xl font-black bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">

                    </Link>

                    <div className="hidden md:flex space-x-6 text-sm font-medium text-gray-600">
                        <Link href="/" className={`${router.pathname === '/' ? 'text-blue-600' : 'hover:text-blue-600'} transition-colors`}>首页</Link>
                        <Link href="/quote" className={`${router.pathname.startsWith('/quote') ? 'text-blue-600' : 'hover:text-blue-600'} transition-colors`}>车险计价</Link>
                        <Link href="/policies" className={`${router.pathname.startsWith('/policies') ? 'text-blue-600' : 'hover:text-blue-600'} transition-colors`}>保单查询</Link>
                        <Link href="/claims" className={`${router.pathname.startsWith('/claims') ? 'text-blue-600' : 'hover:text-blue-600'} transition-colors`}>理赔报案</Link>
                        <Link href="/help" className={`${router.pathname.startsWith('/help') ? 'text-blue-600' : 'hover:text-blue-600'} transition-colors`}>帮助中心</Link>
                    </div>

                    <div className="flex items-center space-x-4">
                        <Link href="/profile" className="flex items-center gap-2 group">
                            <span className="text-xs font-black text-gray-500 group-hover:text-blue-600 transition-colors">
                                {displayName}
                            </span>
                            <UserCircle className={`${router.pathname.startsWith('/profile') ? 'text-blue-600' : 'text-gray-400'} cursor-pointer group-hover:text-blue-600 transition-colors`} />
                        </Link>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 py-8">
                {children}
            </main>

            <footer className="mt-20 border-t border-gray-100 bg-white py-10 text-center text-gray-400 text-sm">
                © 2026  全方位车险保障系统. All rights reserved.
            </footer>
        </div>
    );
}
