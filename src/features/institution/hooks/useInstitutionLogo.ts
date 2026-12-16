import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { changeLogo, getLogo } from "../api/logo.api";
import { INSTITUTION_KEY } from "./useInstitution";

export function useInstitutionLogo(version: string | null) {
  const client = useQueryClient();
  const logo = useQuery({
    queryKey: ["institution-logo", version],
    queryFn: () => getLogo(version!),
    enabled: !!version,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  const save = useMutation({
    mutationFn: changeLogo,
    onSuccess: async data => {
      await client.cancelQueries({ queryKey: INSTITUTION_KEY });
      client.setQueryData(INSTITUTION_KEY, data);
    },
  });
  return { logo, save };
}
