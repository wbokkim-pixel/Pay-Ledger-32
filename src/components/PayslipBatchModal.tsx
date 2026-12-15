import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Printer,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { CalculatedPayrollRow, PayrollSettings } from '../types/payroll';
import {
  formatKRW,
  formatPayMonthLabel,
} from '../utils/payrollCalculator';
import {
  buildStandalonePayslipsHtml,
  PayslipDocument,
} from './PayslipDocument';

interface PayslipBatchModalProps {
  isOpen: boolean;
  initialTab: 'pdf' | 'email';
  initialEmployeeId?: string;
  rows: CalculatedPayrollRow[];
  settings: PayrollSettings;
  sentStatusMap: Record<string, boolean>;
  onToggleSentStatus: (employeeId: string, sent?: boolean) => void;
  onResetSentStatus: () => void;
  onUpdateEmail: (employeeId: string, email: string) => void;
  onTriggerBatchPrint: (targetRows: CalculatedPayrollRow[]) => void;
  onClose: () => void;
}

type EmailFilter = 'all' | 'unsent' | 'sent' | 'missing';

function buildPayslipEmailText(
  row: CalculatedPayrollRow,
  settings: PayrollSettings
): { subject: string; body: string } {
  const payMonthLabel = formatPayMonthLabel(settings.payMonth);
  const subject = `[${settings.companyName}] ${payMonthLabel} 급여명세서 안내 (${row.employee.name}님)`;
  const lines = [
    `안녕하세요, ${row.employee.name}${row.employee.position ? ` ${row.employee.position}` : ''}님.`,
    `${settings.companyName} ${payMonthLabel} 급여명세서를 안내드립니다.`,
    '',
    `■ 기본 정보`,
    `- 귀속연월: ${payMonthLabel} (지급일: ${settings.payDate})`,
    `- 소속/사번: ${row.employee.department || '-'} / ${row.employee.employeeNo || '-'}`,
    `- 근무일수: ${row.employee.workDays}일 (기준 ${settings.standardWorkDays}일)`,
    '',
    `■ 지급 내역 (총지급액: ${formatKRW(row.grossPay)}원)`,
    `- 기본급(일할): ${formatKRW(row.proratedBasePay)}원`,
    ...(row.overtimePay > 0
      ? [`- 연장근로수당(${row.employee.overtimeHours}시간): ${formatKRW(row.overtimePay)}원`]
      : []),
    ...(row.nightPay > 0
      ? [`- 야간근로수당(${row.employee.nightHours}시간): ${formatKRW(row.nightPay)}원`]
      : []),
    ...(row.holidayPay > 0
      ? [`- 휴일근로수당(${row.employee.holidayHours}시간): ${formatKRW(row.holidayPay)}원`]
      : []),
    `- 비과세 인정액: ${formatKRW(row.recognizedNonTaxable)}원`,
    ...(row.nonTaxableExcess > 0
      ? [`- 비과세 한도 초과 과세전환분: ${formatKRW(row.nonTaxableExcess)}원`]
      : []),
    '',
    `■ 공제 내역 (과세급여: ${formatKRW(row.taxablePay)}원 / 공제합계: ${formatKRW(row.totalDeductions)}원)`,
    `- 국민연금(4.5%): ${formatKRW(row.nationalPension)}원`,
    `- 건강보험(3.545%): ${formatKRW(row.healthInsurance)}원`,
    ...(settings.includeLongTermCare
      ? [`- 장기요양보험: ${formatKRW(row.longTermCare)}원`]
      : []),
    `- 고용보험(0.9%): ${formatKRW(row.employmentInsurance)}원`,
    `- 근로소득세: ${formatKRW(row.incomeTax)}원`,
    ...(settings.includeLocalIncomeTax
      ? [`- 지방소득세(10%): ${formatKRW(row.localIncomeTax)}원`]
      : []),
    '',
    `■ 차인지급액 (실수령액): ${formatKRW(row.netPay)}원`,
    '',
    `※ 본 메일은 ${settings.companyName} 급여정산 시스템에서 생성되었습니다. 상세 PDF 명세서는 첨부 파일을 확인해 주세요.`,
  ];

  return {
    subject,
    body: lines.join('\n'),
  };
}

