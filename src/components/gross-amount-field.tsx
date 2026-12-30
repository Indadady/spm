"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatWon, formatWonInput, parseWonInput } from "@/lib/format";
import { calcTax } from "@/lib/tax";
import type { TaxMethod } from "@/lib/types";
import { useEffect, useState } from "react";

export function GrossAmountField({
  id = "gross",
  value,
  onChange,
  taxMethod,
  days,
  payDate,
  required,
}: {
  id?: string;
  value: number;
  onChange: (n: number) => void;
  taxMethod: TaxMethod;
  days?: number;
  /** 지급일 — 사업소득 원천 세율(3.3%→2.2%) 기준 */
  payDate?: string;
  required?: boolean;
}) {
  const [text, setText] = useState(formatWonInput(value));
  useEffect(() => {
    setText(formatWonInput(value));
  }, [value]);

  const tax = calcTax({ method: taxMethod, gross: value, days, payDate });

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>세전 금액</Label>
      <div className="relative">
        <Input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          required={required}
          value={text}
          onChange={(e) => {
            const next = parseWonInput(e.target.value);
            setText(e.target.value.replace(/[^\d,]/g, "") === "" ? "" : formatWonInput(next));
            onChange(next);
          }}
          placeholder="2,000,000"
          className="pr-8 text-right tabular-nums"
        />
        <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">
          원
        </span>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        원천 {formatWon(tax.withholding)} · 이체{" "}
        <span className="font-semibold text-foreground">{formatWon(tax.net)}</span>
        {tax.businessRateLabel ? (
          <span className="ml-1.5 text-[11px] tabular-nums">· 적용 {tax.businessRateLabel}</span>
        ) : null}
      </p>
    </div>
  );
}
