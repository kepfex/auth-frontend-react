import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import type { DashboardAttendanceResponse } from "./dashboard.types";

export function useDashboardAttendance({
  userId,
  yearId,
  levelId,
  from,
  to,
  enabled,
}: {
  userId: number | null;
  yearId: number | null;
  levelId: number | null;
  from: string;
  to: string;
  enabled: boolean;
}) {
  return useQuery({
    queryKey: ["dashboard-attendance", userId, yearId, levelId, from, to],
    queryFn: async ({ signal }) => (
      await apiClient.get<{ data: DashboardAttendanceResponse }>("/attendance-reports/statistics", {
        params: {
          from,
          to,
          academic_year_id: yearId,
          educational_level_id: levelId,
        },
        signal,
      })
    ).data.data,
    enabled: enabled && !!userId && !!yearId && !!levelId && !!from && !!to && from <= to,
    retry: false,
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}
