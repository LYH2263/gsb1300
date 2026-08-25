// 保费计算纯逻辑模块
// 所有费率、系数、计算公式必须与后端 backend/main.py 的 /calculate-quote 保持一致，
// 页面组件只负责调用本模块并展示结果，禁止在 JSX 中散落硬编码费率或重复实现算法。

// 交强险 + 车船税固定费用（对应后端 MANDATORY_FEE）
export const MANDATORY_FEE = 1120.0;

// 第三者责任险保额倍数（对应后端 THIRD_PARTY_MULTIPLIER）
export const THIRD_PARTY_MULTIPLIER = {
    '100万': 1.0,
    '200万': 1.6,
    '500万': 2.5,
    '1000万': 4.2,
};

// 第三步选择险种时，三者险默认展示的保额
export const DEFAULT_THIRD_PARTY_COVERAGE = '200万';

// 车龄风险系数：每年上浮 1.5%，最高上浮 30%（对应后端 calculate-quote 逻辑）
export const AGE_RISK_STEP = 0.015;
export const AGE_RISK_MAX_FACTOR = 1.30;

function round2(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

// 判断是否为第三者责任险（对应后端 is_third_party_product）
export function isThirdPartyProduct(name = '') {
    const productName = String(name || '');
    return productName.includes('三者') || productName.includes('第三者');
}

// 三者险保额 -> 倍数；未匹配到保额时后端按 1.0 处理
export function getThirdPartyMultiplier(coverage) {
    return THIRD_PARTY_MULTIPLIER[String(coverage)] ?? 1.0;
}

// 车龄风险系数：车龄大于 1 年时 min(1 + (years - 1) * 0.015, 1.30)，否则为 1
// 与后端一致：years_of_use 为空/0 时按 1 处理
export function getVehicleAgeRiskFactor(yearsOfUse) {
    const years = Math.max(Number(yearsOfUse) || 1, 0);
    if (years > 1) {
        return Math.min(1 + (years - 1) * AGE_RISK_STEP, AGE_RISK_MAX_FACTOR);
    }
    return 1.0;
}

// 单个险种的保费（未含车龄系数），三者险按保额倍数计价
export function calculateProductPremium(product, coverageAmounts = {}) {
    if (!product) return 0;
    const basePrice = Number(product.base_price) || 0;
    if (isThirdPartyProduct(product.name)) {
        const coverage = coverageAmounts?.[String(product.id)] ?? coverageAmounts?.[product.id];
        return round2(basePrice * getThirdPartyMultiplier(coverage));
    }
    return round2(basePrice);
}

// 试算报价：与后端 POST /calculate-quote 的计算口径完全一致
// 参数:
//   products        险种列表（/products 返回，含 is_required / status / base_price）
//   selectedIds     用户勾选的险种 id
//   coverageAmounts { [productId]: '200万' } 三者险保额
//   yearsOfUse      车辆使用年限（vehicle.years_of_use）
// 返回: { estimated_premium, premium, mandatory_fee, risk_factor }
export function calculateQuoteEstimate({ products = [], selectedIds = [], coverageAmounts = {}, yearsOfUse = 1 } = {}) {
    // 后端仅对 status == ONLINE 的险种计价；必选险种即使未勾选也兜底计入
    const effectiveProducts = new Map();
    products
        .filter((p) => !p.status || p.status === 'ONLINE')
        .forEach((p) => {
            if (selectedIds.includes(p.id) || p.is_required) {
                effectiveProducts.set(p.id, p);
            }
        });

    let commercialPremium = 0;
    effectiveProducts.forEach((p) => {
        commercialPremium += calculateProductPremium(p, coverageAmounts);
    });

    const riskFactor = getVehicleAgeRiskFactor(yearsOfUse);
    commercialPremium = round2(commercialPremium * riskFactor);

    return {
        premium: commercialPremium,
        mandatory_fee: MANDATORY_FEE,
        risk_factor: riskFactor,
        estimated_premium: round2(commercialPremium + MANDATORY_FEE),
    };
}

// 保费金额展示格式化：1120 -> "1,120.00"
export function formatPremium(amount) {
    return Number(amount || 0).toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}
