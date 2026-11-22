/** Uniformly fit all content without cropping or stretching it. */
export function viewportFit(
  width: number,
  height: number,
  contentWidth: number,
  contentHeight: number,
) {
  if (width <= 0 || height <= 0 || contentWidth <= 0 || contentHeight <= 0)
    return 1;
  return Math.min(1, width / contentWidth, height / contentHeight);
}
