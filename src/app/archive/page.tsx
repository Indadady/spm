"use client";

import { ArchiveBoard } from "@/components/archive-board";
import { PageHeader } from "@/components/page-header";

export default function ArchivePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        kicker="ARCHIVE"
        title="보관함"
        description="홈에는 최근 자료만 둡니다. 지난 지급·여행자 링크는 연도·월별로 모아 둡니다."
      />
      <ArchiveBoard />
    </div>
  );
}
