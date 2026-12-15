import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import {
  CalculatedPayrollRow,
  PayrollSettings,
  PayrollTotals,
} from '../types/payroll';
import {
  calculatePayrollTotals,
  formatKRW,
  formatPayMonthLabel,
} from '../utils/payrollCalculator';

type FilterMode = 'all' | 'prorated' | 'overtime' | 'nontaxable';

interface PayrollTableProps {
  rows: CalculatedPayrollRow[];
  fullTotals: PayrollTotals;
  settings: PayrollSettings;
  sentStatusMap: Record<string, boolean>;
  onExportExcel: () => void;
  onOpenBatchModal: (initialEmployeeId?: string, initialTab?: 'pdf' | 'email') => void;
  onEditEmployee: (employeeId: string) => void;
  onAddEmployee: () => void;
  onLoadSampleData: () => void;
}

export const PayrollTable: React.FC<PayrollTableProps> = ({
  rows,
  fullTotals,
  settings,
  sentStatusMap,
  onExportExcel,
  onOpenBatchModal,
  onEditEmployee,
  onAddEmployee,
  onLoadSampleData,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterMode === 'prorated' && !row.isProrated) return false;
      if (filterMode === 'overtime' && row.totalExtraAllowance <= 0) return false;
      if (filterMode === 'nontaxable' && row.recognizedNonTaxable <= 0) return false;

      if (!q) return true;
      return (
        row.employee.name.toLowerCase().includes(q) ||
        row.employee.department.toLowerCase().includes(q) ||
        row.employee.position.toLowerCase().includes(q) ||
        row.employee.employeeNo.toLowerCase().includes(q) ||
        row.employee.email.toLowerCase().includes(q)
      );
    });
  }, [rows, searchQuery, filterMode]);

  const visibleTotals = useMemo(
    () => calculatePayrollTotals(filteredRows),
    [filteredRows]
  );

  const isFiltered = searchQuery.trim().length > 0 || filterMode !== 'all';
  const sentCount = rows.filter((r) => sentStatusMap[r.employee.id]).length;

  return (
    <section
      id="ledger-section"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Header & Action Bar */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {formatPayMonthLabel(settings.payMonth)} 급여대장
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {settings.companyName} · 총 {rows.length}명
              {rows.length > 0 && ` · 명세서 발송 ${sentCount}/${rows.length}명`}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            행의 수정 버튼을 눌러 개별 근무일수·시간·비과세·이메일을 즉시 보정하거나 명세서를 바로 확인할 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAddEmployee}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            직원 추가
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            급여대장 엑셀(.xlsx) 다운로드
          </button>

          <button
            type="button"
            onClick={() => onOpenBatchModal(undefined, 'pdf')}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            명세서 일괄 PDF · 이메일 발송
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      {rows.length > 0 && (
        <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-md w-fit">
            {(
              [
                { id: 'all', label: `전체 (${fullTotals.employeeCount})` },
                { id: 'prorated', label: `일할 정산 (${fullTotals.proratedCount})` },
                { id: 'overtime', label: `가산수당 (${fullTotals.extraAllowanceCount})` },
                { id: 'nontaxable', label: `비과세 포함 (${fullTotals.nonTaxableCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="이름, 부서, 사번, 이메일 검색"
              className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>
      )}

      {/* Empty State */}
      {rows.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto">
            <Users className="w-5 h-5 text-slate-500" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-900">
            아직 등록된 급여 대상 직원이 없습니다
          </h3>
          <p className="mt-1.5 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            상단에서 직원 명부 엑셀(.xlsx) 파일을 업로드하거나, 32명 샘플 데이터를 불러와 일할 급여·비과세 분리·가산수당·4대보험 정산 결과를 바로 확인해 보세요.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onLoadSampleData}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
            >
              샘플 데이터 바로 불러오기 (32명)
            </button>
            <button
              type="button"
              onClick={onAddEmployee}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
            >
              직원 1명 직접 입력
            </button>
          </div>
        </div>
      ) : (
        /* Scrollable High-Density Ledger Table with Sticky Header, Sticky Name Column & Sticky Footer Totals */
        <div className="relative overflow-x-auto max-h-[600px] ledger-scroll">
          <table className="w-full border-collapse text-xs text-slate-700 whitespace-nowrap">
            <thead className="sticky top-0 z-20 bg-slate-100 text-slate-600 border-b border-slate-300">
              <tr>
                <th className="sticky left-0 z-30 bg-slate-100 px-3 py-3 text-left font-semibold border-r border-slate-200 min-w-[140px]">
                  성명 / 소속
                </th>
                <th className="px-3 py-3 text-right font-semibold">기본급</th>
                <th className="px-3 py-3 text-right font-semibold">근무일수</th>
                <th className="px-3 py-3 text-right font-semibold">일할급여</th>
                <th className="px-3 py-3 text-right font-semibold">통상시급</th>
                <th className="px-3 py-3 text-right font-semibold">연장수당</th>
                <th className="px-3 py-3 text-right font-semibold">야간수당</th>
                <th className="px-3 py-3 text-right font-semibold">휴일수당</th>
                <th className="px-3 py-3 text-right font-semibold">비과세 인정</th>
                <th className="px-3 py-3 text-right font-semibold bg-slate-200/60 text-slate-900">
                  총지급액
                </th>
                <th className="px-3 py-3 text-right font-semibold">과세급여</th>
                <th className="px-3 py-3 text-right font-semibold">국민연금</th>
                <th className="px-3 py-3 text-right font-semibold">건강보험</th>
                {settings.includeLongTermCare && (
                  <th className="px-3 py-3 text-right font-semibold">장기요양</th>
                )}
                <th className="px-3 py-3 text-right font-semibold">고용보험</th>
                <th className="px-3 py-3 text-right font-semibold">소득세</th>
                {settings.includeLocalIncomeTax && (
                  <th className="px-3 py-3 text-right font-semibold">지방소득세</th>
                )}
                <th className="px-3 py-3 text-right font-semibold bg-slate-200/60 text-slate-900">
                  공제합계
                </th>
                <th className="px-3 py-3 text-right font-semibold bg-slate-900 text-white">
                  실수령액
                </th>
                <th className="px-3 py-3 text-center font-semibold">관리</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={18 + (settings.includeLongTermCare ? 1 : 0) + (settings.includeLocalIncomeTax ? 1 : 0)}
                    className="py-12 text-center text-slate-500"
                  >
                    검색 조건에 일치하는 직원이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isSent = Boolean(sentStatusMap[row.employee.id]);
                  return (
                    <tr
                      key={row.employee.id}
                      className="hover:bg-blue-50/40 transition-colors group"
                    >
                      {/* Sticky Left Employee Name */}
                      <td className="sticky left-0 z-10 bg-white group-hover:bg-blue-50/60 px-3 py-2.5 border-r border-slate-200">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-slate-900">
                              {row.employee.name}
                              {row.employee.position && (
                                <span className="ml-1 font-normal text-slate-500">
                                  {row.employee.position}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {row.employee.department || row.employee.employeeNo || '부서 미지정'}
                              {isSent && (
                                <span className="text-emerald-700 font-medium"> · 발송완료</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                        {formatKRW(row.employee.baseSalary)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num">
                        <span
                          className={
                            row.isProrated
                              ? 'font-semibold text-amber-700'
                              : 'text-slate-700'
                          }
                        >
                          {row.employee.workDays}일
                        </span>
                        {row.isProrated && (
                          <div className="text-[10px] text-amber-700">
                            일할/{settings.standardWorkDays}일
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-900">
                        {formatKRW(row.proratedBasePay)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-500">
                        {formatKRW(row.ordinaryHourlyWage)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num">
                        {row.overtimePay > 0 ? (
                          <div>
                            <div className="text-slate-900">{formatKRW(row.overtimePay)}</div>
                            <div className="text-[10px] text-slate-500">
                              {row.employee.overtimeHours}h
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num">
                        {row.nightPay > 0 ? (
                          <div>
                            <div className="text-slate-900">{formatKRW(row.nightPay)}</div>
                            <div className="text-[10px] text-slate-500">
                              {row.employee.nightHours}h
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num">
                        {row.holidayPay > 0 ? (
                          <div>
                            <div className="text-slate-900">{formatKRW(row.holidayPay)}</div>
                            <div className="text-[10px] text-slate-500">
                              {row.employee.holidayHours}h
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num">
                        {row.recognizedNonTaxable > 0 ? (
                          <div>
                            <div className="text-slate-900">
                              {formatKRW(row.recognizedNonTaxable)}
                            </div>
                            {row.nonTaxableExcess > 0 && (
                              <div
                                className="text-[10px] text-amber-700"
                                title={`한도 초과 ${formatKRW(row.nonTaxableExcess)}원은 과세급여에 포함되었습니다.`}
                              >
                                초과과세 +{formatKRW(row.nonTaxableExcess)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-slate-900 bg-slate-50/80">
                        {formatKRW(row.grossPay)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-600">
                        {formatKRW(row.taxablePay)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                        {formatKRW(row.nationalPension)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                        {formatKRW(row.healthInsurance)}
                      </td>

                      {settings.includeLongTermCare && (
                        <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                          {formatKRW(row.longTermCare)}
                        </td>
                      )}

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                        {formatKRW(row.employmentInsurance)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                        {formatKRW(row.incomeTax)}
                      </td>

                      {settings.includeLocalIncomeTax && (
                        <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">
                          {formatKRW(row.localIncomeTax)}
                        </td>
                      )}

                      <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-slate-900 bg-slate-50/80">
                        {formatKRW(row.totalDeductions)}
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono-num font-bold text-slate-900 bg-blue-50/30">
                        {formatKRW(row.netPay)}
                      </td>

                      <td className="px-3 py-2.5 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEmployee(row.employee.id)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            title="급여 항목 수정"
                            aria-label={`${row.employee.name} 급여 수정`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenBatchModal(row.employee.id, 'pdf')}
                            className="px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                          >
                            명세서
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Fixed/Sticky Summary Total Row */}
            {filteredRows.length > 0 && (
              <tfoot className="sticky bottom-0 z-20 bg-slate-900 text-white border-t-2 border-slate-700">
                <tr>
                  <td className="sticky left-0 z-30 bg-slate-900 px-3 py-3 text-left font-semibold border-r border-slate-700">
                    {isFiltered ? `필터 합계 (${visibleTotals.employeeCount}명)` : `합계 (${visibleTotals.employeeCount}명)`}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.baseSalary)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num text-slate-400">-</td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.proratedBasePay)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num text-slate-400">-</td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.overtimePay)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.nightPay)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.holidayPay)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.recognizedNonTaxable)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-bold bg-slate-800">
                    {formatKRW(visibleTotals.grossPay)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.taxablePay)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.nationalPension)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.healthInsurance)}
                  </td>
                  {settings.includeLongTermCare && (
                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                      {formatKRW(visibleTotals.longTermCare)}
                    </td>
                  )}
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.employmentInsurance)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-medium">
                    {formatKRW(visibleTotals.incomeTax)}
                  </td>
                  {settings.includeLocalIncomeTax && (
                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                      {formatKRW(visibleTotals.localIncomeTax)}
                    </td>
                  )}
                  <td className="px-3 py-3 text-right font-mono-num font-bold bg-slate-800">
                    {formatKRW(visibleTotals.totalDeductions)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono-num font-bold bg-blue-700 text-white">
                    {formatKRW(visibleTotals.netPay)}
                  </td>
                  <td className="px-3 py-3 text-center text-slate-400">-</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
};
