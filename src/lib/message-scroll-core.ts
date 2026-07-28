interface ScrollPosition {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

export function isNearScrollBottom(
  position: ScrollPosition,
  threshold = 96,
): boolean {
  const distanceFromBottom =
    position.scrollHeight - position.clientHeight - position.scrollTop;
  return distanceFromBottom <= Math.max(0, threshold);
}
