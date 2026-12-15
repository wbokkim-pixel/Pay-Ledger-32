import React from 'react';
import { PayrollTotals } from '../types/payroll';
import { formatKRW } from '../utils/payrollCalculator';

interface SummaryKpiStripProps {
  totals: PayrollTotals;
}

export const SummaryKpiStrip: React.FC<SummaryKpiStripProps> = ({ totals }) => {
  const insuranceTotal =
    totals.nationalPension +
    totals.healthInsurance +
    totals.longTermCare +
    totals.employmentInsurance;
  const taxTotal = totals.incomeTax + totals.localIncomeTax;
  const netRatio =
    totals.grossPay > 0 ? ((totals.netPay / totals.grossPay) * 100).toFixed(1) : '0.0';

  return (
    <section
      aria-label="급여 정산 요약 지표"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {/* 1. 총 인원 */}
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-slate-500">총 정산 인원</div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono-num">
              {totals.employeeCount}
            </span>
            <span className="text-sm font-medium text-slate-600">명</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            일할정산 {totals.proratedCount}명 · 가산수당 {totals.extraAllowanceCount}명
          </div>
        </div>

        {/* 2. 총 지급액 */}
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-slate-500">총 지급액</div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono-num">
              {formatKRW(totals.grossPay)}
            </span>
            <span className="text-sm font-medium text-slate-600">원</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            비과세 인정 {formatKRW(totals.recognizedNonTaxable)}원 · 과세 {formatKRW(totals.taxablePay)}원
          </div>
        </div>

        {/* 3. 총 공제액 */}
        <div className="p-5 sm:p-6">
          <div className="text-xs font-medium text-slate-500">총 공제액</div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono-num">
              {formatKRW(totals.totalDeductions)}
            </span>
            <span className="text-sm font-medium text-slate-600">원</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            4대보험 {formatKRW(insuranceTotal)}원 · 원천세 {formatKRW(taxTotal)}원
          </div>
        </div>

        {/* 4. 총 실수령액 */}
        <div className="p-5 sm:p-6 bg-slate-900 text-white">
          <div className="text-xs font-medium text-slate-300">총 실수령액 (이체 예정)</div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-white font-mono-num">
              {formatKRW(totals.netPay)}
            </span>
            <span className="text-sm font-medium text-slate-300">원</span>
          </div>
          <div className="mt-2 text-xs text-slate-300 tabular-nums">
            총지급 대비 실수령률 {netRatio}%
          </div>
        </div>
      </div>
    </section>
  );
};
