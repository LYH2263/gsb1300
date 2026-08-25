// 保费纯计算逻辑，与后端 /calculate-quote 接口保持一致
// 后端实现见 backend/main.py 的 calculate_quote

// 交强险 + 车船税兜底费用
export const MANDATORY_FEE = 1120;

// 第三者责任险保额倍数
export const THIRD_PARTY_MULTIPLIER = {
    '100万': 1,
    '200万': 1.6,
    '500万': 2.5,
    '1000万': 4.2
};

export function isThirdPartyProduct(name = '') {
    return name.includes('三者') || name.includes('第三者');
}

// 车龄风险系数：车龄越大风险越高，最高上浮 30%
export function carAgeRiskFactor(yearsOfUse) {
    const years = Math.max(Number(yearsOfUse) || 1, 0);
    if (years > 1) {
        return Math.min(1 + (years - 1) * 0.015, 1.30);
    }
    return 1;
}

// 单个险种价格（含三者险保额倍数），与后端逐个产品累加逻辑一致
export function productLinePrice(product, coverageAmounts = {}) {
    if (!product) return 0;
    let price = Number(product.base_price) || 0;
    if (isThirdPartyProduct(product.name || '')) {
        const coverage = coverageAmounts[product.id];
        const multiplier = THIRD_PARTY_MULTIPLIER[String(coverage)] || 1;
        price = price * multiplier;
    }
    return price;
}

function round2(n) {
    return Math.round(n * 100) / 100;
}

// 商业险合计：选中险种 + 必选险种兜底，再乘车龄风险系数
export function calculateCommercialPremium(products = [], selectedIds = [], coverageAmounts = {}, yearsOfUse = 1) {
    const productMap = new Map();
    products
        .filter(p => p && (!p.status || p.status === 'ONLINE'))
        .forEach(p => {
            if (selectedIds.includes(p.id) || p.is_required) {
                productMap.set(p.id, p);
            }
        });

    let premium = 0;
    productMap.forEach(p => {
        premium += productLinePrice(p, coverageAmounts);
    });

    premium = premium * carAgeRiskFactor(yearsOfUse);
    return round2(premium);
}

// 预估总额 = 商业险合计（含车龄系数）+ 交强险车船税兜底费
export function calculateEstimatedPremium(products = [], selectedIds = [], coverageAmounts = {}, yearsOfUse = 1) {
    const premium = calculateCommercialPremium(products, selectedIds, coverageAmounts, yearsOfUse);
    return round2(premium + MANDATORY_FEE);
}
