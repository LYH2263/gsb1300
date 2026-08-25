import React from 'react';
import { ShieldAlert, RefreshCcw, Home } from 'lucide-react';
import { motion } from 'framer-motion';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        // 更新 state 以便下一次渲染能够显示降级 UI
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        // 你也可以将错误日志上报给服务器
        console.error("Uncaught error:", error, errorInfo);
        this.setState({ error, errorInfo });
    }

    render() {
        if (this.state.hasError) {
            // 你可以自定义降级渲染的 UI
            return (
                <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="glass-card max-w-xl w-full p-12 text-center space-y-8 shadow-2xl border-red-100"
                    >
                        <div className="w-24 h-24 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
                            <ShieldAlert size={48} />
                        </div>
                        
                        <div className="space-y-2">
                            <h1 className="text-3xl font-black text-gray-900 tracking-tight">抱歉，系统出现了一点意外</h1>
                            <p className="text-gray-500 font-medium">应用在渲染过程中遇到不可恢复的错误。我们已记录此异常，并深感抱歉。</p>
                        </div>

                        <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-left overflow-hidden">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">错误详细摘要</p>
                            <p className="text-xs font-mono text-red-500 break-all leading-relaxed">
                                {this.state.error?.toString() || 'Unknown Runtime Exception'}
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4 pt-4">
                            <button 
                                onClick={() => window.location.reload()}
                                className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-900/10 transition-all active:scale-95 flex items-center justify-center gap-2"
                            >
                                <RefreshCcw size={18} /> 尝试刷新页面
                            </button>
                            <a 
                                href="/"
                                className="flex-1 bg-white border border-gray-200 text-gray-700 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-gray-50 transition-all active:scale-95 flex items-center justify-center gap-2"
                            >
                                <Home size={18} /> 返回系统首页
                            </a>
                        </div>
                        
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">
                            如果问题持续存在，请联系 IT 运维部门 (Internal ID: ERR_UI_BREAKBACK)
                        </p>
                    </motion.div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
