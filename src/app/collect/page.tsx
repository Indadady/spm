"use client";

import { CampaignAdminList } from "@/components/campaign-admin-list";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { deleteCampaign } from "@/lib/group-collect";
import { useGroupStore } from "@/lib/group-store";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";

export default function CollectPage() {
  const { campaigns, ready, removeCampaign } = useGroupStore();
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="TRAVELER"
        title="여행자 자료"
        description="지급 정보처럼 링크만 보냅니다. 여행자보험 주민번호와 여행자명단용 여권사본을 받습니다."
        actions={
          <>
            <Link
              href="/archive/#restore"
              className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
            >
              복원
            </Link>
            <Link href="/collect/new" className={cn(buttonVariants({ size: "sm" }))}>
              새 링크
            </Link>
          </>
        }
      />

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!ready ? (
        <p className="text-sm text-muted-foreground">불러오는 중…</p>
      ) : campaigns.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card/70 px-4 py-8 text-center text-sm leading-relaxed text-muted-foreground">
          아직 링크가 없습니다. 새 링크를 만들어 담당자 단체방에 보내 주세요. 예전 링크는{" "}
          <Link href="/archive/#restore" className="underline underline-offset-2">
            복원
          </Link>
          에서 가져올 수 있습니다.
        </p>
      ) : (
        <CampaignAdminList
          campaigns={campaigns}
          deletingId={deletingId}
          busy={Boolean(deletingId)}
          copyLabel="고객 링크 복사"
          officeCopy
          deleteKeyPrefix=""
          onDelete={async (c) => {
            if (!window.confirm(`${c.title} 링크와 받은 자료를 삭제할까요?`)) return;
            setDeletingId(c.id);
            setError("");
            try {
              await deleteCampaign(c.id);
              removeCampaign(c.id);
            } catch {
              setError("지우지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
            } finally {
              setDeletingId("");
            }
          }}
        />
      )}
    </div>
  );
}
