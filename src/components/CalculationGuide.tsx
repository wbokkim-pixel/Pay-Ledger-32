import React from 'react';
import { PayrollSettings } from '../types/payroll';
import { formatKRW, getRoundingRuleLabel } from '../utils/payrollCalculator';

interface CalculationGuideProps {
  settings: PayrollSettings;
}

export const CalculationGuide: React.FC<CalculationGuideProps> = ({ settings }) => {
  const monthlyHours = settings.standardWorkDays * settings.dailyWorkHours;

  return (
    <section
      id="guide-section"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900">
          급여 산출 기준 및 법정 공제 안내
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          현재 화면에 적용 중인 한국 근로기준법 및 4대보험·근로소득 간이세액 산정 규칙입니다.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-xs">
        <div className="p-5 space-y-2">
          <h3 className="font-semibold text-slate-900">1. 일할 급여 및 통상시급</h3>
          <p className="text-slate-600 leading-relaxed">
            일할 급여 = 기본급 ÷ {settings.standardWorkDays}일 × 실근무일수
          </p>
          <p className="text-slate-600 leading-relaxed">
            통상임금 시급 = 기본급 ÷ ({settings.standardWorkDays}일 × {settings.dailyWorkHours}시간 ={' '}
            <span className="font-mono-num text-slate-900">{monthlyHours}시간</span>)
          </p>
          <p className="text-slate-500">
            실근무일수가 기준근무일수와 일치하면 기본급 전액이 그대로 반영됩니다.
          </p>
        </div>

        <div className="p-5 space-y-2">
          <h3 className="font-semibold text-slate-900">2. 연장·야간·휴일 가산수당</h3>
          <ul className="space-y-1 text-slate-600 leading-relaxed">
            <li>연장근로수당: 통상시급 × 연장시간 × 1.5</li>
            <li>야간근로수당: 통상시급 × 야간시간 × 0.5 (22~06시 가산분)</li>
            <li>휴일근로수당: 통상시급 × 휴일시간 × 1.5 (8시간 이내 기준)</li>
          </ul>
          <p className="text-slate-500">
            휴일근로 8시간 초과분(2.0배) 등 특수 약정 수당은 개별 직원 수정에서 보정할 수 있습니다.
          </p>
        </div>

        <div className="p-5 space-y-2">
          <h3 className="font-semibold text-slate-900">3. 비과세 분리 및 과세표준</h3>
          <p className="text-slate-600 leading-relaxed">
            식대 월 {formatKRW(settings.mealAllowanceLimit)}원, 자가운전보조금 월{' '}
            {formatKRW(settings.carAllowanceLimit)}원 한도 내에서 비과세 인정액을 산출합니다.
          </p>
          <p className="text-slate-600 leading-relaxed">
            {settings.applyNonTaxableDeduction
              ? '비과세 공제 전 차감 적용 중: 과세급여 = 총지급액 − 비과세 인정액'
              : '비과세 차감 미적용: 총지급액 전액을 기준으로 4대보험·세금 산정'}
          </p>
          <p className="text-slate-500">
            한도 초과 지급액은 총지급액에 포함되며 초과분만 자동으로 과세급여에 합산됩니다.
          </p>
        </div>

        <div className="p-5 space-y-2">
          <h3 className="font-semibold text-slate-900">4. 4대보험 · 간이세액 · 단수</h3>
          <ul className="space-y-1 text-slate-600 leading-relaxed">
            <li>국민연금 4.5% · 건강보험 3.545% · 고용보험 0.9%</li>
            <li>
              근로소득세: 국세청 근로소득 간이세액표(부양가족 1인 본인 기준) 구간 보간 근사치
              {settings.includeLocalIncomeTax ? ' + 지방소득세(소득세 10%)' : ''}
            </li>
            <li>단수 처리: {getRoundingRuleLabel(settings.roundingRule)}</li>
          </ul>
          <p className="text-slate-500">
            실제 원천세 신고 시 부양가족 수·자녀세액공제·국민연금 기준소득월액 고지금액에 따라 소폭 차이가 발생할 수 있습니다.
          </p>
        </div>
      </div>
    </section>
  );
};
