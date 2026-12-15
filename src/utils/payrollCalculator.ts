import {
  CalculatedPayrollRow,
  EmployeeInput,
  PayrollSettings,
  PayrollTotals,
  RoundingRule,
} from '../types/payroll';

export const INSURANCE_RATES = {
  nationalPension: 0.045, // 국민연금 근로자 4.5%
  healthInsurance: 0.03545, // 건강보험 근로자 3.545%
  longTermCareRatio: 0.1295, // 장기요양보험 (건강보험료의 12.95%)
  employmentInsurance: 0.009, // 고용보험 근로자 0.9%
  localIncomeTaxRatio: 0.1, // 지방소득세 (소득세의 10%)
  pensionMinBase: 390000,
  pensionMaxBase: 6170000,
} as const;

export const ALLOWANCE_MULTIPLIERS = {
  overtime: 1.5, // 연장근로 150%
  night: 0.5, // 야간근로 가산 50%
  holiday: 1.5, // 휴일근로 150% (8시간 이내 기준)
} as const;

export const DEFAULT_PAYROLL_SETTINGS: PayrollSettings = {
  companyName: '(주)한빛테크놀로지',
  payMonth: '2026-12',
  payDate: '2026-12-25',
  standardWorkDays: 22,
  dailyWorkHours: 8,
  applyNonTaxableDeduction: true,
  mealAllowanceLimit: 200000,
  carAllowanceLimit: 200000,
  defaultMealAllowance: 0,
  includeLocalIncomeTax: true,
  includeLongTermCare: false,
  applyPensionCap: false,
  roundingRule: 'floor10',
};

/**
 * Apply rounding/truncation rule consistently across pay & deduction components.
 */
export function applyRounding(value: number, rule: RoundingRule): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  switch (rule) {
    case 'floor10':
      return Math.floor(value / 10) * 10;
    case 'floor1':
      return Math.floor(value);
    case 'round':
    default:
      return Math.round(value);
  }
}

/**
 * Korean Simplified Income Tax Table (근로소득 간이세액표, 부양가족 1인 본인 기준)
 * Anchor points derived from NTS Simplified Tax Table (monthly taxable income in KRW -> monthly tax in KRW).
 * Uses piecewise linear interpolation for realistic, smooth approximation without external API calls.
 */
const SIMPLIFIED_TAX_BRACKETS: ReadonlyArray<[number, number]> = [
  [1060000, 0],
  [1200000, 3150],
  [1400000, 7450],
  [1500000, 9690],
  [1750000, 14600],
  [2000000, 19520],
  [2250000, 26780],
  [2500000, 35600],
  [2750000, 50250],
  [3000000, 70400],
  [3250000, 101600],
  [3500000, 132800],
  [3750000, 169650],
  [4000000, 206500],
  [4500000, 273400],
  [5000000, 340200],
  [5500000, 422600],
  [6000000, 505000],
  [7000000, 688000],
  [8000000, 896000],
  [9000000, 1175000],
  [10000000, 1470000],
];

export function estimateKoreanIncomeTax(
  monthlyTaxablePay: number,
  roundingRule: RoundingRule
): number {
  if (monthlyTaxablePay <= 1060000) return 0;

  // Above 10,000,000 KRW: NTS excess formula approximation
  if (monthlyTaxablePay > 10000000) {
    const baseAt10M = 1470000;
    const excess10M = Math.min(monthlyTaxablePay - 10000000, 4000000);
    const excess14M = Math.max(monthlyTaxablePay - 14000000, 0);
    const rawTax = baseAt10M + excess10M * 0.35 * 0.98 + excess14M * 0.38 * 0.98;
    return applyRounding(rawTax, roundingRule);
  }

  for (let i = 1; i < SIMPLIFIED_TAX_BRACKETS.length; i++) {
    const [prevIncome, prevTax] = SIMPLIFIED_TAX_BRACKETS[i - 1];
    const [currIncome, currTax] = SIMPLIFIED_TAX_BRACKETS[i];
    if (monthlyTaxablePay <= currIncome) {
      const ratio = (monthlyTaxablePay - prevIncome) / (currIncome - prevIncome);
      const interpolated = prevTax + (currTax - prevTax) * ratio;
      return applyRounding(interpolated, roundingRule);
    }
  }

  return 0;
}

