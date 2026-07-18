export interface CanvasPosition {
  x: number;
  y: number;
}

/**
 * Calculates the X and Y coordinates for a newly generated screen
 * so it automatically places itself in a clean grid pattern without
 * overlapping existing screens.
 * 
 * @param index - The index of the image currently being generated in the batch (usually 0).
 * @param existingCount - The total number of screens already on the canvas for this project.
 * @returns CanvasPosition { x, y }
 */
export function getCanvasPosition(index: number, existingCount: number): CanvasPosition {
  // Layout configuration tailored for desktop UI mockups
  const COLS = 3;              // Max number of screens per row
  const CARD_WIDTH = 480;      // 420px screen width + 60px breathing room
  const CARD_HEIGHT = 360;     // Expected ~280px height for 16:9 ratio + 80px breathing room
  const GAP_X = 60;            // Horizontal space between cards
  const GAP_Y = 80;            // Vertical space between rows
  const ORIGIN_X = 100;        // Starting X padding from the 0,0 axis
  const ORIGIN_Y = 100;        // Starting Y padding from the 0,0 axis

  // Calculate where this specific image sits in the overall timeline
  const totalIndex = existingCount + index;
  
  // Determine column and row
  const col = totalIndex % COLS;
  const row = Math.floor(totalIndex / COLS);

  return {
    x: ORIGIN_X + (col * (CARD_WIDTH + GAP_X)),
    y: ORIGIN_Y + (row * (CARD_HEIGHT + GAP_Y)),
  };
}