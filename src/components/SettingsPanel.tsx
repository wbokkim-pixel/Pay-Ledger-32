import React from 'react';
import { PayrollSettings, RoundingRule } from '../types/payroll';
import { formatKRW } from '../utils/payrollCalculator';

interface SettingsPanelProps {
  settings: PayrollSettings;
  onChange: (next: PayrollSettings) => void;
  onResetDefaults: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onChange,
  onResetDefaults,
}) => {
  const monthlyHours = Math.max(1, settings.standardWorkDays) * Math.max(1, settings.dailyWorkHours);

  const updateField = <K extends keyof PayrollSettings>(
    key: K,
    value: PayrollSettings[K]
  ) => {
    onChange({
      ...settings,
      [key]: value,
    });
  };

  const handleNumberInput = (
    key: keyof PayrollSettings,
    raw: string,
    min = 0,
    max = 100000000
  ) => {
    const cleaned = raw.replace(/,/g, '').trim();
    if (cleaned === '') {
      updateField(key, 0 as never);
      return;
    }
    const num = Number(cleaned);
    if (!Number.isNaN(num)) {
      const clamped = Math.min(max, Math.max(min, num));
      updateField(key, clamped as never);
    }
  };

  return (
    <section
      id="settings-section"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            정산 기준 · 비과세 분리 · 통상임금 설정
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            설정값을 변경하면 급여대장, 4대보험, 원천세 및 급여명세서 금액이 실시간으로 재계산됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
        >
          기본 설정 복원
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Column 1: Basic & Ordinary Hourly Wage */}
        <div className="p-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              01. 정산 기간 및 통상임금 기준
            </h3>
            <span className="text-xs text-slate-500 font-mono-num">
              월 {monthlyHours}시간
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                사업장(회사)명
              </label>
              <input
                type="text"
                value={settings.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                placeholder="(주)회사명"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                귀속 연월
              </label>
              <input
                type="month"
                value={settings.payMonth}
                onChange={(e) => updateField('payMonth', e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 font-mono-num bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                급여 지급일
              </label>
              <input
                type="date"
                value={settings.payDate}
                onChange={(e) => updateField('payDate', e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 font-mono-num bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                해당월 기준 근무일수
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={settings.standardWorkDays}
                  onChange={(e) =>
                    handleNumberInput('standardWorkDays', e.target.value, 1, 31)
                  }
                  className="w-full pl-3 pr-8 py-2 text-sm text-right font-mono-num text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  일
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                일 소정근로시간
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={settings.dailyWorkHours}
                  onChange={(e) =>
                    handleNumberInput('dailyWorkHours', e.target.value, 1, 24)
                  }
                  className="w-full pl-3 pr-10 py-2 text-sm text-right font-mono-num text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  시간
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
            <span className="font-medium text-slate-800">통상임금 시급 산정식:</span>{' '}
            기본급 ÷ ({settings.standardWorkDays}일 × {settings.dailyWorkHours}시간 ={' '}
            <span className="font-mono-num font-semibold text-slate-900">
              {monthlyHours}시간
            </span>
            )
            <div className="mt-1 text-slate-500">
              연장 ×1.5 · 야간 가산 ×0.5 · 휴일 ×1.5 (근로기준법 제56조)
            </div>
          </div>
        </div>

        {/* Column 2: Non-Taxable Separation & Statutory Limits */}
        <div id="nontaxable-section" className="p-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              02. 비과세 분리 및 한도 설정
            </h3>
            <span className="text-xs text-slate-500 font-mono-num">
              통합 한도 {formatKRW(settings.mealAllowanceLimit + settings.carAllowanceLimit)}원
            </span>
          </div>

          <label className="flex items-start gap-3 p-3 rounded-md bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.applyNonTaxableDeduction}
              onChange={(e) =>
                updateField('applyNonTaxableDeduction', e.target.checked)
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
            />
            <div>
              <span className="block text-xs font-semibold text-slate-900">
                비과세 공제 전 차감 적용 (권장)
              </span>
              <span className="block mt-0.5 text-xs text-slate-600">
                비과세 인정액은 총지급액에 포함하되, 4대보험 및 근로소득세 과세표준에서는 차감합니다.
              </span>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                식대 비과세 월 한도
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatKRW(settings.mealAllowanceLimit)}
                  onChange={(e) =>
                    handleNumberInput('mealAllowanceLimit', e.target.value, 0, 2000000)
                  }
                  className="w-full pl-3 pr-8 py-2 text-sm text-right font-mono-num text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  원
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                자가운전보조금 한도
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatKRW(settings.carAllowanceLimit)}
                  onChange={(e) =>
                    handleNumberInput('carAllowanceLimit', e.target.value, 0, 2000000)
                  }
                  className="w-full pl-3 pr-8 py-2 text-sm text-right font-mono-num text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  원
                </span>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                엑셀 미기재 시 기본 식대 일괄 적용 (선택)
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatKRW(settings.defaultMealAllowance)}
                  onChange={(e) =>
                    handleNumberInput('defaultMealAllowance', e.target.value, 0, 1000000)
                  }
                  className="w-full pl-3 pr-8 py-2 text-sm text-right font-mono-num text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                  원
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                엑셀에 식대·비과세 컬럼이 없는 명부 업로드 시 전 직원에게 일괄 반영됩니다. 한도 초과 금액은 자동 과세 전환됩니다.
              </p>
            </div>
          </div>
        </div>

        {/* Column 3: Insurance, Tax & Rounding Rules */}
        <div className="p-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              03. 4대보험 · 원천세 · 단수 규칙
            </h3>
            <span className="text-xs text-slate-500">근로자 부담분</span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              공제 금액 단수 처리 규칙
            </label>
            <select
              value={settings.roundingRule}
              onChange={(e) =>
                updateField('roundingRule', e.target.value as RoundingRule)
              }
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 cursor-pointer"
            >
              <option value="floor10">10원 미만 절사 (국세·4대보험 실무 표준)</option>
              <option value="round">원 단위 반올림</option>
              <option value="floor1">1원 미만 절사</option>
            </select>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center justify-between gap-3 text-xs text-slate-700 cursor-pointer">
              <span>지방소득세 표시 및 공제 (소득세의 10%)</span>
              <input
                type="checkbox"
                checked={settings.includeLocalIncomeTax}
                onChange={(e) =>
                  updateField('includeLocalIncomeTax', e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 text-xs text-slate-700 cursor-pointer">
              <span>장기요양보험 별도 공제 (건강보험의 12.95%)</span>
              <input
                type="checkbox"
                checked={settings.includeLongTermCare}
                onChange={(e) =>
                  updateField('includeLongTermCare', e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 text-xs text-slate-700 cursor-pointer">
              <span>국민연금 상·하한액 적용 (39만~617만원)</span>
              <input
                type="checkbox"
                checked={settings.applyPensionCap}
                onChange={(e) =>
                  updateField('applyPensionCap', e.target.checked)
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <div className="flex justify-between">
              <span>국민연금 / 건강보험 / 고용보험</span>
              <span className="font-mono-num text-slate-800">4.5% · 3.545% · 0.9%</span>
            </div>
            <div className="flex justify-between">
              <span>근로소득세 산정 기준</span>
              <span className="text-slate-800">간이세액표 근사(1인)</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
