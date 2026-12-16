import { useMutation } from "@tanstack/react-query";

import { attendanceScanApi } from "../api/attendance-scan.api";

export const useAttendanceScan = () => {
  return useMutation({
    retry: false,
    gcTime: 0,
    mutationFn: attendanceScanApi.scan,
  });
};
