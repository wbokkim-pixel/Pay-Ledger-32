import { useEffect, useMemo, useState } from 'react';
import { CalculationGuide } from './components/CalculationGuide';
import { EmployeeEditModal } from './components/EmployeeEditModal';
import { PayrollTable } from './components/PayrollTable';
import { PayslipBatchModal } from './components/PayslipBatchModal';
import { PayslipDocument } from './components/PayslipDocument';
import { SettingsPanel } from './components/SettingsPanel';
import { SummaryKpiStrip } from './components/SummaryKpiStrip';
import { UploadSection } from './components/UploadSection';
import { SAMPLE_EMPLOYEES } from './data/sampleEmployees';
import {
  CalculatedPayrollRow,
  ColumnDetectionReport,
  EmployeeInput,
  PayrollSettings,
} from './types/payroll';
import {
  downloadSampleExcel,
  exportPayrollLedgerExcel,
  parseEmployeeExcelFile,
} from './utils/excelService';
import {
  calculateEmployeePayroll,
  calculatePayrollTotals,
  DEFAULT_PAYROLL_SETTINGS,
  formatPayMonthLabel,
} from './utils/payrollCalculator';

const SETTINGS_STORAGE_KEY = 'payrollworks_settings_v1';
const SENT_STATUS_STORAGE_KEY = 'payrollworks_sent_status_v1';

function loadSavedSettings(): PayrollSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_PAYROLL_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PayrollSettings>;
    return { ...DEFAULT_PAYROLL_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_PAYROLL_SETTINGS;
  }
}

