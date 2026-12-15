import React from 'react';
import { CalculatedPayrollRow, PayrollSettings } from '../types/payroll';
import {
  formatKRW,
  formatPayMonthLabel,
  getRoundingRuleLabel,
} from '../utils/payrollCalculator';

interface PayslipDocumentProps {
  row: CalculatedPayrollRow;
  settings: PayrollSettings;
  isPrintMode?: boolean;
}

export const PayslipDocument: React.FC<PayslipDocumentProps> = ({
  row,
  settings,
  isPrintMode = false,
}) => {
  const payMonthLabel = formatPayMonthLabel(settings.payMonth);
  const monthlyHours = settings.standardWorkDays * settings.dailyWorkHours;

  return (
    <article
      className={`bg-white text-slate-900 ${
        isPrintMode
          ? 'payslip-print-page p-2'
          : 'border border-slate-300 rounded-md p-6 sm:p-8 shadow-xs max-w-[780px] mx-auto'
      }`}
    >
      {/* Header */}
      <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {settings.companyName}
          </p>
          <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
            {payMonthLabel} 급여명세서
          </h3>
        </div>
        <div className="text-xs text-slate-600 sm:text-right font-mono-num space-y-0.5">
          <div>지급일: {settings.payDate}</div>
          <div>귀속월: {settings.payMonth}</div>
        </div>
      </div>

      {/* Employee Info Grid */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 border border-slate-300 text-xs">
        <div className="p-2.5 bg-slate-50 font-medium text-slate-600 border-b sm:border-b-0 border-r border-slate-300">
          성명 / 직급
        </div>
        <div className="p-2.5 font-semibold text-slate-900 border-b sm:border-b-0 sm:border-r border-slate-300">
          {row.employee.name}
          {row.employee.position ? ` (${row.employee.position})` : ''}
        </div>
        <div className="p-2.5 bg-slate-50 font-medium text-slate-600 border-r border-slate-300">
          부서 / 사번
        </div>
        <div className="p-2.5 text-slate-900">
          {row.employee.department || '-'} · {row.employee.employeeNo || '-'}
        </div>
      </div>

      {/* Main Two-Column Earnings & Deductions Table */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Earnings */}
        <div className="border border-slate-300">
          <div className="px-3 py-2 bg-slate-100 border-b border-slate-300 flex justify-between text-xs font-semibold text-slate-900">
            <span>지급 항목</span>
            <span>금액 (원)</span>
          </div>
          <div className="divide-y divide-slate-200 text-xs">
            <div className="px-3 py-2 flex justify-between">
              <span className="text-slate-700">
                기본급 {row.isProrated ? `(일할 ${row.employee.workDays}/${settings.standardWorkDays}일)` : ''}
              </span>
              <span className="font-mono-num font-medium text-slate-900">
                {formatKRW(row.proratedBasePay)}
              </span>
            </div>
            <div className="px-3 py-2 flex justify-between">
              <span className="text-slate-700">
                연장근로수당 ({row.employee.overtimeHours}시간 × 1.5)
              </span>
              <span className="font-mono-num text-slate-900">
                {formatKRW(row.overtimePay)}
              </span>
            </div>
            <div className="px-3 py-2 flex justify-between">
              <span className="text-slate-700">
                야간근로수당 ({row.employee.nightHours}시간 × 0.5)
              </span>
              <span className="font-mono-num text-slate-900">
                {formatKRW(row.nightPay)}
              </span>
            </div>
            <div className="px-3 py-2 flex justify-between">
              <span className="text-slate-700">
                휴일근로수당 ({row.employee.holidayHours}시간 × 1.5)
              </span>
              <span className="font-mono-num text-slate-900">
                {formatKRW(row.holidayPay)}
              </span>
            </div>
            {row.rawMealAllowance > 0 && (
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-700">식대 (비과세 한도 {formatKRW(settings.mealAllowanceLimit)}원)</span>
                <span className="font-mono-num text-slate-900">
                  {formatKRW(row.rawMealAllowance)}
                </span>
              </div>
            )}
            {row.rawCarAllowance > 0 && (
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-700">자가운전보조금 (한도 {formatKRW(settings.carAllowanceLimit)}원)</span>
                <span className="font-mono-num text-slate-900">
                  {formatKRW(row.rawCarAllowance)}
                </span>
              </div>
            )}
            {row.rawGenericNonTaxable > 0 && (
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-700">기타 비과세수당</span>
                <span className="font-mono-num text-slate-900">
                  {formatKRW(row.rawGenericNonTaxable)}
                </span>
              </div>
            )}
            {row.rawNonTaxableTotal === 0 && (
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-500">비과세 수당</span>
                <span className="font-mono-num text-slate-400">0</span>
              </div>
            )}
          </div>
          <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-300 flex justify-between text-xs font-bold text-slate-900">
            <span>지급액 계 (총지급액)</span>
            <span className="font-mono-num">{formatKRW(row.grossPay)}원</span>
          </div>
        </div>

        {/* Deductions */}
        <div className="border border-slate-300 flex flex-col justify-between">
          <div>
            <div className="px-3 py-2 bg-slate-100 border-b border-slate-300 flex justify-between text-xs font-semibold text-slate-900">
              <span>공제 항목</span>
              <span>금액 (원)</span>
            </div>
            <div className="divide-y divide-slate-200 text-xs">
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-700">국민연금 (4.5%)</span>
                <span className="font-mono-num text-slate-900">
                  {formatKRW(row.nationalPension)}
                </span>
              </div>
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-700">건강보험 (3.545%)</span>
                <span className="font-mono-num text-slate-900">
                  {formatKRW(row.healthInsurance)}
                </span>
              </div>
              {settings.includeLongTermCare && (
                <div className="px-3 py-2 flex justify-between">
                  <span className="text-slate-700">장기요양보험 (건보 12.95%)</span>
                  <span className="font-mono-num text-slate-900">
                    {formatKRW(row.longTermCare)}
                  </span>
                </div>
              )}
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-700">고용보험 (0.9%)</span>
                <span className="font-mono-num text-slate-900">
                  {formatKRW(row.employmentInsurance)}
                </span>
              </div>
              <div className="px-3 py-2 flex justify-between">
                <span className="text-slate-700">근로소득세 (간이세액 근사)</span>
                <span className="font-mono-num text-slate-900">
                  {formatKRW(row.incomeTax)}
                </span>
              </div>
              {settings.includeLocalIncomeTax && (
                <div className="px-3 py-2 flex justify-between">
                  <span className="text-slate-700">지방소득세 (소득세 10%)</span>
                  <span className="font-mono-num text-slate-900">
                    {formatKRW(row.localIncomeTax)}
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-300 flex justify-between text-xs font-bold text-slate-900">
            <span>공제액 계</span>
            <span className="font-mono-num">{formatKRW(row.totalDeductions)}원</span>
          </div>
        </div>
      </div>

      {/* Net Pay Summary Box */}
      <div className="mt-4 p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-xs text-slate-300">차인지급액 (실수령액)</div>
          <div className="text-[11px] text-slate-400 mt-0.5 font-mono-num">
            과세급여 {formatKRW(row.taxablePay)}원 · 비과세 인정 {formatKRW(row.recognizedNonTaxable)}원
            {row.nonTaxableExcess > 0 ? ` · 한도초과 과세 ${formatKRW(row.nonTaxableExcess)}원` : ''}
          </div>
        </div>
        <div className="text-2xl font-bold font-mono-num tracking-tight">
          {formatKRW(row.netPay)}원
        </div>
      </div>

      {/* Statutory Calculation Basis Footer (근로기준법 제48조 임금명세서 필수 기재사항) */}
      <div className="mt-4 pt-3 border-t border-slate-200 text-[11px] text-slate-600 space-y-1 leading-relaxed">
        <div className="font-semibold text-slate-800">임금 산출 방법 및 근로시간 내역 (근로기준법 제48조)</div>
        <div className="font-mono-num">
          · 월 기준 기본급: {formatKRW(row.employee.baseSalary)}원 / 기준근무일수 {settings.standardWorkDays}일 / 실근무일수 {row.employee.workDays}일
        </div>
        <div className="font-mono-num">
          · 통상임금 시급: {formatKRW(row.ordinaryHourlyWage)}원 (기본급 ÷ {monthlyHours}시간) · 연장 {row.employee.overtimeHours}h · 야간 {row.employee.nightHours}h · 휴일 {row.employee.holidayHours}h
        </div>
        <div>
          · 공제 기준: {settings.applyNonTaxableDeduction ? '비과세 인정액 차감 후 과세급여 기준 산출' : '총지급액 기준 산출'} · {getRoundingRuleLabel(settings.roundingRule)}
        </div>
        <div className="pt-2 text-slate-500">
          귀하의 노고에 감사드립니다. 급여 내역에 문의사항이 있을 경우 경영지원(인사·급여) 담당자에게 연락해 주시기 바랍니다. — {settings.companyName}
        </div>
      </div>
    </article>
  );
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a clean, self-contained printable A4 HTML file for archiving or offline PDF saving.
 */
export function buildStandalonePayslipsHtml(
  rows: CalculatedPayrollRow[],
  settings: PayrollSettings
): string {
  const payMonthLabel = formatPayMonthLabel(settings.payMonth);
  const monthlyHours = settings.standardWorkDays * settings.dailyWorkHours;

  const pages = rows
    .map((row) => {
      const mealRow =
        row.rawMealAllowance > 0
          ? `<tr><td>식대 (한도 ${formatKRW(settings.mealAllowanceLimit)}원)</td><td class="num">${formatKRW(row.rawMealAllowance)}</td></tr>`
          : '';
      const carRow =
        row.rawCarAllowance > 0
          ? `<tr><td>자가운전보조금 (한도 ${formatKRW(settings.carAllowanceLimit)}원)</td><td class="num">${formatKRW(row.rawCarAllowance)}</td></tr>`
          : '';
      const genRow =
        row.rawGenericNonTaxable > 0
          ? `<tr><td>기타 비과세수당</td><td class="num">${formatKRW(row.rawGenericNonTaxable)}</td></tr>`
          : '';
      const ltcRow = settings.includeLongTermCare
        ? `<tr><td>장기요양보험 (건보 12.95%)</td><td class="num">${formatKRW(row.longTermCare)}</td></tr>`
        : '';
      const localRow = settings.includeLocalIncomeTax
        ? `<tr><td>지방소득세 (소득세 10%)</td><td class="num">${formatKRW(row.localIncomeTax)}</td></tr>`
        : '';

      return `
      <section class="page">
        <header class="hdr">
          <div>
            <div class="corp">${escapeHtml(settings.companyName)}</div>
            <h1>${escapeHtml(payMonthLabel)} 급여명세서</h1>
          </div>
          <div class="meta">
            <div>지급일: ${escapeHtml(settings.payDate)}</div>
            <div>귀속월: ${escapeHtml(settings.payMonth)}</div>
          </div>
        </header>

        <table class="info">
          <tr>
            <th>성명 / 직급</th>
            <td><strong>${escapeHtml(row.employee.name)}</strong>${row.employee.position ? ` (${escapeHtml(row.employee.position)})` : ''}</td>
            <th>부서 / 사번</th>
            <td>${escapeHtml(row.employee.department || '-')} · ${escapeHtml(row.employee.employeeNo || '-')}</td>
          </tr>
        </table>

        <div class="cols">
          <table class="grid">
            <thead><tr><th>지급 항목</th><th class="num">금액 (원)</th></tr></thead>
            <tbody>
              <tr><td>기본급 ${row.isProrated ? `(일할 ${row.employee.workDays}/${settings.standardWorkDays}일)` : ''}</td><td class="num">${formatKRW(row.proratedBasePay)}</td></tr>
              <tr><td>연장근로수당 (${row.employee.overtimeHours}h × 1.5)</td><td class="num">${formatKRW(row.overtimePay)}</td></tr>
              <tr><td>야간근로수당 (${row.employee.nightHours}h × 0.5)</td><td class="num">${formatKRW(row.nightPay)}</td></tr>
              <tr><td>휴일근로수당 (${row.employee.holidayHours}h × 1.5)</td><td class="num">${formatKRW(row.holidayPay)}</td></tr>
              ${mealRow}${carRow}${genRow}
            </tbody>
            <tfoot><tr><td>지급액 계</td><td class="num">${formatKRW(row.grossPay)}원</td></tr></tfoot>
          </table>

          <table class="grid">
            <thead><tr><th>공제 항목</th><th class="num">금액 (원)</th></tr></thead>
            <tbody>
              <tr><td>국민연금 (4.5%)</td><td class="num">${formatKRW(row.nationalPension)}</td></tr>
              <tr><td>건강보험 (3.545%)</td><td class="num">${formatKRW(row.healthInsurance)}</td></tr>
              ${ltcRow}
              <tr><td>고용보험 (0.9%)</td><td class="num">${formatKRW(row.employmentInsurance)}</td></tr>
              <tr><td>근로소득세 (간이세액 근사)</td><td class="num">${formatKRW(row.incomeTax)}</td></tr>
              ${localRow}
            </tbody>
            <tfoot><tr><td>공제액 계</td><td class="num">${formatKRW(row.totalDeductions)}원</td></tr></tfoot>
          </table>
        </div>

        <div class="netbox">
          <div>
            <div class="netlabel">차인지급액 (실수령액)</div>
            <div class="netsub">과세급여 ${formatKRW(row.taxablePay)}원 · 비과세 인정 ${formatKRW(row.recognizedNonTaxable)}원</div>
          </div>
          <div class="netval">${formatKRW(row.netPay)}원</div>
        </div>

        <div class="footnote">
          <div><strong>산출 기준 (근로기준법 제48조)</strong></div>
          <div>월 기본급 ${formatKRW(row.employee.baseSalary)}원 · 기준 ${settings.standardWorkDays}일 / 실근무 ${row.employee.workDays}일 · 통상시급 ${formatKRW(row.ordinaryHourlyWage)}원 (월 ${monthlyHours}시간 기준)</div>
          <div>공제 규칙: ${settings.applyNonTaxableDeduction ? '비과세 차감 후 과세급여 기준' : '총지급액 기준'} · ${escapeHtml(getRoundingRuleLabel(settings.roundingRule))}</div>
        </div>
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(settings.companyName)} ${escapeHtml(payMonthLabel)} 급여명세서 (${rows.length}명)</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; color: #0f172a; background: #fff; font-size: 12px; }
    .page { page-break-after: always; break-after: page; max-width: 780px; margin: 0 auto 24px; padding: 24px; border: 1px solid #cbd5e1; }
    .page:last-child { page-break-after: auto; break-after: auto; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 12px; }
    .corp { font-size: 12px; color: #64748b; }
    h1 { margin: 4px 0 0; font-size: 20px; }
    .meta { text-align: right; color: #475569; font-variant-numeric: tabular-nums; }
    .info { width: 100%; border-collapse: collapse; margin-top: 14px; }
    .info th, .info td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    .info th { background: #f8fafc; width: 18%; color: #475569; }
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 16px; }
    .grid { width: 100%; border-collapse: collapse; }
    .grid th, .grid td { border: 1px solid #cbd5e1; padding: 7px 10px; }
    .grid thead th { background: #f1f5f9; text-align: left; }
    .grid tfoot td { background: #f8fafc; font-weight: 700; }
    .num { text-align: right !important; font-variant-numeric: tabular-nums; font-family: monospace; }
    .netbox { margin-top: 16px; padding: 14px 18px; background: #0f172a; color: #fff; display: flex; justify-content: space-between; align-items: center; }
    .netlabel { font-size: 12px; color: #cbd5e1; }
    .netsub { font-size: 11px; color: #94a3b8; margin-top: 2px; }
    .netval { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .footnote { margin-top: 14px; padding-top: 10px; border-top: 1px solid #e2e8f0; color: #475569; font-size: 11px; line-height: 1.6; }
    @media print { .page { border: none; padding: 0; margin: 0; max-width: none; } }
  </style>
</head>
<body>
${pages}
</body>
</html>`;
}
