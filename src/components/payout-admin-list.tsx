"use client";

import { CopyLink } from "@/components/copy-link";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPayDate, formatWon } from "@/lib/format";
import { payoutOfficePath } from "@/lib/paths";
import { payeeReady } from "@/lib/payout-types";
import { calcPayoutTax } from "@/lib/tax";
import type { PayeeProfile, Payout } from "@/lib/types";
import { cn } from "@/lib/utils";
import Link from "next/link";

function payoutStatus(p: Payout, payee?: PayeeProfile) {
  const got = payeeReady(payee);
  if (p.status === "paid") return { tone: "done" as const, label: "이체 완료", got };
  if (got) return { tone: "ready" as const, label: "자료 받음", got };
  return { tone: "wait" as const, label: "자료 대기", got };
}

export function PayoutAdminList({
  payouts,
  payeeLive,
  deletingId,
  busy,
  onDelete,
  copyLabel = "자료 링크 복사",
  deleteTone = "ghost",
  showKind = false,
}: {
  payouts: Payout[];
  payeeLive: (id: string) => PayeeProfile | undefined;
  deletingId: string;
  busy: boolean;
  onDelete: (payout: Payout) => void;
  copyLabel?: string;
  deleteTone?: "ghost" | "destructive";
  showKind?: boolean;
}) {
  return (
    <>
      <ul className="space-y-2.5 lg:hidden">
        {payouts.map((p) => {
          const tax = calcPayoutTax(p);
          const payee = payeeLive(p.id);
          const status = payoutStatus(p, payee);
          const key = `payout:${p.id}`;
          return (
            <li
              key={p.id}
              className="rounded-2xl border border-[color:var(--border)] bg-card shadow-[0_1px_0_rgba(15,44,68,0.04)]"
            >
              <Link
                href={payoutOfficePath(p.id)}
                className="block px-4 py-3.5 transition-colors hover:bg-[color:var(--muted)]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {showKind ? (
                      <p className="text-[11px] font-semibold text-[color:var(--gold-ink)]">파트너 지급</p>
                    ) : null}
                    <p className="font-semibold text-[color:var(--navy)]">{p.partnerName}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {p.eventName || p.title}
                    </p>
                  </div>
                  <StatusPill tone={status.tone}>{status.label}</StatusPill>
                </div>
                <p className="mt-2.5 text-sm font-medium tabular-nums text-[color:var(--navy)]">
                  세전 {formatWon(tax.gross)}
                  <span className="mx-1.5 text-muted-foreground">→</span>
                  이체 {formatWon(tax.net)}
                  {tax.businessRateLabel ? (
                    <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                      {tax.businessRateLabel}
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  지급일 {formatPayDate(p.paidDate || p.dueDate)}
                </p>
              </Link>
              <div className="flex justify-end gap-2 border-t border-[color:var(--border)] px-3 py-2">
                {p.status !== "paid" ? <CopyLink payoutId={p.id} label={copyLabel} /> : null}
                <Button
                  type="button"
                  size="sm"
                  variant={deleteTone}
                  className={
                    deleteTone === "ghost" ? "text-muted-foreground hover:text-destructive" : undefined
                  }
                  disabled={busy}
                  onClick={() => onDelete(p)}
                >
                  {deletingId === key ? "지우는 중…" : "삭제"}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="hidden overflow-hidden rounded-xl border border-[color:var(--border)] bg-card lg:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-3 text-xs text-muted-foreground">행사명</TableHead>
              <TableHead className="px-3 text-xs text-muted-foreground">대상자</TableHead>
              <TableHead className="px-3 text-xs text-muted-foreground">금액/구분</TableHead>
              <TableHead className="px-3 text-xs text-muted-foreground">상태</TableHead>
              <TableHead className="px-3 text-xs text-muted-foreground">지급일</TableHead>
              <TableHead className="px-3 text-right text-xs text-muted-foreground">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payouts.map((p) => {
              const tax = calcPayoutTax(p);
              const payee = payeeLive(p.id);
              const status = payoutStatus(p, payee);
              const key = `payout:${p.id}`;
              return (
                <TableRow key={p.id}>
                  <TableCell className="max-w-[280px] px-3 py-2">
                    <Link
                      href={payoutOfficePath(p.id)}
                      className="block truncate font-medium text-[color:var(--navy)] hover:underline"
                    >
                      {p.eventName || p.title}
                    </Link>
                    {showKind ? (
                      <p className="text-[11px] text-[color:var(--gold-ink)]">파트너 지급</p>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-3 py-2">
                    <Link href={payoutOfficePath(p.id)} className="font-semibold text-[color:var(--navy)]">
                      {p.partnerName}
                    </Link>
                  </TableCell>
                  <TableCell className="px-3 py-2 tabular-nums">
                    <p className="text-sm font-medium text-[color:var(--navy)]">
                      세전 {formatWon(tax.gross)}
                      <span className="mx-1 text-muted-foreground">→</span>
                      이체 {formatWon(tax.net)}
                    </p>
                    {tax.businessRateLabel ? (
                      <p className="text-[11px] text-muted-foreground">원천 {tax.businessRateLabel}</p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">{tax.methodLabel}</p>
                    )}
                  </TableCell>
                  <TableCell className="px-3 py-2">
                    <StatusPill tone={status.tone}>{status.label}</StatusPill>
                  </TableCell>
                  <TableCell className="px-3 py-2 text-sm tabular-nums text-muted-foreground">
                    {formatPayDate(p.paidDate || p.dueDate)}
                  </TableCell>
                  <TableCell className="px-3 py-2">
                    <div className="flex justify-end gap-1.5">
                      {p.status !== "paid" ? <CopyLink payoutId={p.id} label={copyLabel} /> : null}
                      <Button
                        type="button"
                        size="sm"
                        variant={deleteTone}
                        className={cn(
                          deleteTone === "ghost" && "text-muted-foreground hover:text-destructive"
                        )}
                        disabled={busy}
                        onClick={() => onDelete(p)}
                      >
                        {deletingId === key ? "지우는 중…" : "삭제"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