export const PayslipBatchModal: React.FC<PayslipBatchModalProps> = ({
  isOpen,
  initialTab,
  initialEmployeeId,
  rows,
  settings,
  sentStatusMap,
  onToggleSentStatus,
  onResetSentStatus,
  onUpdateEmail,
  onTriggerBatchPrint,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'pdf' | 'email'>(initialTab);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewId, setPreviewId] = useState<string>('');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [emailFilter, setEmailFilter] = useState<EmailFilter>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setSelectedIds(rows.map((r) => r.employee.id));
    if (initialEmployeeId && rows.some((r) => r.employee.id === initialEmployeeId)) {
      setPreviewId(initialEmployeeId);
    } else if (rows.length > 0) {
      setPreviewId(rows[0].employee.id);
    }
  }, [isOpen, initialTab, initialEmployeeId, rows]);

  const filteredSidebarRows = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.employee.name.toLowerCase().includes(q) ||
        r.employee.department.toLowerCase().includes(q) ||
        r.employee.email.toLowerCase().includes(q)
    );
  }, [rows, sidebarSearch]);

  const emailFilteredRows = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return rows.filter((r) => {
      const hasEmail = r.employee.email.trim().length > 0;
      const isSent = Boolean(sentStatusMap[r.employee.id]);
      if (emailFilter === 'sent' && !isSent) return false;
      if (emailFilter === 'unsent' && (isSent || !hasEmail)) return false;
      if (emailFilter === 'missing' && hasEmail) return false;
      if (!q) return true;
      return (
        r.employee.name.toLowerCase().includes(q) ||
        r.employee.department.toLowerCase().includes(q) ||
        r.employee.email.toLowerCase().includes(q)
      );
    });
  }, [rows, sidebarSearch, emailFilter, sentStatusMap]);

  if (!isOpen) return null;

  const selectedRows = rows.filter((r) => selectedIds.includes(r.employee.id));
  const activePreviewRow =
    rows.find((r) => r.employee.id === previewId) || rows[0] || null;

  const allSelected = rows.length > 0 && selectedIds.length === rows.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map((r) => r.employee.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleDownloadHtmlBundle = () => {
    const targets = selectedRows.length > 0 ? selectedRows : rows;
    if (targets.length === 0) return;
    const html = buildStandalonePayslipsHtml(targets, settings);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeCorp = settings.companyName.replace(/[\\/:*?"<>|]/g, '').trim() || '급여명세서';
    a.href = url;
    a.download = `${safeCorp}_${settings.payMonth}_급여명세서_일괄(${targets.length}명).html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const sentCount = rows.filter((r) => sentStatusMap[r.employee.id]).length;
  const missingEmailCount = rows.filter((r) => !r.employee.email.trim()).length;
  const unsentReadyCount = rows.filter(
    (r) => r.employee.email.trim() && !sentStatusMap[r.employee.id]
  ).length;

  const validEmails = rows
    .map((r) => r.employee.email.trim())
    .filter((email) => email.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="batch-payslip-title"
    >
      <div className="w-full max-w-6xl h-[90vh] bg-white border border-slate-200 rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-white shrink-0">
          <div>
            <h2 id="batch-payslip-title" className="text-base font-semibold text-slate-900">
              급여명세서 일괄 PDF 생성 및 이메일 발송 연동
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {settings.companyName} · {formatPayMonthLabel(settings.payMonth)} · 대상 인원 {rows.length}명 · 발송 완료 {sentCount}명
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setActiveTab('pdf')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'pdf'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                명세서 미리보기 · 일괄 PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('email')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'email'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                이메일 발송 연동 ({sentCount}/{rows.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              aria-label="모달 닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TAB 1: Batch PDF Preview & Print */}
        {activeTab === 'pdf' ? (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Left Employee Selector Sidebar */}
            <div className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col bg-slate-50/70 shrink-0 max-h-56 lg:max-h-none">
              <div className="p-3 border-b border-slate-200 space-y-2.5 bg-white">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    placeholder="직원 검색..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  />
                </div>
                <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                  <span className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700 cursor-pointer"
                    />
                    전체 선택
                  </span>
                  <span className="font-mono-num text-slate-500">
                    {selectedIds.length}/{rows.length}명
                  </span>
                </label>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70">
                {filteredSidebarRows.map((row) => {
                  const isChecked = selectedIds.includes(row.employee.id);
                  const isPreview = activePreviewRow?.employee.id === row.employee.id;
                  return (
                    <div
                      key={row.employee.id}
                      onClick={() => setPreviewId(row.employee.id)}
                      className={`px-3 py-2.5 flex items-center gap-2.5 cursor-pointer transition-colors ${
                        isPreview
                          ? 'bg-blue-50 text-slate-900'
                          : 'hover:bg-white text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleSelectOne(row.employee.id)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700 cursor-pointer shrink-0"
                        aria-label={`${row.employee.name} PDF 포함 선택`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">
                          {row.employee.name}
                          {row.employee.position && (
                            <span className="ml-1 font-normal text-slate-500">
                              {row.employee.position}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 flex justify-between gap-2">
                          <span className="truncate">{row.employee.department || '-'}</span>
                          <span className="font-mono-num text-slate-700 shrink-0">
                            {formatKRW(row.netPay)}원
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Payslip Preview & Print Actions */}
            <div className="flex-1 min-h-0 flex flex-col bg-slate-100/80">
              <div className="px-5 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="text-xs text-slate-600">
                  인쇄 창에서 대상 프린터를 <strong className="text-slate-900">&lsquo;PDF로 저장&rsquo;</strong>으로 선택하면 직원별 A4 1페이지씩 일괄 PDF로 저장됩니다.
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {activePreviewRow && (
                    <button
                      type="button"
                      onClick={() => onTriggerBatchPrint([activePreviewRow])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      현재 1건 인쇄/PDF
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadHtmlBundle}
                    disabled={selectedRows.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    인쇄용 HTML 저장
                  </button>

                  <button
                    type="button"
                    onClick={() => onTriggerBatchPrint(selectedRows)}
                    disabled={selectedRows.length === 0}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    선택 {selectedRows.length}명 일괄 PDF 생성 / 인쇄
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                {activePreviewRow ? (
                  <PayslipDocument row={activePreviewRow} settings={settings} />
                ) : (
                  <div className="py-20 text-center text-xs text-slate-500">
                    미리볼 직원을 선택해 주세요.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: Email Dispatch & Status Tracking */
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Batch Email Helper Bar */}
            <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-md">
                  {(
                    [
                      { id: 'all', label: `전체 (${rows.length})` },
                      { id: 'unsent', label: `발송 대기 (${unsentReadyCount})` },
                      { id: 'sent', label: `발송 완료 (${sentCount})` },
                      { id: 'missing', label: `이메일 없음 (${missingEmailCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEmailFilter(f.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                        emailFilter === f.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-52">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    placeholder="이름·이메일 검색"
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyToClipboard(validEmails.join('; '), 'emails-semi')}
                  disabled={validEmails.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  {copiedKey === 'emails-semi' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  이메일 목록 복사 ({validEmails.length}건)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const summaryText = rows
                      .map((r) => {
                        const { subject, body } = buildPayslipEmailText(r, settings);
                        return `====================================\n수신: ${r.employee.email || '이메일 미등록'} (${r.employee.name})\n제목: ${subject}\n------------------------------------\n${body}`;
                      })
                      .join('\n\n');
                    copyToClipboard(summaryText, 'all-bodies');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  {copiedKey === 'all-bodies' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  전체 명세서 텍스트 복사
                </button>

                <button
                  type="button"
                  onClick={onResetSentStatus}
                  disabled={sentCount === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                  title="발송 완료 체크 초기화"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  상태 초기화
                </button>
              </div>
            </div>

            {/* Email Dispatch List Table */}
            <div className="flex-1 overflow-auto ledger-scroll">
              <table className="w-full border-collapse text-xs whitespace-nowrap">
                <thead className="sticky top-0 bg-slate-100 text-slate-600 border-b border-slate-200 z-10">
                  <tr>
                    <th className="px-4 py-3 text-center font-semibold w-20">발송 체크</th>
                    <th className="px-4 py-3 text-left font-semibold">성명 / 부서</th>
                    <th className="px-4 py-3 text-left font-semibold min-w-[240px]">수신 이메일 (직접 입력 가능)</th>
                    <th className="px-4 py-3 text-right font-semibold">실수령액</th>
                    <th className="px-4 py-3 text-right font-semibold">발송 연동</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {emailFilteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">
                        해당 조건에 맞는 직원이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    emailFilteredRows.map((row) => {
                      const isSent = Boolean(sentStatusMap[row.employee.id]);
                      const hasEmail = row.employee.email.trim().length > 0;
                      const { subject, body } = buildPayslipEmailText(row, settings);
                      const mailtoHref = `mailto:${encodeURIComponent(
                        row.employee.email.trim()
                      )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

                      return (
                        <tr
                          key={row.employee.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            isSent ? 'bg-emerald-50/30' : ''
                          }`}
                        >
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSent}
                              onChange={() => onToggleSentStatus(row.employee.id)}
                              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                              aria-label={`${row.employee.name} 발송 완료 표시`}
                            />
                          </td>

                          <td className="px-4 py-2.5">
                            <div className="font-semibold text-slate-900">
                              {row.employee.name}
                              {row.employee.position && (
                                <span className="ml-1 font-normal text-slate-500">
                                  {row.employee.position}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {row.employee.department || '-'}
                              {isSent && (
                                <span className="text-emerald-700 font-medium"> · 발송 완료</span>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-2.5">
                            <input
                              type="email"
                              value={row.employee.email}
                              onChange={(e) =>
                                onUpdateEmail(row.employee.id, e.target.value)
                              }
                              placeholder="이메일 주소 입력 (예: name@company.co.kr)"
                              className={`w-full px-2.5 py-1.5 text-xs rounded border focus:outline-none focus:border-blue-600 ${
                                hasEmail
                                  ? 'border-slate-200 bg-white text-slate-800'
                                  : 'border-amber-300 bg-amber-50/50 text-slate-900'
                              }`}
                            />
                          </td>

                          <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-slate-900">
                            {formatKRW(row.netPay)}원
                          </td>

                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  copyToClipboard(
                                    `제목: ${subject}\n\n${body}`,
                                    `body-${row.employee.id}`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                              >
                                {copiedKey === `body-${row.employee.id}` ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    복사됨
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    본문 복사
                                  </>
                                )}
                              </button>

                              {hasEmail ? (
                                <a
                                  href={mailtoHref}
                                  onClick={() =>
                                    onToggleSentStatus(row.employee.id, true)
                                  }
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                                    isSent
                                      ? 'text-emerald-800 bg-emerald-100 hover:bg-emerald-200'
                                      : 'text-white bg-slate-900 hover:bg-slate-800'
                                  }`}
                                >
                                  {isSent ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <Mail className="w-3.5 h-3.5" />
                                  )}
                                  {isSent ? '재발송' : '메일 발송'}
                                  <ExternalLink className="w-3 h-3 opacity-75" />
                                </a>
                              ) : (
                                <span className="px-2.5 py-1.5 text-xs text-amber-700">
                                  이메일 필요
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span>
                안내: &lsquo;메일 발송&rsquo; 클릭 시 기본 메일 앱(Outlook, Apple Mail, Gmail 연동 등)에 수신자·제목·명세서 요약 본문이 자동 입력됩니다.
              </span>
              <span className="font-mono-num text-slate-700">
                발송 상태는 귀속월({settings.payMonth}) 기준으로 브라우저에 자동 저장됩니다.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
