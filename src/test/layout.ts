/** jsdom has no layout: the visual editor asks where the cursor is, to keep it in view. */
Range.prototype.getClientRects = () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect = () => new DOMRect()