function loadSavedSentStatus(): Record<string, Record<string, boolean>> {
  try {
    const raw = localStorage.getItem(SENT_STATUS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, Record<string, boolean>>;
  } catch {
    return {};
  }
}

export default function App() {
  const [settings, setSettings] = useState<PayrollSettings>(loadSavedSettings);
  const [employees, setEmployees] = useState<EmployeeInput[]>(SAMPLE_EMPLOYEES);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [parseError, setParseError] = useState<{
    title: string;
    message: string;
    detectedHeaders?: string[];
  } | null>(null);
  const [detectionReport, setDetectionReport] =
    useState<ColumnDetectionReport | null>({
      fileName: '기본 샘플 명부 (32명)',
      rowCount: SAMPLE_EMPLOYEES.length,
      detectedOptionalColumns: [
        '식대',
        '자가운전',
        '연장근로시간',
        '야간근로시간',
        '휴일근로시간',
        '이메일',
      ],
      missingOptionalColumns: [],
      warnings: [],
    });

  // Modals state
  const [batchModalState, setBatchModalState] = useState<{
    isOpen: boolean;
    tab: 'pdf' | 'email';
    employeeId?: string;
  }>({ isOpen: false, tab: 'pdf' });

  const [editingEmployee, setEditingEmployee] = useState<{
    employee: EmployeeInput;
    isNew: boolean;
  } | null>(null);

  // Print queue for batch A4 PDF printing
  const [printQueueRows, setPrintQueueRows] = useState<CalculatedPayrollRow[]>([]);

  // Email sent status persisted per payMonth
  const [sentByMonth, setSentByMonth] =
    useState<Record<string, Record<string, boolean>>>(loadSavedSentStatus);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(SENT_STATUS_STORAGE_KEY, JSON.stringify(sentByMonth));
    } catch {
      // ignore storage quota errors
    }
  }, [sentByMonth]);

  const currentSentStatusMap = useMemo(
    () => sentByMonth[settings.payMonth] || {},
    [sentByMonth, settings.payMonth]
  );

  // Real-time calculated payroll rows & totals
  const calculatedRows = useMemo(
    () => employees.map((emp) => calculateEmployeePayroll(emp, settings)),
    [employees, settings]
  );

  const fullTotals = useMemo(
    () => calculatePayrollTotals(calculatedRows),
    [calculatedRows]
  );

  const handleFileUpload = async (file: File) => {
    setIsProcessingFile(true);
    setParseError(null);
    const result = await parseEmployeeExcelFile(file, settings.standardWorkDays);
    setIsProcessingFile(false);

    if (!result.success) {
      setParseError({
        title: result.errorTitle || '파일 처리 오류',
        message: result.errorMessage || '엑셀 파일을 읽는 중 오류가 발생했습니다.',
        detectedHeaders: result.detectedHeaders,
      });
      return;
    }

    setEmployees(result.employees);
    setDetectionReport(result.report || null);
  };

  const handleLoadSampleData = () => {
    setParseError(null);
    setEmployees(SAMPLE_EMPLOYEES);
    setDetectionReport({
      fileName: '기본 샘플 명부 (32명)',
      rowCount: SAMPLE_EMPLOYEES.length,
      detectedOptionalColumns: [
        '식대',
        '자가운전',
        '연장근로시간',
        '야간근로시간',
        '휴일근로시간',
        '이메일',
      ],
      missingOptionalColumns: [],
      warnings: [],
    });
  };

  const handleClearEmployees = () => {
    setEmployees([]);
    setDetectionReport(null);
    setParseError(null);
  };

  const handleOpenBatchModal = (
    initialEmployeeId?: string,
    initialTab: 'pdf' | 'email' = 'pdf'
  ) => {
    setBatchModalState({
      isOpen: true,
      tab: initialTab,
      employeeId: initialEmployeeId,
    });
  };

  const handleTriggerBatchPrint = (targetRows: CalculatedPayrollRow[]) => {
    if (targetRows.length === 0) return;
    setPrintQueueRows(targetRows);
    // Allow React to flush print portal DOM before invoking browser print dialog
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  const handleToggleSentStatus = (employeeId: string, explicitSent?: boolean) => {
    setSentByMonth((prev) => {
      const monthMap = { ...(prev[settings.payMonth] || {}) };
      monthMap[employeeId] =
        explicitSent !== undefined ? explicitSent : !monthMap[employeeId];
      return {
        ...prev,
        [settings.payMonth]: monthMap,
      };
    });
  };

  const handleResetSentStatus = () => {
    setSentByMonth((prev) => ({
      ...prev,
      [settings.payMonth]: {},
    }));
  };

  const handleUpdateEmail = (employeeId: string, email: string) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === employeeId ? { ...emp, email } : emp))
    );
  };

  const handleOpenAddEmployee = () => {
    const nextNum = String(employees.length + 1).padStart(3, '0');
    setEditingEmployee({
      isNew: true,
      employee: {
        id: `emp-manual-${Date.now()}`,
        employeeNo: `EMP-${nextNum}`,
        name: '',
        department: '',
        position: '',
        baseSalary: 3500000,
        workDays: settings.standardWorkDays,
        genericNonTaxable: 0,
        mealAllowance: 200000,
        carAllowance: 0,
        overtimeHours: 0,
        nightHours: 0,
        holidayHours: 0,
        email: '',
      },
    });
  };

  const handleOpenEditEmployee = (employeeId: string) => {
    const found = employees.find((e) => e.id === employeeId);
    if (found) {
      setEditingEmployee({ employee: { ...found }, isNew: false });
    }
  };

  const handleSaveEmployee = (updated: EmployeeInput) => {
    setEmployees((prev) => {
      const exists = prev.some((e) => e.id === updated.id);
      if (exists) {
        return prev.map((e) => (e.id === updated.id ? updated : e));
      }
      return [...prev, updated];
    });
    setEditingEmployee(null);
  };

  const handleDeleteEmployee = (employeeId: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== employeeId));
    setEditingEmployee(null);
  };

  return (
    <>
      <div id="app-shell" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {/* Top Bar Contract: Single Row, 3 Zones */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="#top"
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              페이롤웍스
            </a>

            <nav
              aria-label="주요 섹션 이동"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            >
              <a
                href="#upload-section"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                명부 업로드
              </a>
              <a
                href="#settings-section"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                정산 설정
              </a>
              <a
                href="#ledger-section"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                급여대장
              </a>
              <a
                href="#guide-section"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                산출 기준
              </a>
            </nav>

            <div className="shrink-0">
              {employees.length > 0 ? (
                <button
                  type="button"
                  onClick={() => handleOpenBatchModal(undefined, 'pdf')}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  명세서 일괄 발송
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLoadSampleData}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  샘플 불러오기
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main
          id="top"
          className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6"
        >
          {/* Workspace Intro Strip */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                엑셀 연동 자동 급여 정산
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {settings.companyName} · {formatPayMonthLabel(settings.payMonth)} 귀속 · 지급일{' '}
                <span className="font-mono-num">{settings.payDate}</span> · 일할급여·비과세 분리·가산수당·4대보험 자동 산출
              </p>
            </div>
            {employees.length > 0 && (
              <div className="flex items-center gap-4 text-xs text-slate-500 shrink-0">
                <span>100% 브라우저 로컬 계산 (데이터 외부 전송 없음)</span>
                <button
                  type="button"
                  onClick={handleClearEmployees}
                  className="text-slate-600 hover:text-red-700 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  명부 초기화
                </button>
              </div>
            )}
          </div>

          {/* 1. Excel Upload & Sample Controls */}
          <UploadSection
            onFileSelect={handleFileUpload}
            onDownloadSample={downloadSampleExcel}
            onLoadSampleData={handleLoadSampleData}
            isProcessing={isProcessingFile}
            parseError={parseError}
            onClearError={() => setParseError(null)}
            detectionReport={detectionReport}
            hasEmployees={employees.length > 0}
          />

          {/* 2. Payroll Rules, Non-Taxable Limits & Ordinary Wage Settings */}
          <SettingsPanel
            settings={settings}
            onChange={setSettings}
            onResetDefaults={() => setSettings(DEFAULT_PAYROLL_SETTINGS)}
          />

          {/* 3. Summary 4-Card KPI Strip */}
          <SummaryKpiStrip totals={fullTotals} />

          {/* 4. Interactive Payroll Ledger Table */}
          <PayrollTable
            rows={calculatedRows}
            fullTotals={fullTotals}
            settings={settings}
            sentStatusMap={currentSentStatusMap}
            onExportExcel={() =>
              exportPayrollLedgerExcel(calculatedRows, fullTotals, settings)
            }
            onOpenBatchModal={handleOpenBatchModal}
            onEditEmployee={handleOpenEditEmployee}
            onAddEmployee={handleOpenAddEmployee}
            onLoadSampleData={handleLoadSampleData}
          />

          {/* 5. Statutory Calculation Basis & Disclaimers */}
          <CalculationGuide settings={settings} />
        </main>

        {/* Quiet Corporate Footer */}
        <footer className="border-t border-slate-200 bg-white mt-8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>페이롤웍스 · 한국 근로기준법 및 세무·회계 실무 기반 자동 급여 정산 도구</span>
            <span>모든 급여 데이터는 사용자 브라우저 내에서만 연산되며 외부 서버로 전송되지 않습니다.</span>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <PayslipBatchModal
        isOpen={batchModalState.isOpen}
        initialTab={batchModalState.tab}
        initialEmployeeId={batchModalState.employeeId}
        rows={calculatedRows}
        settings={settings}
        sentStatusMap={currentSentStatusMap}
        onToggleSentStatus={handleToggleSentStatus}
        onResetSentStatus={handleResetSentStatus}
        onUpdateEmail={handleUpdateEmail}
        onTriggerBatchPrint={handleTriggerBatchPrint}
        onClose={() => setBatchModalState((prev) => ({ ...prev, isOpen: false }))}
      />

      <EmployeeEditModal
        employee={editingEmployee?.employee || null}
        isNew={editingEmployee?.isNew || false}
        defaultWorkDays={settings.standardWorkDays}
        onClose={() => setEditingEmployee(null)}
        onSave={handleSaveEmployee}
        onDelete={handleDeleteEmployee}
      />

      {/* Dedicated Hidden Print Portal for Crisp Multi-Page A4 Batch Payslip PDF */}
      <div id="print-payslip-root" aria-hidden="true">
        {printQueueRows.map((row) => (
          <PayslipDocument
            key={row.employee.id}
            row={row}
            settings={settings}
            isPrintMode
          />
        ))}
      </div>
    </>
  );
}
