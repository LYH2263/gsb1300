export const MANDATORY_FEE = 1120.0;

export const THIRD_PARTY_MULTIPLIER = {
    '100万': 1.0,
    '200万': 1.6,
    '500万': 2.5,
    '1000万': 4.2,
};

export function isThirdPartyProduct(name = '') {
    const n = String(name ?? '');
    return n.includes('三者') || n.includes('第三者');
}

function round2(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateRiskFactor(yearsOfUse) {
    const years = Math.max(Number(yearsOfUse) || 1, 0);
    if (years > 1) {
        return Math.min(1 + (years - 1) * 0.015, 1.30);
    }
    return 1.0;
}

export function calculateProductPremium(product, coverageAmount) {
    if (!product || typeof product.base_price !== 'number') return 0;
    let price = product.base_price;
    if (isThirdPartyProduct(product.name)) {
        const multiplier = THIRD_PARTY_MULTIPLIER[String(coverageAmount)] ?? 1.0;
        price = price * multiplier;
    }
    return price;
}

export function calculateQuoteEstimate(products = [], selectedIds = [], coverageAmounts = {}, yearsOfUse = 1) {
    const validSelectedIds = [...new Set(
        (Array.isArray(selectedIds) ? selectedIds : [])
            .map(id => Number(id))
            .filter(id => Number.isInteger(id) && id > 0)
    )];

    const productMap = new Map();

    for (const p of products) {
        if (!p || p.status !== 'ONLINE') continue;
        if (validSelectedIds.includes(p.id)) {
            productMap.set(p.id, p);
        }
    }

    for (const p of products) {
        if (!p || p.status !== 'ONLINE') continue;
        if (p.is_required) {
            productMap.set(p.id, p);
        }
    }

    let commercialPremium = 0;
    for (const product of productMap.values()) {
        const coverage = coverageAmounts[String(product.id)] ?? coverageAmounts[product.id];
        commercialPremium += calculateProductPremium(product, coverage);
    }

    const riskFactor = calculateRiskFactor(yearsOfUse);
    const premium = round2(commercialPremium * riskFactor);
    const estimatedPremium = round2(premium + MANDATORY_FEE);

    return {
        estimated_premium: estimatedPremium,
        premium: premium,
        mandatory_fee: MANDATORY_FEE,
        risk_factor: riskFactor,
        commercial_premium: round2(commercialPremium),
    };
}

export function formatPremium(amount) {
    const n = Number(amount) || 0;
    return n.toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}
