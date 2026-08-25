import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, Info, CheckCircle } from 'lucide-react';

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, message, type = 'danger' }) {
    const getIcon = () => {
        switch(type) {
            case 'danger':
                return <AlertTriangle size={28} />;
            case 'success':
                return <CheckCircle size={28} />;
            case 'info':
                return <Info size={28} />;
            default:
                return <AlertTriangle size={28} />;
        }
    };

    const getIconColor = () => {
        switch(type) {
            case 'danger':
                return 'bg-red-100 text-red-600';
            case 'success':
                return 'bg-green-100 text-green-600';
            case 'info':
                return 'bg-blue-100 text-blue-600';
            default:
                return 'bg-blue-100 text-blue-600';
        }
    };

    const getButtonColor = () => {
        switch(type) {
            case 'danger':
                return 'bg-red-600 hover:bg-red-700 shadow-red-200';
            case 'success':
                return 'bg-green-600 hover:bg-green-700 shadow-green-200';
            case 'info':
                return 'bg-blue-600 hover:bg-blue-700 shadow-blue-200';
            default:
                return 'bg-blue-600 hover:bg-blue-700 shadow-blue-200';
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="glass-card max-w-md w-full p-8 space-y-6 shadow-2xl border-white/30"
                    >
                        <div className="flex items-start justify-between">
                            <div className={`p-4 rounded-2xl ${getIconColor()}`}>
                                {getIcon()}
                            </div>
                            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <h3 className="text-2xl font-black text-gray-900">{title}</h3>
                            <p className="text-gray-600 leading-relaxed">{message}</p>
                        </div>

                        <div className="flex gap-4 justify-end pt-4">
                            {onConfirm ? (
                                <>
                                    <button onClick={onClose} className="px-6 py-3 font-semibold text-gray-500 hover:text-gray-700 transition-colors">
                                        取消
                                    </button>
                                    <button
                                        onClick={() => { onConfirm(); onClose(); }}
                                        className={`px-8 py-3 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg ${getButtonColor()}`}
                                    >
                                        确定
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={onClose}
                                    className={`px-8 py-3 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg ${getButtonColor()}`}
                                >
                                    知道了
                                </button>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
