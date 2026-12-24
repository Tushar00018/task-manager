export interface SequentialOption {
  itemKey: string;
  topicId: string;
  topicTitle: string;
  topicOrder: number;
  chapterId: string;
  chapterTitle: string;
  chapterOrder: number;
  subheadingId?: string;
  subheadingTitle?: string;
  subheadingOrder?: number;
  sequenceOrder: number;
  label: string;
}

interface TopicLike {
  _id: { toString(): string };
  title: string;
  order: number;
  chapters: Array<{
    _id: { toString(): string };
    title: string;
    order: number;
    subheadings: Array<{
      _id: { toString(): string };
      title: string;
      order: number;
    }>;
  }>;
}

interface UpdateLike {
  mode: string;
  automaticItems?: Array<{
    topicId: { toString(): string };
    chapterId: { toString(): string };
    subheadingId?: { toString(): string } | null;
    sequenceOrder: number;
  }>;
}

export function flattenTopicsSequentially(
  topics: TopicLike[]
): SequentialOption[] {
  const sortedTopics = [...topics].sort((a, b) => a.order - b.order);
  const options: SequentialOption[] = [];
  let seq = 1;

  for (const topic of sortedTopics) {
    const topicId = topic._id.toString();
    const sortedChapters = [...(topic.chapters || [])].sort(
      (a, b) => a.order - b.order
    );

    for (const chapter of sortedChapters) {
      const chapterId = chapter._id.toString();
      const sortedSubheadings = [...(chapter.subheadings || [])].sort(
        (a, b) => a.order - b.order
      );

      if (sortedSubheadings.length > 0) {
        for (const sub of sortedSubheadings) {
          const subheadingId = sub._id.toString();
          options.push({
            itemKey: `${topicId}:${chapterId}:${subheadingId}`,
            topicId,
            topicTitle: topic.title,
            topicOrder: topic.order,
            chapterId,
            chapterTitle: chapter.title,
            chapterOrder: chapter.order,
            subheadingId,
            subheadingTitle: sub.title,
            subheadingOrder: sub.order,
            sequenceOrder: seq++,
            label: `${topic.title} -> ${chapter.title} -> ${sub.title}`,
          });
        }
      } else {
        options.push({
          itemKey: `${topicId}:${chapterId}`,
          topicId,
          topicTitle: topic.title,
          topicOrder: topic.order,
          chapterId,
          chapterTitle: chapter.title,
          chapterOrder: chapter.order,
          sequenceOrder: seq++,
          label: `${topic.title} -> ${chapter.title}`,
        });
      }
    }
  }

  return options;
}

export function getNextSequentialOptions(
  topics: TopicLike[],
  pastUpdates: UpdateLike[]
): {
  allOptions: SequentialOption[];
  availableOptions: SequentialOption[];
  lastSharedOrder: number;
} {
  const allOptions = flattenTopicsSequentially(topics);

  const sharedKeys = new Set<string>();
  let maxSharedOrder = 0;

  for (const upd of pastUpdates) {
    if (
      (upd.mode !== "automatic" && upd.mode !== "both") ||
      !upd.automaticItems
    )
      continue;
    for (const item of upd.automaticItems) {
      const tId = item.topicId.toString();
      const cId = item.chapterId.toString();
      const sId = item.subheadingId ? item.subheadingId.toString() : null;
      const key = sId ? `${tId}:${cId}:${sId}` : `${tId}:${cId}`;
      sharedKeys.add(key);
      if (item.sequenceOrder > maxSharedOrder) {
        maxSharedOrder = item.sequenceOrder;
      }
    }
  }

  // Find the highest index in the current flattened sequence that was already shared
  let highestSharedIdx = -1;
  for (let i = 0; i < allOptions.length; i++) {
    if (sharedKeys.has(allOptions[i].itemKey)) {
      highestSharedIdx = i;
    }
  }

  // Fallback if topics were reorganized: use maxSharedOrder if nothing matched by key
  const startIndex =
    highestSharedIdx >= 0
      ? highestSharedIdx + 1
      : maxSharedOrder > 0
      ? Math.min(maxSharedOrder, allOptions.length)
      : 0;

  return {
    allOptions,
    availableOptions: allOptions.slice(startIndex),
    lastSharedOrder: highestSharedIdx >= 0 ? highestSharedIdx + 1 : maxSharedOrder,
  };
}
