import { useQuery } from "@tanstack/react-query";
import { publicService } from "../services/publicService";

export function usePublicData(method, argument) {
  // Share in-flight public reads across StrictMode mounts. Retry only on user action.
  const query = useQuery({
    queryKey: ["public", method, argument],
    queryFn: () => publicService[method](argument),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return {
    data: query.data ?? null,
    error: query.isError,
    loading: query.isPending || query.isFetching,
    retry: () => query.refetch(),
  };
}
