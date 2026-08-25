import { useState, useEffect } from 'react';
import api from '../../lib/api';
import AdminLayout from '../../components/AdminLayout';
import ConfirmModal from '../../components/ConfirmModal';
import { useToast } from '../../components/Toast';
import {
    BarChart3,
    Download,
    Calendar,
    TrendingUp,
    ArrowUpRight,
    ArrowDownRight,
    PieChart,
    Activity,
    FileSpreadsheet
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function AdminStatsPage() {
    const { show: showToast } = useToast();
    const [mounted, setMounted] = useState(false);
    const [timeframe, setTimeframe] = useState('MONTH'); // DAY, MONTH, YEAR
    const [isExporting, setIsExporting] = useState(false);
    const [exportTitle, setExportTitle] = useState('');
    const [kpis, setKpis] = useState([]);
    const [trendData, setTrendData] = useState([]);
    const [isDownloading, setIsDownloading] = useState(false);

    useEffect(() => {
        setMounted(true);
        api.get('/admin/stats/kpi').then(res => setKpis(res.data));
        api.get('/admin/stats/trend').then(res => setTrendData(res.data));
    }, []);

    const handleDownload = async (title = '业务月报分析') => {
        const reportTitle = typeof title === 'string' ? title : '全局业务分析报表';
        setExportTitle(reportTitle);
        setIsExporting(true); // Show the modal
        setIsDownloading(true); // Show button loading state

        try {
            const response = await api({
                url: '/admin/reports/export',
                method: 'GET',
                responseType: 'blob'
            });

            const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            // Format a safe filename and ensure .xlsx extension
            const safeTitle = reportTitle.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '_');
            const fileName = `${safeTitle.substring(0, 50)}_${new Date().toISOString().split('T')[0]}.xlsx`;

            link.setAttribute('download', fileName);
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();

            // Cleanup
            setTimeout(() => {
                if (document.body.contains(link)) document.body.removeChild(link);
                window.URL.revokeObjectURL(url);
            }, 1000);

        } catch (error) {
            console.error('Download failed:', error);
            showToast('下载失败，请检查网络或后端服务状态。', 'error');
        } finally {
            setIsDownloading(false);
        }
    };

    const mainStats = kpis.length > 0 ? kpis.map((k, i) => ({
        ...k,
        icon: i === 0 ? <TrendingUp size={24} /> : i === 1 ? <Activity size={24} /> : i === 2 ? <PieChart size={24} /> : <BarChart3 size={24} />
    })) : [
        { label: '本月保费收入', val: '¥0.00', trend: '0%', up: true, icon: <TrendingUp size={24} /> },
        { label: '新增投保数量', val: '0', trend: '0%', up: true, icon: <Activity size={24} /> },
        { label: '结案理赔率', val: '0%', trend: '0%', up: true, icon: <PieChart size={24} /> },
        { label: '平均客单价', val: '¥0', trend: '0%', up: false, icon: <BarChart3 size={24} /> },
    ];

    return (
        <AdminLayout>
            <div className="space-y-10">
                {/* Header with Export */}
                <div className="flex justify-between items-center">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-black text-gray-900 flex items-center gap-3">
                            <BarChart3 size={36} className="text-blue-600" />
                            业务数据分析洞察
                        </h1>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Business Intelligence & Reporting</p>
                    </div>
                    <div className="flex gap-4">
                        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-gray-100 shadow-sm">
                            <Calendar size={16} className="text-gray-400" />
                            <select
                                value={timeframe}
                                onChange={(e) => setTimeframe(e.target.value)}
                                className="text-xs font-black bg-transparent outline-none cursor-pointer pr-4"
                            >
                                <option value="DAY">本日数据</option>
                                <option value="MONTH">本月周期</option>
                                <option value="YEAR">年度统计</option>
                            </select>
                        </div>
                        <button
                            onClick={() => handleDownload('全局业务分析报表')}
                            disabled={isDownloading}
                            className={`bg-[#0f172a] text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 shadow-xl transition-all active:scale-95 ${isDownloading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-800'}`}
                        >
                            {isDownloading ? (
                                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                                    <Activity size={18} />
                                </motion.div>
                            ) : <Download size={18} />}
                            {isDownloading ? '正在生成...' : '导出分析报表'}
                        </button>
                    </div>
                </div>

                {/* Main KPIs */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {mainStats.map((stat, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="glass-card p-8 bg-white space-y-4"
                        >
                            <div className="flex justify-between items-start">
                                <div className="p-3 bg-gray-50 rounded-xl text-gray-400">
                                    {stat.icon}
                                </div>
                                <div className={`flex items-center gap-1 text-[10px] font-black uppercase ${stat.up ? 'text-green-500' : 'text-red-500'}`}>
                                    {stat.up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                                    {stat.trend}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{stat.label}</p>
                                <p className="text-3xl font-black text-gray-900">{stat.val}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Revenue Multi-Series Chart */}
                    <div className="glass-card p-10 space-y-10 bg-white">
                        <div className="flex justify-between items-center">
                            <h3 className="font-black text-xl">保费规模与理赔支出 (Trend)</h3>
                            <div className="flex gap-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                                    <span className="text-[10px] font-black text-gray-400">保费收入</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-red-400"></div>
                                    <span className="text-[10px] font-black text-gray-400">理赔支出</span>
                                </div>
                            </div>
                        </div>
                        <div key={trendData.length} className="h-64 flex items-end gap-3 px-2">
                            {(() => {
                                const maxVal = Math.max(...trendData.map(d => Math.max(d.revenue, d.claims, 1)), 1000);
                                return trendData.slice(-8).map((d, i) => (
                                    <div key={i} className="flex-1 flex flex-col justify-end gap-1 group relative h-full">
                                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap shadow-xl">
                                            收入: ¥{d.revenue.toLocaleString()} <br /> 赔付: ¥{d.claims.toLocaleString()}
                                        </div>
                                        <div
                                            style={{ height: `${Math.max((d.revenue / maxVal) * 100, 2)}%` }}
                                            className="w-full bg-blue-600 rounded-t-lg opacity-90 group-hover:opacity-100 transition-all cursor-pointer shadow-sm"
                                        ></div>
                                        <div
                                            style={{ height: `${Math.max((d.claims / maxVal) * 100, 1)}%` }}
                                            className="w-full bg-red-400 rounded-t-lg opacity-90 shadow-sm"
                                        ></div>
                                    </div>
                                ));
                            })()}
                        </div>
                        <div className="flex justify-between text-[10px] font-black text-gray-400 uppercase tracking-widest border-t border-gray-100 pt-6">
                            {trendData.slice(-8).map((d, i) => <span key={i} className="flex-1 text-center">{d.month}</span>)}
                        </div>
                    </div>

                    {/* Channel Performance */}
                    <div className="glass-card p-10 space-y-10 bg-white">
                        <h3 className="font-black text-xl">业务渠道转化贡献 (Channels)</h3>
                        <div className="space-y-6">
                            {[
                                { name: 'App 直接投保', pct: 65, color: 'bg-blue-600', val: '¥2.8M' },
                                { name: '第三方平台', pct: 20, color: 'bg-indigo-500', val: '¥0.9M' },
                                { name: '代理人渠道', pct: 10, color: 'bg-purple-500', val: '¥0.4M' },
                                { name: '其他渠道', pct: 5, color: 'bg-gray-300', val: '¥0.1M' },
                            ].map((channel, i) => (
                                <div key={i} className="space-y-3">
                                    <div className="flex justify-between items-end">
                                        <div className="flex items-center gap-3">
                                            <span className={`w-3 h-3 rounded-full ${channel.color}`}></span>
                                            <span className="text-xs font-black text-gray-700">{channel.name}</span>
                                        </div>
                                        <span className="text-xs font-black text-gray-900">{channel.val} ({channel.pct}%)</span>
                                    </div>
                                    <div className="w-full bg-gray-50 h-3 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${channel.pct}%` }}
                                            className={`${channel.color} h-full rounded-full`}
                                        ></motion.div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Report Table Snippet */}
                <div className="glass-card p-10 bg-white space-y-8">
                    <div className="flex justify-between items-center">
                        <h3 className="font-black text-xl">最近生成的业务月报</h3>
                        <FileSpreadsheet className="text-gray-200" size={32} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                            { name: '2026年01月业务月报', size: '2.4 MB', date: '2026-02-01' },
                            { name: '2025年Q4季度分析', size: '12.8 MB', date: '2026-01-10' },
                            { name: '2025年度营收总报表', size: '154.2 MB', date: '2026-01-05' },
                        ].map((report, i) => (
                            <div
                                key={i}
                                onClick={() => !isDownloading && handleDownload(report.name)}
                                className={`p-6 bg-gray-50 rounded-[24px] border border-gray-100 flex justify-between items-center group hover:bg-white hover:border-blue-100 transition-all cursor-pointer ${isDownloading ? 'opacity-50' : ''}`}
                            >
                                <div>
                                    <p className="text-sm font-black text-gray-900">{report.name}</p>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">{report.size} • {report.date}</p>
                                </div>
                                <div className="p-3 bg-white text-gray-400 rounded-xl group-hover:text-blue-600 transition-colors">
                                    {isDownloading ? (
                                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                                            <Activity size={16} />
                                        </motion.div>
                                    ) : <Download size={16} />}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <ConfirmModal
                    isOpen={isExporting}
                    onClose={() => setIsExporting(false)}
                    onConfirm={() => setIsExporting(false)}
                    title="数据报表导出中"
                    message={`系统正在对 ${exportTitle} 指标进行全量脱敏计算，并生成加密 Excel 压缩包。请稍后在下载中心查看。`}
                    type="info"
                />
            </div>
        </AdminLayout>
    );
}
