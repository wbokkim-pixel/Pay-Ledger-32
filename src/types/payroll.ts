export type RoundingRule = 'floor10' | 'round' | 'floor1';

export interface EmployeeInput {
  id: string;
  employeeNo: string;
  name: string;
  department: string;
  position: string;
  baseSalary: number;
  workDays: number;
  /** Combined non-taxable column value if provided in Excel */
  genericNonTaxable: number;
  /** Meal allowance column value if provided in Excel */
  mealAllowance: number;
  /** Car / driving allowance column value if provided in Excel */
  carAllowance: number;
  overtimeHours: number;
  nightHours: number;
  holidayHours: number;
  email: string;
}

export interface PayrollSettings {
  companyName: string;
  payMonth: string; // YYYY-MM
  payDate: string; // YYYY-MM-DD
  standardWorkDays: number; // default 22
  dailyWorkHours: number; // default 8
  applyNonTaxableDeduction: boolean; // default true
  mealAllowanceLimit: number; // default 200,000
  carAllowanceLimit: number; // default 200,000
  defaultMealAllowance: number; // default 0 (optional company-wide default if Excel has no meal/non-taxable column)
  includeLocalIncomeTax: boolean; // default true (10% of income tax)
  includeLongTermCare: boolean; // default false (12.95% of health insurance, optional)
  applyPensionCap: boolean; // default false (optional 390,000 ~ 6,170,000 cap)
  roundingRule: RoundingRule; // default 'floor10'
}

export interface CalculatedPayrollRow {
  employee: EmployeeInput;
  /** Whether actual work days differ from standard work days */
  isProrated: boolean;
  /** Ordinary hourly wage = baseSalary / (standardWorkDays * dailyWorkHours) */
  ordinaryHourlyWage: number;
  /** Prorated base pay = baseSalary / standardWorkDays * workDays */
  proratedBasePay: number;
  /** Overtime pay = ordinaryHourlyWage * overtimeHours * 1.5 */
  overtimePay: number;
  /** Night shift premium = ordinaryHourlyWage * nightHours * 0.5 */
  nightPay: number;
  /** Holiday work pay = ordinaryHourlyWage * holidayHours * 1.5 */
  holidayPay: number;
  /** Sum of overtime + night + holiday */
  totalExtraAllowance: number;
  /** Raw non-taxable allowances entered (meal + car + generic, or default meal) */
  rawMealAllowance: number;
  rawCarAllowance: number;
  rawGenericNonTaxable: number;
  rawNonTaxableTotal: number;
  /** Recognized non-taxable amount within statutory limits */
  recognizedNonTaxable: number;
  /** Non-taxable excess reclassified as taxable */
  nonTaxableExcess: number;
  /** Gross total pay (proratedBasePay + extra allowances + rawNonTaxableTotal) */
  grossPay: number;
  /** Taxable base used for 4대보험 & income tax */
  taxablePay: number;
  /** Deductions */
  nationalPension: number;
  healthInsurance: number;
  longTermCare: number;
  employmentInsurance: number;
  incomeTax: number;
  localIncomeTax: number;
  totalDeductions: number;
  /** Final take-home net pay */
  netPay: number;
}

export interface PayrollTotals {
  employeeCount: number;
  proratedCount: number;
  extraAllowanceCount: number;
  nonTaxableCount: number;
  baseSalary: number;
  proratedBasePay: number;
  overtimeHours: number;
  nightHours: number;
  holidayHours: number;
  overtimePay: number;
  nightPay: number;
  holidayPay: number;
  recognizedNonTaxable: number;
  nonTaxableExcess: number;
  grossPay: number;
  taxablePay: number;
  nationalPension: number;
  healthInsurance: number;
  longTermCare: number;
  employmentInsurance: number;
  incomeTax: number;
  localIncomeTax: number;
  totalDeductions: number;
  netPay: number;
}

export interface ColumnDetectionReport {
  fileName: string;
  rowCount: number;
  detectedOptionalColumns: string[];
  missingOptionalColumns: string[];
  warnings: string[];
}

export interface ExcelParseResult {
  success: boolean;
  employees: EmployeeInput[];
  report?: ColumnDetectionReport;
  errorTitle?: string;
  errorMessage?: string;
  detectedHeaders?: string[];
}
