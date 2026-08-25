import React, { createContext, useContext, useState, useCallback } from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const ToastContext = createContext(null);

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const show = useCallback((message, type = 'info', duration = 3000) => {
        const id = Math.random().toString(36).substr(2, 9);
        setToasts((prev) => [...prev, { id, message, type, duration }]);
        
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
    }, []);

    const remove = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ show }}>
            {children}
            <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
                <AnimatePresence>
                    {toasts.map((toast) => (
                        <motion.div
                            key={toast.id}
                            initial={{ opacity: 0, x: 50, scale: 0.9 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 20, scale: 0.95 }}
                            className={`pointer-events-auto flex items-center gap-3 p-4 pr-10 rounded-2xl shadow-xl border min-w-[320px] max-w-[480px] bg-white ${
                                toast.type === 'success' ? 'border-green-100 text-green-800' :
                                toast.type === 'error' ? 'border-red-100 text-red-800' :
                                toast.type === 'warning' ? 'border-orange-100 text-orange-800' :
                                'border-blue-100 text-blue-800'
                            }`}
                        >
                            <div className={`p-2 rounded-xl ${
                                toast.type === 'success' ? 'bg-green-50 text-green-600' :
                                toast.type === 'error' ? 'bg-red-50 text-red-600' :
                                toast.type === 'warning' ? 'bg-orange-50 text-orange-600' :
                                'bg-blue-50 text-blue-600'
                            }`}>
                                {toast.type === 'success' ? <CheckCircle2 size={20} /> :
                                 toast.type === 'error' ? <AlertCircle size={20} /> :
                                 toast.type === 'warning' ? <AlertTriangle size={20} /> :
                                 <Info size={20} />}
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-bold">{toast.message}</p>
                            </div>
                            <button 
                                onClick={() => remove(toast.id)}
                                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
};