export function calculateEmployeePayroll(
  employee: EmployeeInput,
  settings: PayrollSettings
): CalculatedPayrollRow {
  const safeStdDays = Math.max(1, settings.standardWorkDays || 22);
  const safeDailyHours = Math.max(1, settings.dailyWorkHours || 8);
  const monthlyStdHours = safeStdDays * safeDailyHours;

  const baseSalary = Math.max(0, employee.baseSalary || 0);
  const workDays = Math.max(0, employee.workDays ?? safeStdDays);
  const isProrated = Math.abs(workDays - safeStdDays) > 0.001;

  // 1. Ordinary Hourly Wage (통상임금 시급)
  const ordinaryHourlyWage = Math.round(baseSalary / monthlyStdHours);

  // 2. Prorated Base Salary (일할 급여)
  const rawProratedBase = isProrated
    ? (baseSalary / safeStdDays) * workDays
    : baseSalary;
  const proratedBasePay = Math.round(rawProratedBase);

  // 3. Extra Allowances (연장/야간/휴일 수당)
  const exactHourly = baseSalary / monthlyStdHours;
  const overtimePay = Math.round(
    exactHourly * Math.max(0, employee.overtimeHours || 0) * ALLOWANCE_MULTIPLIERS.overtime
  );
  const nightPay = Math.round(
    exactHourly * Math.max(0, employee.nightHours || 0) * ALLOWANCE_MULTIPLIERS.night
  );
  const holidayPay = Math.round(
    exactHourly * Math.max(0, employee.holidayHours || 0) * ALLOWANCE_MULTIPLIERS.holiday
  );
  const totalExtraAllowance = overtimePay + nightPay + holidayPay;

  // 4. Non-taxable separation & statutory limits
  const hasExplicitNonTaxable =
    (employee.mealAllowance || 0) > 0 ||
    (employee.carAllowance || 0) > 0 ||
    (employee.genericNonTaxable || 0) > 0;

  const rawMealAllowance =
    employee.mealAllowance > 0
      ? employee.mealAllowance
      : !hasExplicitNonTaxable && settings.defaultMealAllowance > 0
      ? settings.defaultMealAllowance
      : 0;
  const rawCarAllowance = Math.max(0, employee.carAllowance || 0);
  const rawGenericNonTaxable = Math.max(0, employee.genericNonTaxable || 0);
  const rawNonTaxableTotal = rawMealAllowance + rawCarAllowance + rawGenericNonTaxable;

  // Cap meal & car individually; cap generic non-taxable at remaining combined statutory limit
  const recognizedMeal = Math.min(rawMealAllowance, Math.max(0, settings.mealAllowanceLimit));
  const recognizedCar = Math.min(rawCarAllowance, Math.max(0, settings.carAllowanceLimit));
  const combinedLimit =
    Math.max(0, settings.mealAllowanceLimit) + Math.max(0, settings.carAllowanceLimit);
  const remainingCombinedLimit = Math.max(0, combinedLimit - recognizedMeal - recognizedCar);
  const recognizedGeneric = Math.min(rawGenericNonTaxable, remainingCombinedLimit);

  const recognizedNonTaxable = recognizedMeal + recognizedCar + recognizedGeneric;
  const nonTaxableExcess = Math.max(0, rawNonTaxableTotal - recognizedNonTaxable);

  // 5. Gross pay & Taxable base
  const grossPay = proratedBasePay + totalExtraAllowance + rawNonTaxableTotal;
  const taxablePay = settings.applyNonTaxableDeduction
    ? Math.max(0, grossPay - recognizedNonTaxable)
    : grossPay;

  // 6. 4대보험 & 소득세
  let pensionBase = taxablePay;
  if (settings.applyPensionCap && pensionBase > 0) {
    pensionBase = Math.min(
      Math.max(pensionBase, INSURANCE_RATES.pensionMinBase),
      INSURANCE_RATES.pensionMaxBase
    );
  }

  const nationalPension = applyRounding(
    pensionBase * INSURANCE_RATES.nationalPension,
    settings.roundingRule
  );
  const healthInsurance = applyRounding(
    taxablePay * INSURANCE_RATES.healthInsurance,
    settings.roundingRule
  );
  const longTermCare = settings.includeLongTermCare
    ? applyRounding(
        healthInsurance * INSURANCE_RATES.longTermCareRatio,
        settings.roundingRule
      )
    : 0;
  const employmentInsurance = applyRounding(
    taxablePay * INSURANCE_RATES.employmentInsurance,
    settings.roundingRule
  );

  const incomeTax = estimateKoreanIncomeTax(taxablePay, settings.roundingRule);
  const localIncomeTax = settings.includeLocalIncomeTax
    ? applyRounding(incomeTax * INSURANCE_RATES.localIncomeTaxRatio, settings.roundingRule)
    : 0;

  const totalDeductions =
    nationalPension +
    healthInsurance +
    longTermCare +
    employmentInsurance +
    incomeTax +
    localIncomeTax;

  const netPay = Math.max(0, grossPay - totalDeductions);

  return {
    employee,
    isProrated,
    ordinaryHourlyWage,
    proratedBasePay,
    overtimePay,
    nightPay,
    holidayPay,
    totalExtraAllowance,
    rawMealAllowance,
    rawCarAllowance,
    rawGenericNonTaxable,
    rawNonTaxableTotal,
    recognizedNonTaxable,
    nonTaxableExcess,
    grossPay,
    taxablePay,
    nationalPension,
    healthInsurance,
    longTermCare,
    employmentInsurance,
    incomeTax,
    localIncomeTax,
    totalDeductions,
    netPay,
  };
}

