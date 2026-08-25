// 车险保费纯计算逻辑
//
// 该模块集中保存与后端 `/calculate-quote` 完全一致的费率与算法，
// 页面组件只负责展示与调用，禁止在 JSX 中散落硬编码费率或重复实现算法。
// 若后端 backend/main.py 中的费率/系数调整，请同步修改此处。

// 交强险 + 车船税兜底费（对应后端 MANDATORY_FEE）
export const MANDATORY_FEE = 1120;

// 第三者责任险保额倍数（对应后端 THIRD_PARTY_MULTIPLIER）
export const THIRD_PARTY_MULTIPLIER = {
    '100万': 1.0,
    '200万': 1.6,
    '500万': 2.5,
    '1000万': 4.2,
};

// 判断是否为第三者责任险（与后端 is_third_party_product 保持一致）
export function isThirdPartyProduct(name = '') {
    return name.includes('三者') || name.includes('第三者');
}

// 车龄风险系数：车龄 > 1 年时每多一年上浮 1.5%，最高上浮 30%。
// 须与后端 calculate-quote 中的 risk_factor 完全一致。
export function carAgeRiskFactor(yearsOfUse) {
    const years = Math.max(Number(yearsOfUse) || 1, 0);
    if (years > 1) {
        return Math.min(1 + (years - 1) * 0.015, 1.3);
    }
    return 1;
}

// 单个险种价格（含第三者保额倍数，但不含车龄系数），用于列表逐项展示。
export function productLinePrice(product, coverageAmounts = {}) {
    const base = Number(product?.base_price) || 0;
    if (isThirdPartyProduct(product?.name || '')) {
        const coverage = coverageAmounts[product.id];
        const multiplier = THIRD_PARTY_MULTIPLIER[coverage] || 1.0;
        return base * multiplier;
    }
    return base;
}

function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

// 商业险合计：累加所选与必选险种价格后再乘以车龄系数，对齐后端 premium。
// 必选险种（如交强险）无论是否在 selectedIds 中都会计入，与后端行为一致。
export function calculateCommercialPremium({ products = [], selectedIds = [], coverageAmounts = {}, yearsOfUse = 1 }) {
    const selectedSet = new Set(selectedIds);
    let premium = 0;
    products.forEach((p) => {
        if (selectedSet.has(p.id) || p.is_required) {
            premium += productLinePrice(p, coverageAmounts);
        }
    });
    premium = premium * carAgeRiskFactor(yearsOfUse);
    return round2(premium);
}

// 预估总额 = 商业险合计 + 交强险及车船税兜底费，对齐后端 estimated_premium。
export function calculateEstimatedPremium(params) {
    return round2(calculateCommercialPremium(params) + MANDATORY_FEE);
}
