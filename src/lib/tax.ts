import type { PayeeProfile, Payout, TaxMethod } from "./types";
import { formatAccount, formatPayDate, payDateIso, todaySeoulIso } from "./format";

export type TaxResult = {
  method: TaxMethod;
  methodLabel: string;
  gross: number;
  expense: number;
  taxable: number;
  incomeTax: number;
  localTax: number;
  withholding: number;
  net: number;
  notes: string[];
  /** 사업소득 원천 시 적용 합계율 라벨 (예: "2.2%") */
  businessRateLabel?: string;
};

/** 인적용역 사업소득 원천징수율 인하 시행일 (소득세 2% + 지방소득세 0.2% = 2.2%) */
export const BUSINESS_WITHHOLDING_CUTOVER = "2027-01-01";

export type BusinessWithholdingRate = {
  incomeRate: number;
  localOnIncome: number;
  totalPct: string;
  incomePct: string;
  localPct: string;
  methodLabel: string;
  note: string;
};

export function businessWithholdingRate(payDate?: string): BusinessWithholdingRate {
  const date = payDate && /^\d{4}-\d{2}-\d{2}$/.test(payDate) ? payDate : todaySeoulIso();
  if (date >= BUSINESS_WITHHOLDING_CUTOVER) {
    return {
      incomeRate: 0.02,
      localOnIncome: 0.1,
      totalPct: "2.2%",
      incomePct: "2%",
      localPct: "0.2%",
      methodLabel: "사업소득 원천징수 2.2%",
      note: "소득세 2%와 지방소득세 0.2%를 적용한 뒤 10원 미만을 버립니다.",
    };
  }
  return {
    incomeRate: 0.03,
    localOnIncome: 0.1,
    totalPct: "3.3%",
    incomePct: "3%",
    localPct: "0.3%",
    methodLabel: "사업소득 원천징수 3.3%",
    note: "소득세 3%와 지방소득세 0.3%를 적용한 뒤 10원 미만을 버립니다. (2027.1.1부터 2.2%)",
  };
}

function floorWon(n: number) {
  return Math.floor(Math.max(0, n));
}

function floor10(n: number) {
  return Math.floor(Math.max(0, n) / 10) * 10;
}

export function formatWonPlain(n: number) {
  return `${Math.round(n).toLocaleString("ko-KR")}원`;
}

export function calcTax(input: {
  method: TaxMethod;
  gross: number;
  days?: number;
  /** 지급일(YYYY-MM-DD). 사업소득 원천 세율 기준일 */
  payDate?: string;
}): TaxResult {
  const gross = Math.max(0, Math.round(input.gross || 0));

  if (input.method === "tax-invoice") {
    return {
      method: input.method,
      methodLabel: "세금계산서 (원천징수 없음)",
      gross,
      expense: 0,
      taxable: gross,
      incomeTax: 0,
      localTax: 0,
      withholding: 0,
      net: gross,
      notes: ["사업자등록 거래는 원천징수 없이 세금계산서로 처리합니다."],
    };
  }

  if (input.method === "business-3-3") {
    const rate = businessWithholdingRate(input.payDate);
    const incomeTax = floor10(gross * rate.incomeRate);
    const localTax = floor10(incomeTax * rate.localOnIncome);
    const withholding = incomeTax + localTax;
    return {
      method: input.method,
      methodLabel: rate.methodLabel,
      gross,
      expense: 0,
      taxable: gross,
      incomeTax,
      localTax,
      withholding,
      net: gross - withholding,
      notes: [rate.note],
      businessRateLabel: rate.totalPct,
    };
  }

  if (input.method === "other-income-60") {
    const expense = floorWon(gross * 0.6);
    const taxable = gross - expense;
    const notes = ["기타소득은 필요경비 60%를 뺀 금액에 원천합니다."];
    if (taxable <= 50_000) {
      return {
        method: input.method,
        methodLabel: "기타소득 (필요경비 60%)",
        gross,
        expense,
        taxable,
        incomeTax: 0,
        localTax: 0,
        withholding: 0,
        net: gross,
        notes,
      };
    }
    const incomeTax = floorWon(taxable * 0.2);
    const localTax = floorWon(incomeTax * 0.1);
    return {
      method: input.method,
      methodLabel: "기타소득 (필요경비 60%)",
      gross,
      expense,
      taxable,
      incomeTax,
      localTax,
      withholding: incomeTax + localTax,
      net: gross - incomeTax - localTax,
      notes,
    };
  }

  return {
    method: input.method,
    methodLabel: "직접 입력",
    gross,
    expense: 0,
    taxable: gross,
    incomeTax: 0,
    localTax: 0,
    withholding: 0,
    net: gross,
    notes: [],
  };
}

export function formatTaxMemo(input: {
  gross: number;
  withholding: number;
  net: number;
  bank?: string;
  account?: string;
  holder?: string;
  payDate: string;
  rateLabel?: string;
  rrn?: string;
  insurance?: boolean;
  passportSubmitted?: boolean;
  passportName?: string;
  passportNo?: string;
}) {
  const payLine = [input.bank, input.account ? formatAccount(input.account) : "", input.holder]
    .filter(Boolean)
    .join(" ");
  const last = payLine
    ? `최종 입금 예정 금액: ${formatWonPlain(input.net)}        ${payLine} 지급일 ${input.payDate}`
    : `최종 입금 예정 금액: ${formatWonPlain(input.net)}        지급일 ${input.payDate}`;
  const rate = input.rateLabel ?? businessWithholdingRate().totalPct;
  const lines = [
    `세전 ${formatWonPlain(input.gross)}`,
    `사업소득세 원천징수(${rate}) 적용: ${formatWonPlain(input.withholding)} (1원 단위 절사)`,
    last,
  ];
  if (input.rrn) {
    lines.push(`주민등록번호: ${input.rrn}${input.insurance ? " (여행자보험)" : ""}`);
  }
  if (input.passportSubmitted) {
    const pass = ["여권사본: 제출", input.passportName, input.passportNo].filter(Boolean);
    lines.push(pass.join(" · "));
  }
  return lines.join("\n");
}

/** 지급일 기준 세율. 이체 완료된 2026 건은 지급일을 그대로 써서 3.3%를 유지합니다. */
export function payoutTaxPayDate(payout: Pick<Payout, "paidDate" | "dueDate" | "status">) {
  const payDate = payDateIso(payout);
  if (
    payout.status === "paid" &&
    payDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(payDate) &&
    payDate < BUSINESS_WITHHOLDING_CUTOVER
  ) {
    return payDate;
  }
  return payDate;
}

export function calcPayoutTax(payout: Payout): TaxResult {
  return calcTax({
    method: payout.taxMethod,
    gross: payout.gross,
    days: payout.days,
    payDate: payoutTaxPayDate(payout),
  });
}

export function taxMemoFor(payout: Payout, payee?: PayeeProfile) {
  const payDate = payoutTaxPayDate(payout);
  const tax = calcPayoutTax(payout);
  const passportSubmitted = Boolean(payee?.passportImageUrl || payee?.passportImageDataUrl);
  return formatTaxMemo({
    gross: tax.gross,
    withholding: tax.withholding,
    net: tax.net,
    bank: payee?.bank,
    account: payee?.account,
    holder: payee?.holder,
    payDate: formatPayDate(payDate),
    rateLabel: tax.businessRateLabel,
    rrn: payee?.rrn,
    insurance: Boolean(payout.collectInsurance && payee?.rrn),
    passportSubmitted,
    passportName: payee?.passportName,
    passportNo: payee?.passportNo,
  });
}
