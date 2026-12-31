import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "../../../components/feedback/States";
import { moduleApiModes } from "../../../lib/api/featureApi";

export default function UnavailableStory({ userId, storyId }) {
  const client = useQueryClient();
  useEffect(() => {
    if (!storyId || !userId) return;
    // A newer detail response can supersede a cached catalog entry.
    const key = ["parent-stories", userId, moduleApiModes.parentCatalog];
    client.setQueryData(key, previous => {
      if (!previous?.items) return undefined;
      const items = previous.items.filter(item => item.id.toLowerCase() !== storyId.toLowerCase());
      if (items.length === previous.items.length) return undefined;
      return { ...previous, items, total: items.length };
    });
  }, [client, userId, storyId]);

  return <ErrorState title="Không thể mở truyện" message="Truyện không còn trong thư viện." />;
}