export function calculatePayrollTotals(rows: CalculatedPayrollRow[]): PayrollTotals {
  return rows.reduce<PayrollTotals>(
    (acc, row) => {
      acc.employeeCount += 1;
      if (row.isProrated) acc.proratedCount += 1;
      if (row.totalExtraAllowance > 0) acc.extraAllowanceCount += 1;
      if (row.recognizedNonTaxable > 0) acc.nonTaxableCount += 1;
      acc.baseSalary += row.employee.baseSalary;
      acc.proratedBasePay += row.proratedBasePay;
      acc.overtimeHours += row.employee.overtimeHours;
      acc.nightHours += row.employee.nightHours;
      acc.holidayHours += row.employee.holidayHours;
      acc.overtimePay += row.overtimePay;
      acc.nightPay += row.nightPay;
      acc.holidayPay += row.holidayPay;
      acc.recognizedNonTaxable += row.recognizedNonTaxable;
      acc.nonTaxableExcess += row.nonTaxableExcess;
      acc.grossPay += row.grossPay;
      acc.taxablePay += row.taxablePay;
      acc.nationalPension += row.nationalPension;
      acc.healthInsurance += row.healthInsurance;
      acc.longTermCare += row.longTermCare;
      acc.employmentInsurance += row.employmentInsurance;
      acc.incomeTax += row.incomeTax;
      acc.localIncomeTax += row.localIncomeTax;
      acc.totalDeductions += row.totalDeductions;
      acc.netPay += row.netPay;
      return acc;
    },
    {
      employeeCount: 0,
      proratedCount: 0,
      extraAllowanceCount: 0,
      nonTaxableCount: 0,
      baseSalary: 0,
      proratedBasePay: 0,
      overtimeHours: 0,
      nightHours: 0,
      holidayHours: 0,
      overtimePay: 0,
      nightPay: 0,
      holidayPay: 0,
      recognizedNonTaxable: 0,
      nonTaxableExcess: 0,
      grossPay: 0,
      taxablePay: 0,
      nationalPension: 0,
      healthInsurance: 0,
      longTermCare: 0,
      employmentInsurance: 0,
      incomeTax: 0,
      localIncomeTax: 0,
      totalDeductions: 0,
      netPay: 0,
    }
  );
}

export function formatKRW(amount: number): string {
  return new Intl.NumberFormat('ko-KR').format(Math.round(amount || 0));
}

export function formatPayMonthLabel(payMonth: string): string {
  const [year, month] = payMonth.split('-');
  if (!year || !month) return payMonth;
  return `${year}년 ${Number(month)}월`;
}

export function getRoundingRuleLabel(rule: RoundingRule): string {
  switch (rule) {
    case 'floor10':
      return '10원 미만 절사 (국세·4대보험 실무 기준)';
    case 'floor1':
      return '1원 미만 절사';
    case 'round':
      return '원 단위 반올림';
  }
}
