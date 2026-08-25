import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';
import api from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, ShieldCheck, Info, HelpCircle, X, ChevronLeft } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { normalizePlateInput } from '../lib/plate';
import {
    calculateQuoteEstimate,
    calculateProductPremium,
    isThirdPartyProduct,
    DEFAULT_THIRD_PARTY_COVERAGE,
    formatPremium,
} from '../lib/premium';
import { useToast } from '../components/Toast';

const API_BASE = 'http://localhost:61300';

export default function QuotePage() {
    const router = useRouter();
    const { show: showToast } = useToast();
    const queryPlate = typeof router.query.plate === 'string' ? router.query.plate : '';
    const [step, setStep] = useState(1);
    const [vehicle, setVehicle] = useState({
        plate_number: normalizePlateInput(queryPlate),
        vin: '',
        engine_number: '',
        years_of_use: 1,
        model_name: ''
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (typeof router.query.plate === 'string') {
            setVehicle((prev) => ({
                ...prev,
                plate_number: normalizePlateInput(router.query.plate)
            }));
        }
    }, [router.query.plate]);

    const validateStep1 = () => {
        const newErrors = {};
        const normalizedPlate = normalizePlateInput(vehicle.plate_number);
        const commonPlatePattern = /^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼使领A-Z][A-Z][A-HJ-NP-Z0-9]{4}[A-HJ-NP-Z0-9挂学警港澳]$/;
        // 新能源车牌（8位）：小型(第3位 D/F) 或大型(末位 D/F)
        const newEnergySmallPattern = /^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼][A-Z][DF][A-HJ-NP-Z0-9]{5}$/;
        const newEnergyLargePattern = /^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼][A-Z][A-HJ-NP-Z0-9]{5}[DF]$/;
        if (!commonPlatePattern.test(normalizedPlate) && !newEnergySmallPattern.test(normalizedPlate) && !newEnergyLargePattern.test(normalizedPlate)) {
            newErrors.plate_number = '请输入有效的车牌号（如：粤B88888）';
        }
        if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vehicle.vin)) {
            newErrors.vin = '请输入有效的17位车架号 (VIN)';
        }
        if (!vehicle.engine_number) newErrors.engine_number = '发动机号不能为空';
        if (!vehicle.model_name) newErrors.model_name = '品牌型号不能为空';
        if (vehicle.years_of_use < 0 || vehicle.years_of_use > 30) newErrors.years_of_use = '请输入合理的使用年限';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const validateStep2 = () => {
        const newErrors = {};
        if (!owner.name || owner.name.length < 2) newErrors.name = '请输入真实姓名';
        if (!/^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(owner.id_number)) {
            newErrors.id_number = '请输入有效的18位身份证号';
        }
        if (!/^1[3-9]\d{9}$/.test(owner.phone)) {
            newErrors.phone = '请输入有效的11位手机号';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const [owner, setOwner] = useState({
        name: '',
        id_number: '',
        phone: ''
    });
    const [products, setProducts] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [coverageAmounts, setCoverageAmounts] = useState({}); // { productId: amount }
    const [quote, setQuote] = useState(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [isCompareOpen, setIsCompareOpen] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [showIntro, setShowIntro] = useState(null); // productId to show intro for

    const productIntros = {
        '交强险': '国家法律规定强制购买的险种，发生事故时赔付对他方造成的人身伤亡及财产损失。',
        '机动车损失保险': '赔付因自然灾害或意外事故导致的爱车自身损失。',
        '第三者责任保险': '商业险核心，赔付对自己车辆以外的第三方造成的人身或财产损失，建议额度 200万起。',
        '车上人员责任险': '保障车内司机及乘客在意外事故中的人身安全。',
        '车身划痕险': '针对无明显碰撞痕迹的漆面划损提供修复保障。'
    };

    // 单行险种价格：未勾选（且非必选兜底）时为 0；计价逻辑统一走 lib/premium
    const getLinePrice = (p) => {
        if (!selectedIds.includes(p.id) && !p.is_required) return 0;
        return calculateProductPremium(p, coverageAmounts);
    };

    // 第三步实时预估：与后端 /calculate-quote 同口径（含三者险倍数、车龄风险系数、交强险固定费用）
    const estimate = useMemo(() => calculateQuoteEstimate({
        products,
        selectedIds,
        coverageAmounts,
        yearsOfUse: vehicle.years_of_use,
    }), [products, selectedIds, coverageAmounts, vehicle.years_of_use]);

    useEffect(() => {
        if (step === 3) {
            api.get('/products').then(res => {
                const productList = (Array.isArray(res.data) ? res.data : (res.data?.items || []))
                    // 与后端一致：仅 ONLINE 险种可报价
                    .filter(p => !p.status || p.status === 'ONLINE');
                setProducts(productList);
                setSelectedIds(productList.filter(p => p.is_required).map(p => p.id));
                const coverage = {};
                productList.forEach(p => {
                    if (isThirdPartyProduct(p.name)) {
                        coverage[p.id] = DEFAULT_THIRD_PARTY_COVERAGE;
                    }
                });
                setCoverageAmounts(coverage);
            }).catch(err => console.error(err));
        }
    }, [step]);

    const handleCalculate = async () => {
        try {
            const res = await api.post('/calculate-quote', {
                vehicle_info: vehicle,
                owner_info: owner,
                product_ids: selectedIds,
                coverage_amounts: coverageAmounts
            });
            setQuote(res.data);
            setStep(4);
        } catch (err) {
            console.error(err);
            showToast('计算报价失败，请检查输入或稍后再试', 'error');
        }
    };

    return (
        <Layout>
            <div className="max-w-3xl mx-auto">
                {/* Progress bar */}
                <div className="flex items-center justify-between mb-12">
                    {[1, 2, 3, 4].map((s) => (
                        <div key={s} className="flex flex-col items-center flex-1 relative">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors z-10 ${step >= s ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                                {s}
                            </div>
                            <span className={`text-xs font-medium ${step >= s ? 'text-blue-600' : 'text-gray-400'}`}>
                                {s === 1 ? '车辆信息' : s === 2 ? '车主信息' : s === 3 ? '险种方案' : '确认报价'}
                            </span>
                        </div>
                    ))}
                </div>

                {step === 1 && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-8 space-y-6">
                        <div className="flex justify-between items-center">
                            <h2 className="text-2xl font-bold">录入车辆信息</h2>
                            <button className="text-xs text-blue-600 bg-blue-50 px-4 py-2 rounded-xl font-bold hover:bg-blue-100 transition-colors" onClick={() => setVehicle({ ...vehicle, model_name: '特斯拉 Model 3 2023款', vin: 'LRW3E7EB1PC123456', engine_number: '3D2' })}>智能识别车型</button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">车牌号</label>
                                <input
                                    className={`input-field w-full ${errors.plate_number ? 'border-red-500 bg-red-50' : ''}`}
                                    placeholder="例如：粤B88888"
                                    value={vehicle.plate_number}
                                    onChange={(e) => {
                                        setVehicle((prev) => ({
                                            ...prev,
                                            plate_number: e.target.value
                                        }));
                                        setErrors((prev) => ({ ...prev, plate_number: null }));
                                    }}
                                    onBlur={(e) => {
                                        setVehicle((prev) => ({ ...prev, plate_number: normalizePlateInput(e.target.value) }));
                                    }}
                                />
                                {errors.plate_number && <p className="text-[10px] text-red-500 font-bold">{errors.plate_number}</p>}
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">品牌型号</label>
                                <input className={`input-field w-full ${errors.model_name ? 'border-red-500 bg-red-50' : ''}`} placeholder="例如：特斯拉 Model 3" value={vehicle.model_name} onChange={e => { setVehicle({ ...vehicle, model_name: e.target.value }); setErrors({ ...errors, model_name: null }); }} />
                                {errors.model_name && <p className="text-[10px] text-red-500 font-bold">{errors.model_name}</p>}
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">车架号 (VIN)</label>
                                <input className={`input-field w-full ${errors.vin ? 'border-red-500 bg-red-50' : ''}`} placeholder="17位车辆识别码" value={vehicle.vin} onChange={e => { setVehicle({ ...vehicle, vin: e.target.value.toUpperCase() }); setErrors({ ...errors, vin: null }); }} />
                                {errors.vin && <p className="text-[10px] text-red-500 font-bold">{errors.vin}</p>}
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">发动机号</label>
                                <input className={`input-field w-full ${errors.engine_number ? 'border-red-500 bg-red-50' : ''}`} placeholder="发动机编号" value={vehicle.engine_number} onChange={e => { setVehicle({ ...vehicle, engine_number: e.target.value.toUpperCase() }); setErrors({ ...errors, engine_number: null }); }} />
                                {errors.engine_number && <p className="text-[10px] text-red-500 font-bold">{errors.engine_number}</p>}
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">使用年限 (年)</label>
                                <input
                                    type="number"
                                    className={`input-field w-full ${errors.years_of_use ? 'border-red-500 bg-red-50' : ''}`}
                                    value={vehicle.years_of_use}
                                    onChange={e => {
                                        const nextYears = e.target.value === '' ? 0 : Number(e.target.value);
                                        setVehicle({ ...vehicle, years_of_use: Number.isFinite(nextYears) ? nextYears : 0 });
                                        setErrors({ ...errors, years_of_use: null });
                                    }}
                                />
                                {errors.years_of_use && <p className="text-[10px] text-red-500 font-bold">{errors.years_of_use}</p>}
                            </div>
                        </div>
                        <button className="btn-primary w-full mt-4 py-4 text-lg" onClick={() => validateStep1() && setStep(2)}>下一步：录入车主</button>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-8 space-y-6">
                        <h2 className="text-2xl font-bold">录入车主信息</h2>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">车主姓名</label>
                                <input className={`input-field w-full ${errors.name ? 'border-red-500 bg-red-50' : ''}`} placeholder="请输入姓名" value={owner.name} onChange={e => { setOwner({ ...owner, name: e.target.value }); setErrors({ ...errors, name: null }); }} />
                                {errors.name && <p className="text-[10px] text-red-500 font-bold">{errors.name}</p>}
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">身份证号</label>
                                <input className={`input-field w-full ${errors.id_number ? 'border-red-500 bg-red-50' : ''}`} placeholder="18位身份证号" value={owner.id_number} onChange={e => { setOwner({ ...owner, id_number: e.target.value.toUpperCase() }); setErrors({ ...errors, id_number: null }); }} />
                                {errors.id_number && <p className="text-[10px] text-red-500 font-bold">{errors.id_number}</p>}
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">联系方式</label>
                                <input className={`input-field w-full ${errors.phone ? 'border-red-500 bg-red-50' : ''}`} placeholder="接收保单短信的手机号" value={owner.phone} onChange={e => { setOwner({ ...owner, phone: e.target.value }); setErrors({ ...errors, phone: null }); }} />
                                {errors.phone && <p className="text-[10px] text-red-500 font-bold">{errors.phone}</p>}
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <button className="px-6 py-3 glass-card hover:bg-gray-50 flex-1" onClick={() => { setStep(1); setErrors({}); }}>返回修改</button>
                            <button className="btn-primary flex-[2] py-4 text-lg" onClick={() => validateStep2() && setStep(3)}>下一步：选择方案</button>
                        </div>
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6 pb-24">
                        <div className="flex justify-between items-end">
                            <div>
                                <h2 className="text-2xl font-bold">定制险种方案</h2>
                                <p className="text-gray-400 text-sm">勾选您需要的保障，右侧可调额度</p>
                            </div>
                            <div className="text-right">
                                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">当前预估总额</span>
                                <div className="text-3xl font-black text-blue-600">
                                    ¥{formatPremium(estimate.estimated_premium)}
                                </div>
                                <div className="mt-1 space-y-0.5 text-[11px] text-gray-400 font-medium">
                                    <div>商业险小计 ¥{formatPremium(estimate.premium)}
                                        {estimate.risk_factor > 1 && <span className="text-orange-500">（含车龄系数 ×{estimate.risk_factor.toFixed(3)}）</span>}
                                    </div>
                                    <div>交强险+车船税 ¥{formatPremium(estimate.mandatory_fee)}</div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {products.map(p => (
                                <div
                                    key={p.id}
                                    className={`glass-card p-6 flex items-center justify-between cursor-pointer border-2 transition-all ${selectedIds.includes(p.id) ? 'border-blue-500 bg-blue-50/30' : 'border-transparent'}`}
                                >
                                    <div className="flex gap-4 items-center flex-1">
                                        <div onClick={() => {
                                            if (p.is_required) return;
                                            setSelectedIds(prev => prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id]);
                                        }}>
                                            {selectedIds.includes(p.id) ? <CheckCircle2 className="text-blue-600" /> : <Circle className="text-gray-300" />}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-bold flex items-center gap-2">
                                                    {(p.name || '').includes('(') ? p.name.replace(/\(.*\)/, `(${coverageAmounts[p.id] || DEFAULT_THIRD_PARTY_COVERAGE})`) : p.name}
                                                    {p.is_required && <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full uppercase tracking-wider font-black">必选</span>}
                                                </h4>
                                                <HelpCircle
                                                    size={16}
                                                    className="text-gray-300 hover:text-blue-500 transition-colors"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setShowIntro(showIntro === p.id ? null : p.id);
                                                    }}
                                                />
                                            </div>
                                            {showIntro === p.id && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    className="text-xs text-blue-800/60 mt-2 bg-blue-100/30 p-3 rounded-xl leading-relaxed"
                                                >
                                                    {productIntros[p.name] || '该险种为您的驾驶提供全方位细节保障，具体以保单条款为准。'}
                                                </motion.div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        {isThirdPartyProduct(p.name) && selectedIds.includes(p.id) && (
                                            <select
                                                className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                                                value={coverageAmounts[p.id]}
                                                onChange={e => setCoverageAmounts({ ...coverageAmounts, [p.id]: e.target.value })}
                                            >
                                                <option value="100万">100万</option>
                                                <option value="200万">200万</option>
                                                <option value="500万">500万</option>
                                                <option value="1000万">1000万</option>
                                            </select>
                                        )}
                                        <div className="text-xl font-black text-gray-900">¥{formatPremium(getLinePrice(p) || p.base_price)}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-4">
                            <button className="px-6 py-3 glass-card hover:bg-gray-50 flex-1 font-bold" onClick={() => setStep(2)}>返回修改</button>
                            <button className="btn-primary flex-[2] py-4 text-lg font-black" onClick={handleCalculate}>立即试算报价</button>
                        </div>
                    </motion.div>
                )}

                {step === 4 && (
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-10 text-center space-y-8">
                        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 size={48} />
                        </div>
                        <div className="flex justify-center gap-2 mb-2">
                            <button
                                onClick={() => {
                                    setIsSaved(true);
                                    setTimeout(() => setIsSaved(false), 2000);
                                }}
                                className={`text-xs font-black px-4 py-1.5 rounded-full transition-all flex items-center gap-1 ${isSaved ? 'bg-green-100 text-green-600' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                                    }`}
                            >
                                {isSaved ? <CheckCircle2 size={12} /> : null}
                                {isSaved ? '已保存至个人中心' : '保存报价'}
                            </button>
                            <button
                                onClick={() => setIsCompareOpen(true)}
                                className="text-xs font-black text-gray-500 bg-gray-50 px-4 py-1.5 rounded-full border border-gray-100 hover:bg-gray-100 transition-colors"
                            >
                                对比方案
                            </button>
                        </div>
                        <div>
                            <h2 className="text-3xl font-extrabold text-gray-900">报价已生成</h2>
                            <p className="text-gray-500 mt-2">方案已根据您的爱车和车主信息智能核算</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-gray-50 rounded-3xl p-6 text-left border border-gray-100 shadow-inner space-y-3">
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">车辆及人员</h4>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-gray-400">投保车辆</span>
                                        <span className="font-bold">{vehicle.plate_number || '待定'}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm text-right">
                                        <span className="text-gray-400">品牌型号</span>
                                        <span className="font-bold text-xs max-w-[150px] truncate">{vehicle.model_name}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-gray-400">车主姓名</span>
                                        <span className="font-bold">{owner.name}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-blue-50/50 rounded-3xl p-6 text-left border border-blue-100/50 space-y-3">
                                <h4 className="text-xs font-bold text-blue-400 uppercase tracking-widest">费用明细</h4>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-blue-900/40">交强险+车船税</span>
                                        <span className="font-bold">¥{formatPremium(quote?.mandatory_fee)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-blue-900/40">商业险合计</span>
                                        <span className="font-bold font-mono">¥{formatPremium(quote?.premium)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm pt-2 border-t border-blue-100">
                                        <span className="text-blue-600 font-bold">保费总计</span>
                                        <span className="font-black text-blue-600">¥{formatPremium(quote?.estimated_premium)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-4 pt-4">
                            <button className="px-6 py-3 glass-card hover:bg-gray-50 flex-1 font-bold" onClick={() => setStep(3)}>重新选险</button>
                            <button className="btn-primary flex-[2] py-4 text-lg font-black shadow-blue-500/30" onClick={() => setIsConfirmOpen(true)}>立即投保</button>
                        </div>

                        <ConfirmModal
                            isOpen={isConfirmOpen}
                            onClose={() => setIsConfirmOpen(false)}
                            onConfirm={() => {
                                const totalPremium = Number(quote?.estimated_premium) || 0;
                                const commercialPremium = Math.max(Number(quote?.premium) || 0, 0);
                                localStorage.setItem('pendingPolicy', JSON.stringify({
                                    vehicle: {
                                        plate_number: vehicle.plate_number,
                                        model_name: vehicle.model_name || '',
                                        owner_name: owner.name || ''
                                    },
                                    premium: commercialPremium,
                                    total_premium: totalPremium,
                                    // 保留原始投保上下文，方便后续扩展或排错
                                    vehicle_info: vehicle,
                                    owner_info: owner,
                                    product_ids: selectedIds,
                                    coverage_amounts: coverageAmounts
                                }));
                                router.push({
                                    pathname: '/checkout',
                                    query: { amount: totalPremium, plate: vehicle.plate_number }
                                });
                            }}
                            title="投保支付确认"
                            message={`您即将为 ${vehicle.plate_number} 支付保费 ¥${formatPremium(quote?.estimated_premium)}。点击确定后将前往收银台。`}
                            type="info"
                        />
                    </motion.div>
                )}
                {/* Comparison Modal */}
                <AnimatePresence>
                    {isCompareOpen && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                            <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="glass-card max-w-4xl w-full p-8 space-y-8 relative overflow-hidden">
                                <button onClick={() => setIsCompareOpen(false)} className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full text-gray-400 z-10"><X /></button>

                                <div className="text-center space-y-1 relative z-10">
                                    <h2 className="text-2xl font-black">多方案对比</h2>
                                    <p className="text-gray-400 text-sm">为您提供更全面的保障逻辑参考</p>
                                </div>

                                <div className="grid grid-cols-4 gap-4 relative z-10">
                                    <div className="col-span-1 border-r border-gray-100 pr-4 space-y-4 pt-12">
                                        {['机动车损失险', '第三者责任险', '车上人员险', '车身划痕险', '保费合计'].map(item => (
                                            <div key={item} className="h-10 flex items-center text-xs font-bold text-gray-400">{item}</div>
                                        ))}
                                    </div>

                                    {[
                                        { name: '基础型', items: ['不投保', '100万', '不投保', '不投保', '¥2,120.00'], color: 'gray' },
                                        {
                                            name: '当前方案', items: [
                                                selectedIds.some(id => products.find(p => p.id === id)?.name?.includes('损失')) ? '已投保' : '不投保',
                                                coverageAmounts[products.find(p => (p.name || '').includes('三者'))?.id] || '100万',
                                                selectedIds.some(id => products.find(p => p.id === id)?.name?.includes('人员')) ? '1万/座' : '不投保',
                                                selectedIds.some(id => products.find(p => p.id === id)?.name?.includes('划痕')) ? '2000元' : '不投保',
                                                `¥${formatPremium(quote?.estimated_premium)}`
                                            ], color: 'blue', primary: true
                                        },
                                        { name: '尊享型', items: ['已投保', '500万', '10万/座', '5000元', '¥5,820.00'], color: 'indigo' }
                                    ].map(plan => (
                                        <div key={plan.name} className={`flex flex-col rounded-3xl p-4 text-center ${plan.primary ? 'bg-blue-50/50 border-2 border-blue-500 shadow-xl' : 'bg-gray-50 border border-gray-100'}`}>
                                            <div className={`text-xs font-black uppercase tracking-widest mb-4 py-1 rounded-full ${plan.primary ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}`}>{plan.name}</div>
                                            <div className="space-y-4">
                                                {plan.items.map((val, idx) => (
                                                    <div key={idx} className={`h-10 flex items-center justify-center text-sm font-bold ${idx === 4 ? 'text-lg text-gray-900 border-t border-dashed border-gray-200 mt-2 pt-2' : 'text-gray-700'}`}>
                                                        {val}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <button onClick={() => setIsCompareOpen(false)} className="btn-primary w-full py-4 font-black">继续当前方案</button>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </Layout>
    );
}
